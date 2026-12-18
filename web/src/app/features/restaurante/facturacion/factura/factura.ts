import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ErrorPedidos, PedidosApi } from '../../pedidos/pedidos-api';
import { Factura } from '../../pedidos/pedidos.models';
import { formatoColones, horaPedido } from '../../pedidos/pedidos.utils';

/**
 * Factura de un pedido (US07, tarea AB#84).
 * Muestra lo que pide el enunciado: fecha, hora, platos incluidos, monto total
 * y el consecutivo propio del restaurante. Se puede imprimir.
 */
@Component({
  selector: 'app-factura',
  imports: [RouterLink],
  templateUrl: './factura.html',
  styleUrl: './factura.scss',
})
export class FacturaVista {
  private readonly api = inject(PedidosApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly idFactura = Number(inject(ActivatedRoute).snapshot.paramMap.get('idFactura'));

  protected readonly factura = signal<Factura | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly colones = formatoColones;
  protected readonly hora = horaPedido;

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    if (!Number.isInteger(this.idFactura) || this.idFactura <= 0) {
      this.error.set('El número de factura no es válido.');
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.api
      .factura(this.idFactura)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (factura) => {
          this.factura.set(factura);
          this.cargando.set(false);
        },
        error: (error: unknown) => {
          this.error.set(
            error instanceof ErrorPedidos
              ? error.message
              : 'No se pudo cargar la factura. Intenta de nuevo.',
          );
          this.cargando.set(false);
        },
      });
  }

  /** Fecha local en formato dd/mm/aaaa (vacía si la fecha es inválida). */
  protected fecha(fechaHora: string): string {
    const fecha = new Date(fechaHora);
    if (Number.isNaN(fecha.getTime())) {
      return '';
    }
    const dos = (n: number) => String(n).padStart(2, '0');
    return `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()}`;
  }

  protected imprimir(): void {
    window.print();
  }
}
