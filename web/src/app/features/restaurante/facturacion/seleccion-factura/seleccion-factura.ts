import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ErrorPedidos, PedidosApi } from '../../pedidos/pedidos-api';
import { Factura, PedidoActivo, PlatoPedido } from '../../pedidos/pedidos.models';
import { NOMBRE_ESTADO, formatoColones, horaPedido } from '../../pedidos/pedidos.utils';

/**
 * Selección de platos a facturar (US07, tarea AB#83).
 * El administrador escoge cuántas unidades de cada plato entran en la factura;
 * lo que no se escoja queda pendiente para otra factura (facturación parcial).
 */
@Component({
  selector: 'app-seleccion-factura',
  imports: [RouterLink],
  templateUrl: './seleccion-factura.html',
  styleUrl: './seleccion-factura.scss',
})
export class SeleccionFactura {
  private readonly api = inject(PedidosApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly idPedido = Number(inject(ActivatedRoute).snapshot.paramMap.get('idPedido'));

  protected readonly pedido = signal<PedidoActivo | null>(null);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  /** Unidades elegidas por plato (idPlato → cantidad). */
  protected readonly seleccion = signal<Record<number, number>>({});
  protected readonly generando = signal(false);
  protected readonly errorFactura = signal<string | null>(null);
  protected readonly ultimaFactura = signal<Factura | null>(null);
  /** Facturas que ya se generaron para este pedido. */
  protected readonly facturas = signal<Factura[]>([]);

  protected readonly unidadesElegidas = computed(() =>
    Object.values(this.seleccion()).reduce((suma, cantidad) => suma + cantidad, 0),
  );

  protected readonly montoSeleccion = computed(() =>
    (this.pedido()?.platos ?? []).reduce(
      (suma, plato) => suma + this.elegidas(plato.idPlato) * plato.precio,
      0,
    ),
  );

  protected readonly sePuedeFacturar = computed(() => this.pedido()?.estado === 'ENTREGADO');

  protected readonly todoFacturado = computed(() => {
    const pedido = this.pedido();
    return !!pedido && pedido.platos.every((plato) => pendientes(plato) === 0);
  });

  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly colones = formatoColones;
  protected readonly hora = horaPedido;
  protected readonly pendientes = pendientes;

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    if (!Number.isInteger(this.idPedido) || this.idPedido <= 0) {
      this.errorCarga.set('El número de pedido no es válido.');
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({
      pedido: this.api.pedido(this.idPedido),
      facturas: this.api.facturasDelPedido(this.idPedido),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ pedido, facturas }) => {
          this.pedido.set(pedido);
          this.facturas.set(facturas);
          this.seleccion.set({});
          this.cargando.set(false);
        },
        error: (error: unknown) => {
          this.errorCarga.set(
            error instanceof ErrorPedidos
              ? error.message
              : 'No se pudo cargar el pedido. Intenta de nuevo.',
          );
          this.cargando.set(false);
        },
      });
  }

  protected elegidas(idPlato: number): number {
    return this.seleccion()[idPlato] ?? 0;
  }

  /** Cambia las unidades elegidas de un plato, siempre entre 0 y lo pendiente. */
  protected cambiar(plato: PlatoPedido, cantidad: number): void {
    const limite = pendientes(plato);
    const valor = Number.isFinite(cantidad)
      ? Math.min(limite, Math.max(0, Math.trunc(cantidad)))
      : 0;
    this.seleccion.update((actual) => ({ ...actual, [plato.idPlato]: valor }));
    this.errorFactura.set(null);
  }

  /** Lee el valor escrito en el campo de cantidad y lo corrige si se sale del rango. */
  protected escribir(plato: PlatoPedido, evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    this.cambiar(plato, Number(campo.value));
    campo.value = String(this.elegidas(plato.idPlato));
  }

  /** Marca todas las unidades pendientes de todos los platos. */
  protected seleccionarTodo(): void {
    const todo: Record<number, number> = {};
    for (const plato of this.pedido()?.platos ?? []) {
      todo[plato.idPlato] = pendientes(plato);
    }
    this.seleccion.set(todo);
    this.errorFactura.set(null);
  }

  protected limpiar(): void {
    this.seleccion.set({});
    this.errorFactura.set(null);
  }

  protected generar(): void {
    const pedido = this.pedido();
    if (!pedido || this.unidadesElegidas() === 0 || this.generando()) {
      return;
    }
    const seleccion = Object.entries(this.seleccion())
      .map(([idPlato, cantidad]) => ({ idPlato: Number(idPlato), cantidad }))
      .filter((s) => s.cantidad > 0);

    this.generando.set(true);
    this.errorFactura.set(null);
    this.api
      .generarFactura(pedido.idPedido, seleccion)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (factura) => {
          this.ultimaFactura.set(factura);
          this.generando.set(false);
          this.cargar();
        },
        error: (error: unknown) => {
          this.errorFactura.set(
            error instanceof ErrorPedidos
              ? error.message
              : 'No se pudo generar la factura. Intenta de nuevo.',
          );
          this.generando.set(false);
        },
      });
  }
}

/** Unidades de un plato que todavía no se han facturado. */
function pendientes(plato: PlatoPedido): number {
  return Math.max(0, plato.cantidad - plato.cantidadFacturada);
}
