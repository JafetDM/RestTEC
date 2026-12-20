import { firstValueFrom } from 'rxjs';
import { CocinaApiPrueba, ErrorCocina } from './cocina-api';
import { CHEF_SESION_PRUEBA, OTRO_CHEF_PRUEBA } from './datos-prueba';

/** API de prueba con la sesión del chef indicado (por defecto, la chef de la sesión). */
const crearApi = (idChef: number | null = CHEF_SESION_PRUEBA.idEmpleado) =>
  new CocinaApiPrueba(() => idChef);

/** Mensaje del error con que falla una llamada, o `null` si no falla. */
async function errorDe(promesa: Promise<unknown>): Promise<string | null> {
  try {
    await promesa;
    return null;
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorCocina);
    return (error as ErrorCocina).message;
  }
}

describe('CocinaApiPrueba', () => {
  it('devuelve los pedidos sin entregar del restaurante', async () => {
    const pedidos = await firstValueFrom(crearApi().pedidosActivos());
    expect(pedidos.map((p) => p.idPedido).sort()).toEqual([1041, 1042, 1043, 1044, 1045]);
    expect(pedidos.every((p) => p.estado !== 'ENTREGADO')).toBe(true);
  });

  it('entrega copias: cambiar lo recibido no cambia los datos guardados', async () => {
    const api = crearApi();
    const primera = await firstValueFrom(api.pedidosActivos());
    primera[0].platos[0].completado = !primera[0].platos[0].completado;
    primera[0].chef = null;
    const segunda = await firstValueFrom(api.pedidosActivos());
    expect(segunda[0]).not.toEqual(primera[0]);
  });

  describe('tomarPedido (AB#88)', () => {
    it('asigna el pedido al chef de la sesión y lo pone en preparación', async () => {
      const api = crearApi();
      const tomado = await firstValueFrom(api.tomarPedido(1045));
      expect(tomado.chef).toEqual(CHEF_SESION_PRUEBA);
      expect(tomado.estado).toBe('EN_PREPARACION');

      const guardado = (await firstValueFrom(api.pedidosActivos())).find(
        (p) => p.idPedido === 1045,
      );
      expect(guardado?.chef?.idEmpleado).toBe(CHEF_SESION_PRUEBA.idEmpleado);
      expect(guardado?.estado).toBe('EN_PREPARACION');
    });

    it('no deja tomar un pedido que ya tiene otro chef y dice quién lo tiene', async () => {
      expect(await errorDe(firstValueFrom(crearApi().tomarPedido(1042)))).toBe(
        `${OTRO_CHEF_PRUEBA.nombre} ya tomó el pedido #1042.`,
      );
    });

    it('avisa si el chef intenta tomar un pedido que ya es suyo', async () => {
      expect(await errorDe(firstValueFrom(crearApi().tomarPedido(1044)))).toBe(
        'El pedido #1044 ya es tuyo.',
      );
    });

    it('el segundo chef que intenta tomar el mismo pedido recibe un error', async () => {
      let idSesion = CHEF_SESION_PRUEBA.idEmpleado;
      const api = new CocinaApiPrueba(() => idSesion);
      await firstValueFrom(api.tomarPedido(1041));
      idSesion = OTRO_CHEF_PRUEBA.idEmpleado;
      expect(await errorDe(firstValueFrom(api.tomarPedido(1041)))).toBe(
        `${CHEF_SESION_PRUEBA.nombre} ya tomó el pedido #1041.`,
      );
    });

    it('falla con un mensaje claro si el pedido no existe', async () => {
      expect(await errorDe(firstValueFrom(crearApi().tomarPedido(9999)))).toBe(
        'El pedido #9999 ya no está activo.',
      );
    });

    it('solo un chef del restaurante puede tomar pedidos', async () => {
      expect(await errorDe(firstValueFrom(crearApi(null).tomarPedido(1045)))).toBe(
        'Tu sesión no corresponde a un chef de este restaurante.',
      );
      expect(await errorDe(firstValueFrom(crearApi(77).tomarPedido(1045)))).toBe(
        'Tu sesión no corresponde a un chef de este restaurante.',
      );
    });

    it('un intento fallido no cambia el pedido', async () => {
      const api = crearApi(null);
      await errorDe(firstValueFrom(api.tomarPedido(1045)));
      const pedido = (await firstValueFrom(api.pedidosActivos())).find((p) => p.idPedido === 1045);
      expect(pedido?.chef).toBeNull();
      expect(pedido?.estado).toBe('NO_REALIZADO');
    });
  });

  describe('completarPlato (AB#89)', () => {
    it('marca el plato como listo sin cambiar el estado si faltan otros platos', async () => {
      const api = crearApi();
      const pedido = await firstValueFrom(api.completarPlato(1044, 4));
      expect(pedido.platos.find((p) => p.idPlato === 4)?.completado).toBe(true);
      expect(pedido.estado).toBe('EN_PREPARACION');
    });

    it('cuando todos los platos están listos, el pedido pasa a "Listo"', async () => {
      const api = crearApi();
      await firstValueFrom(api.completarPlato(1044, 4));
      const pedido = await firstValueFrom(api.completarPlato(1044, 1));
      expect(pedido.platos.every((p) => p.completado)).toBe(true);
      expect(pedido.estado).toBe('LISTO');
      const guardado = (await firstValueFrom(api.pedidosActivos())).find(
        (p) => p.idPedido === 1044,
      );
      expect(guardado?.estado).toBe('LISTO');
    });

    it('solo el chef asignado puede confirmar los platos de un pedido', async () => {
      expect(await errorDe(firstValueFrom(crearApi().completarPlato(1042, 15)))).toBe(
        'El pedido #1042 no está asignado a ti.',
      );
      expect(await errorDe(firstValueFrom(crearApi().completarPlato(1045, 3)))).toBe(
        'El pedido #1045 no está asignado a ti.',
      );
    });

    it('no deja confirmar dos veces el mismo plato', async () => {
      expect(await errorDe(firstValueFrom(crearApi().completarPlato(1044, 13)))).toBe(
        'Cerveza nacional ya estaba marcado como listo.',
      );
    });

    it('falla con un mensaje claro si el plato o el pedido no existen', async () => {
      expect(await errorDe(firstValueFrom(crearApi().completarPlato(1044, 99)))).toBe(
        'Ese plato no está en el pedido #1044.',
      );
      expect(await errorDe(firstValueFrom(crearApi().completarPlato(9999, 4)))).toBe(
        'El pedido #9999 ya no está activo.',
      );
    });
  });
});
