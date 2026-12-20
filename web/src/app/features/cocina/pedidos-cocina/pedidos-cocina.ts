import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import {
  NOMBRE_ESTADO,
  horaPedido,
  minutosTranscurridos,
  textoTranscurrido,
} from '../../restaurante/pedidos/pedidos.utils';
import { CocinaApi, ErrorCocina } from '../cocina-api';
import { GrupoPedidos, PedidoCocina, PlatoCocina } from '../cocina.models';
import { TiempoPlato, agruparPorChef, textoRestante, tiempoPlato } from '../cocina.utils';

/** Cada cuánto se actualizan los tiempos en pantalla (30 s). */
export const RELOJ_MS = 30_000;

/**
 * Pedidos activos de la cocina agrupados por chef (US08).
 * AB#87: al iniciar sesión el chef ve los pedidos sin asignar, los suyos y los de cada otro chef.
 * AB#88: puede tomar un pedido sin asignar, que pasa a "Mis pedidos" en preparación.
 * AB#89: en sus pedidos ve el tiempo restante de cada plato y confirma cuando está listo.
 * Maneja carga, error y grupos vacíos para que nunca llegue una excepción al usuario.
 */
@Component({
  selector: 'app-pedidos-cocina',
  templateUrl: './pedidos-cocina.html',
  styleUrl: './pedidos-cocina.scss',
})
export class PedidosCocina {
  private readonly api = inject(CocinaApi);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly pedidos = signal<PedidoCocina[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  /** Hora actual de la vista; se actualiza cada RELOJ_MS para que avancen los tiempos. */
  protected readonly ahora = signal(Date.now());
  /** Pedido que se está tomando; mientras tanto se bloquean todos los botones "Tomar pedido". */
  protected readonly tomando = signal<number | null>(null);
  /** Plato que se está confirmando (`idPedido-idPlato`). */
  protected readonly completando = signal<string | null>(null);
  /** Mientras se toma un pedido o se confirma un plato, todos los botones de acción se bloquean. */
  protected readonly ocupado = computed(
    () => this.tomando() !== null || this.completando() !== null,
  );
  /** Aviso de la última acción (pedido tomado o plato listo). */
  protected readonly aviso = signal<string | null>(null);
  /** Error de la última acción (por ejemplo, otro chef tomó el pedido primero). */
  protected readonly errorAccion = signal<string | null>(null);

  /** Grupos de la vista: sin asignar, mis pedidos y los de cada otro chef. */
  protected readonly grupos = computed<GrupoPedidos[]>(() =>
    agruparPorChef(this.pedidos(), this.auth.usuario()?.idEmpleado ?? null),
  );

  protected readonly totalActivos = computed(() =>
    this.grupos().reduce((suma, grupo) => suma + grupo.pedidos.length, 0),
  );

  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly hora = horaPedido;

  constructor() {
    this.cargar();
    const reloj = setInterval(() => this.ahora.set(Date.now()), RELOJ_MS);
    this.destroyRef.onDestroy(() => clearInterval(reloj));
  }

  /** Carga (o recarga) los pedidos activos de la cocina. */
  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api
      .pedidosActivos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pedidos) => {
          this.pedidos.set(pedidos);
          this.ahora.set(Date.now());
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar los pedidos de la cocina. Intenta de nuevo.');
          this.cargando.set(false);
        },
      });
  }

  /** El chef de la sesión toma un pedido sin asignar. */
  protected tomar(pedido: PedidoCocina): void {
    if (this.ocupado()) {
      return;
    }
    this.tomando.set(pedido.idPedido);
    this.aviso.set(null);
    this.errorAccion.set(null);
    this.api
      .tomarPedido(pedido.idPedido)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (tomado) => {
          this.reemplazar(tomado);
          this.aviso.set(`Tomaste el pedido #${tomado.idPedido}. Ya está en tus pedidos.`);
          this.tomando.set(null);
        },
        error: (error: unknown) => {
          this.errorAccion.set(
            error instanceof ErrorCocina
              ? error.message
              : `No se pudo tomar el pedido #${pedido.idPedido}. Intenta de nuevo.`,
          );
          this.tomando.set(null);
          // La lista pudo cambiar (otro chef lo tomó): se vuelve a cargar sin perder el mensaje.
          this.recargarEnSilencio();
        },
      });
  }

  /** El chef confirma que un plato de su pedido está listo (AB#89). */
  protected completar(pedido: PedidoCocina, plato: PlatoCocina): void {
    if (this.ocupado()) {
      return;
    }
    this.completando.set(this.clave(pedido, plato));
    this.aviso.set(null);
    this.errorAccion.set(null);
    this.api
      .completarPlato(pedido.idPedido, plato.idPlato)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (actualizado) => {
          this.reemplazar(actualizado);
          this.aviso.set(
            actualizado.estado === 'LISTO'
              ? `El pedido #${actualizado.idPedido} está listo para entregar.`
              : `Marcaste ${plato.cantidad} × ${plato.nombre} del pedido #${actualizado.idPedido} como listo.`,
          );
          this.completando.set(null);
        },
        error: (error: unknown) => {
          this.errorAccion.set(
            error instanceof ErrorCocina
              ? error.message
              : `No se pudo confirmar ${plato.nombre}. Intenta de nuevo.`,
          );
          this.completando.set(null);
          this.recargarEnSilencio();
        },
      });
  }

  /** Clave única de un plato dentro de su pedido. */
  protected clave(pedido: PedidoCocina, plato: PlatoCocina): string {
    return `${pedido.idPedido}-${plato.idPlato}`;
  }

  /** Tiempo restante del plato con la hora actual de la vista. */
  protected tiempo(pedido: PedidoCocina, plato: PlatoCocina): TiempoPlato | null {
    return tiempoPlato(pedido, plato, this.ahora());
  }

  protected readonly textoRestante = textoRestante;

  /** Cambia un pedido de la lista por su versión actualizada. */
  private reemplazar(pedido: PedidoCocina): void {
    this.pedidos.update((lista) => lista.map((p) => (p.idPedido === pedido.idPedido ? pedido : p)));
  }

  /** Recarga los pedidos sin mostrar el aviso de carga ni borrar mensajes. */
  private recargarEnSilencio(): void {
    this.api
      .pedidosActivos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pedidos) => {
          this.pedidos.set(pedidos);
          this.ahora.set(Date.now());
        },
        error: () => undefined,
      });
  }

  protected transcurrido(pedido: PedidoCocina): string {
    return textoTranscurrido(minutosTranscurridos(pedido.fechaHora, this.ahora()));
  }

  /** Texto cuando un grupo no tiene pedidos. */
  protected mensajeVacio(grupo: GrupoPedidos): string {
    return grupo.tipo === 'SIN_ASIGNAR'
      ? 'No hay pedidos esperando chef.'
      : 'No tienes pedidos asignados.';
  }
}
