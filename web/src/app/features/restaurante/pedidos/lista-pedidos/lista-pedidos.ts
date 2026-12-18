import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PedidosApi } from '../pedidos-api';
import { PedidoActivo } from '../pedidos.models';
import {
  NOMBRE_ESTADO,
  formatoColones,
  horaPedido,
  minutosTranscurridos,
  ordenarPorAntiguedad,
  pendientePorFacturar,
  textoTranscurrido,
  totalPedido,
} from '../pedidos.utils';

/**
 * Lista de pedidos activos del restaurante (US07, tarea AB#82).
 * Al iniciar sesión el administrador ve todos los pedidos activos, del primero al último solicitado.
 * Maneja los estados de carga, error y lista vacía para que nunca llegue una excepción al usuario.
 */
@Component({
  selector: 'app-lista-pedidos',
  imports: [RouterLink],
  templateUrl: './lista-pedidos.html',
  styleUrl: './lista-pedidos.scss',
})
export class ListaPedidos {
  private readonly api = inject(PedidosApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pedidos = signal<PedidoActivo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  /** Momento de la última carga; base para calcular "hace X min". */
  protected readonly ahora = signal(Date.now());

  protected readonly totalPendiente = computed(() =>
    this.pedidos().reduce((suma, pedido) => suma + pendientePorFacturar(pedido), 0),
  );

  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly colones = formatoColones;
  protected readonly total = totalPedido;
  protected readonly pendiente = pendientePorFacturar;
  protected readonly hora = horaPedido;

  constructor() {
    this.cargar();
  }

  /** Carga (o recarga) los pedidos activos. */
  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api
      .pedidosActivos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pedidos) => {
          this.pedidos.set(ordenarPorAntiguedad(pedidos));
          this.ahora.set(Date.now());
          this.cargando.set(false);
        },
        error: () => {
          this.error.set('No se pudieron cargar los pedidos activos. Intenta de nuevo.');
          this.cargando.set(false);
        },
      });
  }

  protected transcurrido(pedido: PedidoActivo): string {
    return textoTranscurrido(minutosTranscurridos(pedido.fechaHora, this.ahora()));
  }
}
