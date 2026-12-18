import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { DatosRestaurante, Factura, PedidoActivo, SeleccionPlato } from './pedidos.models';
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
 * Implementación con datos de prueba en memoria (Sprint 1: vistas con datos de prueba).
 * Guarda el estado mientras la página esté abierta: lo facturado se descuenta y el consecutivo avanza.
 * Las horas se calculan a partir del momento en que se crea, para que "hace X min" se vea realista.
 * Los pedidos vienen desordenados a propósito: ordenar es trabajo de la vista.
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

/** Restaurante del administrador de prueba (restaurante 1). */
export const RESTAURANTE_PRUEBA: DatosRestaurante = {
  idRestaurante: 1,
  nombre: 'RestTEC Cartago Centro',
  ubicacion: 'Cartago, Cartago, Oriental',
  telefono: '2551-0000',
};

/**
 * Facturas que ya existían al cargar los datos de prueba, para que cuadren con lo facturado:
 * en el pedido 1038 ya se cobraron las 2 ollas de carne y 2 de los 4 cafés (factura N.º 57).
 */
function crearFacturasDePrueba(pedidos: PedidoActivo[]): Factura[] {
  const pedido = pedidos.find((p) => p.idPedido === 1038)!;
  const lineas = pedido.platos
    .filter((p) => p.cantidadFacturada > 0)
    .map((p) => ({
      idPlato: p.idPlato,
      nombre: p.nombre,
      cantidad: p.cantidadFacturada,
      precio: p.precio,
    }));
  return [
    {
      idFactura: 300,
      consecutivo: 57,
      restaurante: RESTAURANTE_PRUEBA,
      idPedido: pedido.idPedido,
      numeroMesa: pedido.numeroMesa,
      cliente: { ...pedido.cliente },
      fechaHora: new Date(Date.parse(pedido.fechaHora) + 50 * 60_000).toISOString(),
      lineas,
      montoTotal: lineas.reduce((suma, l) => suma + l.cantidad * l.precio, 0),
    },
  ];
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

/** Fecha ISO de hace `minutos` minutos respecto a `ahora`. */
function haceMinutos(ahora: number, minutos: number): string {
  return new Date(ahora - minutos * 60_000).toISOString();
}

/** Pedidos activos de prueba del restaurante 1. */
export function crearPedidosDePrueba(ahora: number): PedidoActivo[] {
  return [
    {
      idPedido: 1042,
      fechaHora: haceMinutos(ahora, 25),
      numeroMesa: 3,
      comensales: 2,
      cliente: { cedula: '1-1234-0567', nombre: 'Laura Jiménez Mora' },
      chef: 'Carlos Solano',
      estado: 'EN_PREPARACION',
      platos: [
        {
          idPlato: 4,
          nombre: 'Casado',
          cantidad: 2,
          precio: 4500,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 12,
          nombre: 'Refresco natural',
          cantidad: 2,
          precio: 1200,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 15,
          nombre: 'Tres leches',
          cantidad: 1,
          precio: 2200,
          cantidadFacturada: 0,
          completado: false,
        },
      ],
    },
    {
      idPedido: 1038,
      fechaHora: haceMinutos(ahora, 95),
      numeroMesa: 7,
      comensales: 4,
      cliente: { cedula: '3-0456-0789', nombre: 'Andrés Quesada Rojas' },
      chef: 'María Fernández',
      estado: 'ENTREGADO',
      platos: [
        {
          idPlato: 5,
          nombre: 'Olla de carne',
          cantidad: 2,
          precio: 5200,
          cantidadFacturada: 2,
          completado: true,
        },
        {
          idPlato: 1,
          nombre: 'Arroz con pollo',
          cantidad: 2,
          precio: 4200,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 11,
          nombre: 'Café chorreado',
          cantidad: 4,
          precio: 1000,
          cantidadFacturada: 2,
          completado: true,
        },
      ],
    },
    {
      idPedido: 1045,
      fechaHora: haceMinutos(ahora, 3),
      numeroMesa: 1,
      comensales: 1,
      cliente: { cedula: '2-0789-0123', nombre: 'Sofía Vargas Castro' },
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [
        {
          idPlato: 3,
          nombre: 'Gallo pinto',
          cantidad: 1,
          precio: 3000,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 11,
          nombre: 'Café chorreado',
          cantidad: 1,
          precio: 1000,
          cantidadFacturada: 0,
          completado: false,
        },
      ],
    },
    {
      idPedido: 1040,
      fechaHora: haceMinutos(ahora, 60),
      numeroMesa: 5,
      comensales: 3,
      cliente: { cedula: '1-0987-0654', nombre: 'José Pablo Arias Solís' },
      chef: 'Carlos Solano',
      estado: 'ENTREGADO',
      platos: [
        {
          idPlato: 6,
          nombre: 'Sopa de mondongo',
          cantidad: 1,
          precio: 4800,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 2,
          nombre: 'Sopa de albóndigas',
          cantidad: 2,
          precio: 4600,
          cantidadFacturada: 0,
          completado: true,
        },
      ],
    },
    {
      idPedido: 1044,
      fechaHora: haceMinutos(ahora, 12),
      numeroMesa: 2,
      comensales: 2,
      cliente: { cedula: '4-0321-0987', nombre: 'Valeria Chaves Brenes' },
      chef: 'María Fernández',
      estado: 'EN_PREPARACION',
      platos: [
        {
          idPlato: 4,
          nombre: 'Casado',
          cantidad: 1,
          precio: 4500,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 1,
          nombre: 'Arroz con pollo',
          cantidad: 1,
          precio: 4200,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 13,
          nombre: 'Cerveza nacional',
          cantidad: 2,
          precio: 1800,
          cantidadFacturada: 0,
          completado: true,
        },
      ],
    },
    {
      idPedido: 1041,
      fechaHora: haceMinutos(ahora, 42),
      numeroMesa: 8,
      comensales: 6,
      cliente: { cedula: '1-1567-0234', nombre: 'Daniela Herrera Umaña' },
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [
        {
          idPlato: 3,
          nombre: 'Gallo pinto',
          cantidad: 3,
          precio: 3000,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 4,
          nombre: 'Casado',
          cantidad: 3,
          precio: 4500,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 12,
          nombre: 'Refresco natural',
          cantidad: 6,
          precio: 1200,
          cantidadFacturada: 0,
          completado: false,
        },
      ],
    },
  ];
}
