import { firstValueFrom } from 'rxjs';
import { ErrorPedidos, PedidosApiPrueba } from './pedidos-api';

describe('PedidosApiPrueba (facturación parcial)', () => {
  let api: PedidosApiPrueba;

  beforeEach(() => {
    api = new PedidosApiPrueba();
  });

  async function error(promesa: Promise<unknown>): Promise<ErrorPedidos> {
    try {
      await promesa;
    } catch (e) {
      return e as ErrorPedidos;
    }
    throw new Error('Se esperaba un error');
  }

  it('genera una factura con las unidades elegidas y deja el resto pendiente', async () => {
    // Pedido 1040: 1 Sopa de mondongo (₡4 800) y 2 Sopa de albóndigas (₡4 600), entregado.
    const factura = await firstValueFrom(api.generarFactura(1040, [{ idPlato: 2, cantidad: 1 }]));

    expect(factura.lineas).toEqual([
      { idPlato: 2, nombre: 'Sopa de albóndigas', cantidad: 1, precio: 4600 },
    ]);
    expect(factura.montoTotal).toBe(4600);

    const pedido = await firstValueFrom(api.pedido(1040));
    expect(pedido.platos.find((p) => p.idPlato === 2)?.cantidadFacturada).toBe(1);
    expect(pedido.platos.find((p) => p.idPlato === 6)?.cantidadFacturada).toBe(0);
  });

  it('el consecutivo avanza con cada factura del restaurante', async () => {
    const primera = await firstValueFrom(api.generarFactura(1040, [{ idPlato: 6, cantidad: 1 }]));
    const segunda = await firstValueFrom(api.generarFactura(1038, [{ idPlato: 1, cantidad: 1 }]));
    expect(segunda.consecutivo).toBe(primera.consecutivo + 1);
    expect(segunda.idFactura).toBe(primera.idFactura + 1);
  });

  it('un pedido facturado por completo deja de estar activo', async () => {
    await firstValueFrom(
      api.generarFactura(1040, [
        { idPlato: 6, cantidad: 1 },
        { idPlato: 2, cantidad: 2 },
      ]),
    );
    const activos = await firstValueFrom(api.pedidosActivos());
    expect(activos.map((p) => p.idPedido)).not.toContain(1040);
  });

  it('rechaza facturar más de lo pendiente, una selección vacía o un pedido no entregado', async () => {
    // En el pedido 1038 ya se facturaron 2 de 4 cafés.
    expect(
      (await error(firstValueFrom(api.generarFactura(1038, [{ idPlato: 11, cantidad: 3 }]))))
        .message,
    ).toBe('Solo quedan 2 de Café chorreado por facturar.');
    expect(
      (await error(firstValueFrom(api.generarFactura(1038, [{ idPlato: 11, cantidad: 0 }]))))
        .message,
    ).toBe('Selecciona al menos un plato para la factura.');
    expect(
      (await error(firstValueFrom(api.generarFactura(1042, [{ idPlato: 4, cantidad: 1 }]))))
        .message,
    ).toBe('Solo se pueden facturar pedidos que ya se entregaron al cliente.');
  });

  it('una selección rechazada no modifica el pedido', async () => {
    await error(
      firstValueFrom(
        api.generarFactura(1038, [
          { idPlato: 1, cantidad: 1 },
          { idPlato: 11, cantidad: 9 },
        ]),
      ),
    );
    const pedido = await firstValueFrom(api.pedido(1038));
    expect(pedido.platos.find((p) => p.idPlato === 1)?.cantidadFacturada).toBe(0);
  });

  it('avisa si el pedido no existe', async () => {
    const e = await error(firstValueFrom(api.pedido(9999)));
    expect(e).toBeInstanceOf(ErrorPedidos);
    expect(e.message).toContain('#9999');
  });

  it('la factura inicial N.º 57 cuadra con lo ya facturado del pedido 1038', async () => {
    const [factura] = await firstValueFrom(api.facturasDelPedido(1038));
    expect(factura.consecutivo).toBe(57);
    expect(factura.lineas.map((l) => [l.nombre, l.cantidad])).toEqual([
      ['Olla de carne', 2],
      ['Café chorreado', 2],
    ]);
    expect(factura.montoTotal).toBe(12400);
  });

  it('una factura generada queda guardada con los datos del restaurante, la mesa y el cliente', async () => {
    const generada = await firstValueFrom(api.generarFactura(1040, [{ idPlato: 6, cantidad: 1 }]));
    const guardada = await firstValueFrom(api.factura(generada.idFactura));
    expect(guardada).toEqual(generada);
    expect(guardada.restaurante.nombre).toBe('RestTEC Cartago Centro');
    expect(guardada.numeroMesa).toBe(5);
    expect(guardada.cliente.nombre).toBe('José Pablo Arias Solís');
    expect((await firstValueFrom(api.facturasDelPedido(1040))).map((f) => f.idFactura)).toEqual([
      generada.idFactura,
    ]);
  });

  it('avisa si la factura no existe', async () => {
    const e = await error(firstValueFrom(api.factura(999)));
    expect(e).toBeInstanceOf(ErrorPedidos);
    expect(e.message).toContain('999');
  });
});
