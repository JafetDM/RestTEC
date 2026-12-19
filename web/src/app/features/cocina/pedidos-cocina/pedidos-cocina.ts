import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import {
  NOMBRE_ESTADO,
  horaPedido,
  minutosTranscurridos,
  textoTranscurrido,
} from '../../restaurante/pedidos/pedidos.utils';
import { CocinaApi } from '../cocina-api';
import { GrupoPedidos, PedidoCocina } from '../cocina.models';
import { agruparPorChef } from '../cocina.utils';

/**
 * Pedidos activos de la cocina agrupados por chef (US08, tarea AB#87).
 * Al iniciar sesión el chef ve los pedidos sin asignar, los suyos y los de cada otro chef
 * del restaurante. Maneja carga, error y grupos vacíos para que nunca llegue una excepción al usuario.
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
  /** Momento de la última carga; base para calcular "hace X min". */
  protected readonly ahora = signal(Date.now());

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
