import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { RESTAURANTE_PRUEBA, crearFacturasDePrueba, crearPedidosDePrueba } from './datos-prueba';
import { Factura, PedidoActivo, SeleccionPlato } from './pedidos.models';
import { pendientePorFacturar } from './pedidos.utils';

/**
 * Error de negocio con un mensaje que se puede mostrar tal cual al usuario
 * (por ejemplo, intentar facturar más unidades de las pendientes).
 */
export class ErrorPedidos extends Error {
  override readonly name = 'ErrorPedidos';
}

/**
 * Puerto de acceso a los pedidos del restaurante del administrador autenticado.
 * Igual que AuthApi (D-15): la vista depende de esta abstracción y no del transporte HTTP,
 * así en el Sprint 2 solo se cambia `useFactory` por la implementación que llama a la API C# .NET.
 * Se registra aquí (y no en app.config.ts) para que los datos de prueba solo se carguen
 * al entrar a la vista del restaurante y no aumenten el paquete inicial (presupuesto de 500 kB, D-13).
 */
@Injectable({ providedIn: 'root', useFactory: () => new PedidosApiPrueba() })
export abstract class PedidosApi {
  /** Pedidos activos del restaurante (con platos sin facturar), en cualquier orden. */
  abstract pedidosActivos(): Observable<PedidoActivo[]>;

  /** Un pedido del restaurante. Falla con ErrorPedidos si no existe. */
  abstract pedido(idPedido: number): Observable<PedidoActivo>;

  /**
   * Genera una factura con las unidades seleccionadas de cada plato.
   * Los platos que no se incluyan quedan pendientes para otra factura.
   * Falla con ErrorPedidos si la selección no es válida.
   */
  abstract generarFactura(idPedido: number, seleccion: SeleccionPlato[]): Observable<Factura>;

  /** Una factura del restaurante. Falla con ErrorPedidos si no existe. */
  abstract factura(idFactura: number): Observable<Factura>;

  /** Facturas que ya se generaron para un pedido, de la más antigua a la más reciente. */
  abstract facturasDelPedido(idPedido: number): Observable<Factura[]>;
}

/**
 * Implementación con los datos de prueba de `datos-prueba.ts` (Sprint 1: vistas con datos de prueba).
 * Guarda el estado mientras la página esté abierta: lo facturado se descuenta y el consecutivo avanza.
 * Al recargar la página los datos vuelven a su estado inicial.
 */
export class PedidosApiPrueba extends PedidosApi {
  private readonly pedidos = crearPedidosDePrueba(Date.now());
  private readonly facturas = crearFacturasDePrueba(this.pedidos);
  private ultimoConsecutivo = 57;
  private ultimoIdFactura = 300;

  override pedidosActivos(): Observable<PedidoActivo[]> {
    return of(this.pedidos.filter((p) => pendientePorFacturar(p) > 0).map(copiar));
  }

  override pedido(idPedido: number): Observable<PedidoActivo> {
    const pedido = this.pedidos.find((p) => p.idPedido === idPedido);
    return pedido
      ? of(copiar(pedido))
      : throwError(() => new ErrorPedidos(`No existe el pedido #${idPedido} en este restaurante.`));
  }

  override generarFactura(idPedido: number, seleccion: SeleccionPlato[]): Observable<Factura> {
    const pedido = this.pedidos.find((p) => p.idPedido === idPedido);
    if (!pedido) {
      return throwError(
        () => new ErrorPedidos(`No existe el pedido #${idPedido} en este restaurante.`),
      );
    }
    try {
      const lineas = validarSeleccion(pedido, seleccion);
      for (const linea of lineas) {
        pedido.platos.find((p) => p.idPlato === linea.idPlato)!.cantidadFacturada += linea.cantidad;
      }
      const factura: Factura = {
        idFactura: ++this.ultimoIdFactura,
        consecutivo: ++this.ultimoConsecutivo,
        restaurante: RESTAURANTE_PRUEBA,
        idPedido,
        numeroMesa: pedido.numeroMesa,
        cliente: { ...pedido.cliente },
        fechaHora: new Date().toISOString(),
        lineas,
        montoTotal: lineas.reduce((suma, l) => suma + l.cantidad * l.precio, 0),
      };
      this.facturas.push(factura);
      return of(copiarFactura(factura));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override factura(idFactura: number): Observable<Factura> {
    const factura = this.facturas.find((f) => f.idFactura === idFactura);
    return factura
      ? of(copiarFactura(factura))
      : throwError(
          () => new ErrorPedidos(`No existe la factura ${idFactura} en este restaurante.`),
        );
  }

  override facturasDelPedido(idPedido: number): Observable<Factura[]> {
    return of(this.facturas.filter((f) => f.idPedido === idPedido).map(copiarFactura));
  }
}

function copiarFactura(factura: Factura): Factura {
  return {
    ...factura,
    restaurante: { ...factura.restaurante },
    cliente: { ...factura.cliente },
    lineas: factura.lineas.map((l) => ({ ...l })),
  };
}

/**
 * Reglas para facturar (las mismas que deberá validar la API en el Sprint 2):
 * el pedido debe estar Entregado, debe haber al menos una unidad y ninguna cantidad
 * puede superar lo pendiente de ese plato. Devuelve las líneas de la factura.
 */
export function validarSeleccion(pedido: PedidoActivo, seleccion: SeleccionPlato[]) {
  if (pedido.estado !== 'ENTREGADO') {
    throw new ErrorPedidos('Solo se pueden facturar pedidos que ya se entregaron al cliente.');
  }
  const elegidos = seleccion.filter((s) => s.cantidad > 0);
  if (elegidos.length === 0) {
    throw new ErrorPedidos('Selecciona al menos un plato para la factura.');
  }
  return elegidos.map((s) => {
    const plato = pedido.platos.find((p) => p.idPlato === s.idPlato);
    if (!plato) {
      throw new ErrorPedidos('Uno de los platos seleccionados no pertenece al pedido.');
    }
    const pendientes = plato.cantidad - plato.cantidadFacturada;
    if (!Number.isInteger(s.cantidad) || s.cantidad > pendientes) {
      throw new ErrorPedidos(`Solo quedan ${pendientes} de ${plato.nombre} por facturar.`);
    }
    return {
      idPlato: plato.idPlato,
      nombre: plato.nombre,
      cantidad: s.cantidad,
      precio: plato.precio,
    };
  });
}

/** Copia profunda para que la vista no modifique el estado guardado. */
function copiar(pedido: PedidoActivo): PedidoActivo {
  return {
    ...pedido,
    cliente: { ...pedido.cliente },
    platos: pedido.platos.map((p) => ({ ...p })),
  };
}
