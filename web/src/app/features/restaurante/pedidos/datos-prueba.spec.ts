import { MENU_PRUEBA, crearFacturasDePrueba, crearPedidosDePrueba } from './datos-prueba';

/** Revisa que los datos de prueba sigan siendo coherentes si alguien los modifica. */
describe('datos de prueba del restaurante', () => {
  const pedidos = crearPedidosDePrueba(Date.parse('2027-01-02T18:00:00Z'));
  const facturas = crearFacturasDePrueba(pedidos);

  it('incluye los seis platos predeterminados en el menú', () => {
    expect([1, 2, 3, 4, 5, 6].map((id) => MENU_PRUEBA[id]?.nombre)).toEqual([
      'Arroz con pollo',
      'Sopa de albóndigas',
      'Gallo pinto',
      'Casado',
      'Olla de carne',
      'Sopa de mondongo',
    ]);
  });

  it('cada plato de un pedido tiene el nombre y el precio del menú, y el precio es mayor que el costo', () => {
    for (const pedido of pedidos) {
      for (const plato of pedido.platos) {
        const menu = MENU_PRUEBA[plato.idPlato];
        expect(menu, `plato ${plato.idPlato}`).toBeDefined();
        expect(plato.nombre).toBe(menu.nombre);
        expect(plato.precio).toBe(menu.precio);
        expect(menu.precio).toBeGreaterThan(menu.costo);
      }
    }
  });

  it('el estado de cada pedido corresponde a su chef y a sus platos', () => {
    for (const pedido of pedidos) {
      const todosListos = pedido.platos.every((p) => p.completado);
      const caso = `pedido ${pedido.idPedido}`;
      switch (pedido.estado) {
        case 'NO_REALIZADO':
          expect(pedido.chef, caso).toBeNull();
          expect(
            pedido.platos.some((p) => p.completado),
            caso,
          ).toBe(false);
          break;
        case 'EN_PREPARACION':
          expect(pedido.chef, caso).not.toBeNull();
          expect(todosListos, caso).toBe(false);
          break;
        case 'LISTO':
        case 'ENTREGADO':
          expect(pedido.chef, caso).not.toBeNull();
          expect(todosListos, caso).toBe(true);
          break;
      }
    }
  });

  it('cubre todos los estados y cada pedido activo ocupa una mesa distinta', () => {
    expect(new Set(pedidos.map((p) => p.estado))).toEqual(
      new Set(['NO_REALIZADO', 'EN_PREPARACION', 'LISTO', 'ENTREGADO']),
    );
    const mesas = pedidos.map((p) => p.numeroMesa);
    expect(new Set(mesas).size).toBe(mesas.length);
  });

  it('solo los pedidos entregados tienen algo facturado y cuadra con sus facturas', () => {
    for (const pedido of pedidos) {
      for (const plato of pedido.platos) {
        const enFacturas = facturas
          .filter((f) => f.idPedido === pedido.idPedido)
          .flatMap((f) => f.lineas)
          .filter((l) => l.idPlato === plato.idPlato)
          .reduce((suma, l) => suma + l.cantidad, 0);
        expect(plato.cantidadFacturada, `pedido ${pedido.idPedido}, plato ${plato.idPlato}`).toBe(
          enFacturas,
        );
        expect(plato.cantidadFacturada).toBeLessThanOrEqual(plato.cantidad);
        if (pedido.estado !== 'ENTREGADO') {
          expect(plato.cantidadFacturada).toBe(0);
        }
      }
    }
  });

  it('el monto de cada factura es la suma de sus líneas', () => {
    for (const factura of facturas) {
      expect(factura.montoTotal).toBe(
        factura.lineas.reduce((s, l) => s + l.cantidad * l.precio, 0),
      );
    }
  });
});
