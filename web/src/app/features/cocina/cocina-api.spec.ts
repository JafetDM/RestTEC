import { firstValueFrom } from 'rxjs';
import { CocinaApiPrueba } from './cocina-api';

describe('CocinaApiPrueba', () => {
  it('devuelve los pedidos sin entregar del restaurante', async () => {
    const pedidos = await firstValueFrom(new CocinaApiPrueba().pedidosActivos());
    expect(pedidos.map((p) => p.idPedido).sort()).toEqual([1041, 1042, 1043, 1044, 1045]);
    expect(pedidos.every((p) => p.estado !== 'ENTREGADO')).toBe(true);
  });

  it('entrega copias: cambiar lo recibido no cambia los datos guardados', async () => {
    const api = new CocinaApiPrueba();
    const primera = await firstValueFrom(api.pedidosActivos());
    primera[0].platos[0].completado = !primera[0].platos[0].completado;
    primera[0].chef = null;
    const segunda = await firstValueFrom(api.pedidosActivos());
    expect(segunda[0]).not.toEqual(primera[0]);
  });
});
