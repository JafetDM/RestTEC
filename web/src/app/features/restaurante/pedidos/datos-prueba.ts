import { DatosRestaurante, Factura, PedidoActivo, PlatoPedido } from './pedidos.models';

/**
 * Datos de prueba de la Vista Administrador de Restaurante (US07, tarea AB#85).
 * Sprint 1: las vistas se muestran con estos datos. En el Sprint 2 los reemplaza la API.
 *
 * Los datos son coherentes entre sí:
 * - Cada plato tiene un solo precio, tomado del menú del restaurante (relación OFRECE).
 * - El estado de cada pedido corresponde a sus platos: Pendiente sin chef, En preparación con
 *   algún plato sin terminar, Listo y Entregado con todos los platos completados.
 * - Lo que un pedido ya tiene facturado corresponde a una factura existente.
 * - Cada pedido activo ocupa una mesa distinta.
 */

/** Restaurante del administrador de prueba (restaurante 1). */
export const RESTAURANTE_PRUEBA: DatosRestaurante = {
  idRestaurante: 1,
  nombre: 'RestTEC Cartago Centro',
  ubicacion: 'Cartago, Cartago, Oriental',
  telefono: '2551-0000',
};

/** Plato del menú del restaurante con su costo y precio (relación OFRECE). */
interface PlatoMenu {
  nombre: string;
  costo: number;
  precio: number;
}

/**
 * Menú de prueba del restaurante 1. Los ids 1 a 6 son los seis platos predeterminados
 * que el enunciado pide que no se puedan eliminar.
 */
export const MENU_PRUEBA: Readonly<Record<number, PlatoMenu>> = {
  1: { nombre: 'Arroz con pollo', costo: 2300, precio: 4200 },
  2: { nombre: 'Sopa de albóndigas', costo: 2500, precio: 4600 },
  3: { nombre: 'Gallo pinto', costo: 1400, precio: 3000 },
  4: { nombre: 'Casado', costo: 2400, precio: 4500 },
  5: { nombre: 'Olla de carne', costo: 3000, precio: 5200 },
  6: { nombre: 'Sopa de mondongo', costo: 2700, precio: 4800 },
  11: { nombre: 'Café chorreado', costo: 350, precio: 1000 },
  12: { nombre: 'Refresco natural', costo: 400, precio: 1200 },
  13: { nombre: 'Cerveza nacional', costo: 900, precio: 1800 },
  15: { nombre: 'Tres leches', costo: 900, precio: 2200 },
};

/** Arma un plato del pedido con el nombre y el precio del menú. */
function plato(
  idPlato: number,
  cantidad: number,
  completado: boolean,
  cantidadFacturada = 0,
): PlatoPedido {
  const menu = MENU_PRUEBA[idPlato];
  return {
    idPlato,
    nombre: menu.nombre,
    precio: menu.precio,
    cantidad,
    cantidadFacturada,
    completado,
  };
}

/** Fecha ISO de hace `minutos` minutos respecto a `ahora`. */
function haceMinutos(ahora: number, minutos: number): string {
  return new Date(ahora - minutos * 60_000).toISOString();
}

/**
 * Pedidos activos de prueba del restaurante 1. Vienen desordenados a propósito:
 * ordenarlos del primero al último solicitado es trabajo de la vista.
 * La tabla de la sección US07 de docu/DOCU.md explica qué caso cubre cada uno.
 */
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
      platos: [plato(4, 2, true), plato(12, 2, true), plato(15, 1, false)],
    },
    {
      idPedido: 1038,
      fechaHora: haceMinutos(ahora, 95),
      numeroMesa: 7,
      comensales: 4,
      cliente: { cedula: '3-0456-0789', nombre: 'Andrés Quesada Rojas' },
      chef: 'María Fernández',
      estado: 'ENTREGADO',
      // Ya tiene la factura N.º 57 (2 ollas de carne y 2 cafés).
      platos: [plato(5, 2, true, 2), plato(1, 2, true), plato(11, 4, true, 2)],
    },
    {
      idPedido: 1045,
      fechaHora: haceMinutos(ahora, 3),
      numeroMesa: 1,
      comensales: 1,
      cliente: { cedula: '2-0789-0123', nombre: 'Sofía Vargas Castro' },
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [plato(3, 1, false), plato(11, 1, false)],
    },
    {
      idPedido: 1039,
      fechaHora: haceMinutos(ahora, 80),
      numeroMesa: 9,
      comensales: 5,
      cliente: { cedula: '1-0745-0312', nombre: 'Marco Vinicio Rojas Brenes' },
      chef: 'Carlos Solano',
      estado: 'ENTREGADO',
      // Mesa grande sin facturar: sirve para probar cómo se divide la cuenta en varias facturas.
      platos: [
        plato(4, 2, true),
        plato(5, 1, true),
        plato(6, 1, true),
        plato(1, 1, true),
        plato(12, 5, true),
        plato(15, 2, true),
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
      platos: [plato(6, 1, true), plato(2, 2, true)],
    },
    {
      idPedido: 1044,
      fechaHora: haceMinutos(ahora, 12),
      numeroMesa: 2,
      comensales: 2,
      cliente: { cedula: '4-0321-0987', nombre: 'Valeria Chaves Brenes' },
      chef: 'María Fernández',
      estado: 'EN_PREPARACION',
      platos: [plato(4, 1, false), plato(1, 1, false), plato(13, 2, true)],
    },
    {
      idPedido: 1043,
      fechaHora: haceMinutos(ahora, 18),
      numeroMesa: 4,
      comensales: 2,
      cliente: { cedula: '5-0234-0876', nombre: 'Gabriela Mora Salas' },
      chef: 'María Fernández',
      estado: 'LISTO',
      // Todo está listo pero todavía no se entrega: aún no se puede facturar.
      platos: [plato(2, 1, true), plato(3, 1, true), plato(11, 2, true)],
    },
    {
      idPedido: 1041,
      fechaHora: haceMinutos(ahora, 42),
      numeroMesa: 8,
      comensales: 6,
      cliente: { cedula: '1-1567-0234', nombre: 'Daniela Herrera Umaña' },
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [plato(3, 3, false), plato(4, 3, false), plato(12, 6, false)],
    },
  ];
}

/**
 * Facturas que ya existían al cargar los datos de prueba, para que cuadren con lo facturado:
 * en el pedido 1038 ya se cobraron las 2 ollas de carne y 2 de los 4 cafés (factura N.º 57).
 */
export function crearFacturasDePrueba(pedidos: PedidoActivo[]): Factura[] {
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
