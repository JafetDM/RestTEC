import { firstValueFrom } from 'rxjs';
import { MENU_PRUEBA, crearPedidosDePrueba } from '../restaurante/pedidos/datos-prueba';
import { CocinaApiPrueba } from './cocina-api';
import { agruparPorChef, tiempoPlato } from './cocina.utils';
import {
  CHEFS_PRUEBA,
  CHEF_SESION_PRUEBA,
  OTRO_CHEF_PRUEBA,
  TIEMPO_ESTIMADO_PRUEBA,
  crearPedidosCocinaDePrueba,
} from './datos-prueba';

/** Revisa que los datos de prueba de la cocina sigan siendo coherentes y muestren todos los casos (AB#90). */
describe('datos de prueba de la cocina', () => {
  const ahora = Date.parse('2027-01-02T18:00:00Z');
  const pedidos = crearPedidosCocinaDePrueba(ahora);
  const delAdministrador = crearPedidosDePrueba(ahora);
  const porId = (id: number) => pedidos.find((p) => p.idPedido === id)!;

  it('son los mismos pedidos sin entregar que ve el administrador, con los mismos datos', () => {
    const sinEntregar = delAdministrador.filter((p) => p.estado !== 'ENTREGADO');
    expect(pedidos.map((p) => p.idPedido)).toEqual(sinEntregar.map((p) => p.idPedido));
    for (const admin of sinEntregar) {
      const cocina = porId(admin.idPedido);
      const caso = `pedido ${admin.idPedido}`;
      expect(cocina.fechaHora, caso).toBe(admin.fechaHora);
      expect(cocina.numeroMesa, caso).toBe(admin.numeroMesa);
      expect(cocina.comensales, caso).toBe(admin.comensales);
      expect(cocina.estado, caso).toBe(admin.estado);
      expect(cocina.chef?.nombre ?? null, caso).toBe(admin.chef);
      expect(
        cocina.platos.map((p) => [p.idPlato, p.nombre, p.cantidad, p.completado]),
        caso,
      ).toEqual(admin.platos.map((p) => [p.idPlato, p.nombre, p.cantidad, p.completado]));
    }
  });

  it('cada plato tiene el nombre del menú y un tiempo estimado positivo', () => {
    for (const pedido of pedidos) {
      for (const plato of pedido.platos) {
        expect(plato.nombre).toBe(MENU_PRUEBA[plato.idPlato].nombre);
        expect(plato.tiempoEstimado).toBe(TIEMPO_ESTIMADO_PRUEBA[plato.idPlato]);
        expect(plato.tiempoEstimado).toBeGreaterThan(0);
      }
    }
  });

  it('todos los platos del menú tienen tiempo estimado', () => {
    for (const id of Object.keys(MENU_PRUEBA)) {
      expect(TIEMPO_ESTIMADO_PRUEBA[Number(id)], `plato ${id}`).toBeGreaterThan(0);
    }
  });

  it('el estado de cada pedido corresponde a su chef y a sus platos', () => {
    for (const pedido of pedidos) {
      const caso = `pedido ${pedido.idPedido}`;
      const listos = pedido.platos.filter((p) => p.completado).length;
      if (pedido.estado === 'NO_REALIZADO') {
        expect(pedido.chef, caso).toBeNull();
        expect(listos, caso).toBe(0);
      } else {
        expect(
          CHEFS_PRUEBA.map((c) => c.idEmpleado),
          caso,
        ).toContain(pedido.chef?.idEmpleado);
        expect(listos === pedido.platos.length, caso).toBe(pedido.estado === 'LISTO');
      }
    }
  });

  it('hay pedidos sin asignar, de la chef de la sesión y del otro chef', () => {
    const grupos = agruparPorChef(pedidos, CHEF_SESION_PRUEBA.idEmpleado);
    expect(grupos.map((g) => [g.titulo, g.pedidos.map((p) => p.idPedido)])).toEqual([
      ['Sin asignar', [1041, 1045]],
      ['Mis pedidos', [1043, 1044]],
      [OTRO_CHEF_PRUEBA.nombre, [1042]],
    ]);
    expect(grupos[1].pedidos.map((p) => p.estado)).toEqual(['LISTO', 'EN_PREPARACION']);
  });

  describe('casos que muestra el control de tiempos', () => {
    const pendientes = (id: number) =>
      porId(id)
        .platos.filter((p) => !p.completado)
        .map((p) => [p.nombre, tiempoPlato(porId(id), p, ahora)!]);

    it('#1044 (de la chef) tiene un plato con el tiempo cumplido y otro a punto de cumplirse', () => {
      const [casado, arroz] = pendientes(1044);
      expect(casado[0]).toBe('Casado');
      expect(casado[1]).toMatchObject({ vencido: true, minutosRestantes: -2 });
      expect(arroz[0]).toBe('Arroz con pollo');
      expect(arroz[1]).toMatchObject({ vencido: false, minutosRestantes: 3 });
      expect((arroz[1] as { porcentaje: number }).porcentaje).toBeGreaterThanOrEqual(80);
    });

    it('#1045 recién llegó: al tomarlo, sus platos tienen tiempo de sobra', () => {
      for (const [, t] of pendientes(1045)) {
        expect(t).toMatchObject({ vencido: false });
        expect((t as { porcentaje: number }).porcentaje).toBeLessThan(80);
      }
    });

    it('#1041 lleva mucho esperando chef: al tomarlo, todos sus platos ya cumplieron el tiempo', () => {
      for (const [, t] of pendientes(1041)) {
        expect(t).toMatchObject({ vencido: true });
      }
    });
  });

  it('permite recorrer el flujo completo: tomar un pedido y confirmar sus platos hasta "Listo"', async () => {
    const api = new CocinaApiPrueba(() => CHEF_SESION_PRUEBA.idEmpleado);

    const tomado = await firstValueFrom(api.tomarPedido(1045));
    expect(tomado.estado).toBe('EN_PREPARACION');

    await firstValueFrom(api.completarPlato(1045, 3));
    const listo = await firstValueFrom(api.completarPlato(1045, 11));
    expect(listo.estado).toBe('LISTO');

    await firstValueFrom(api.completarPlato(1044, 4));
    expect((await firstValueFrom(api.completarPlato(1044, 1))).estado).toBe('LISTO');

    const grupos = agruparPorChef(
      await firstValueFrom(api.pedidosActivos()),
      CHEF_SESION_PRUEBA.idEmpleado,
    );
    expect(grupos[0].pedidos.map((p) => p.idPedido)).toEqual([1041]);
    expect(grupos[1].pedidos.map((p) => [p.idPedido, p.estado])).toEqual([
      [1043, 'LISTO'],
      [1044, 'LISTO'],
      [1045, 'LISTO'],
    ]);
  });
});
