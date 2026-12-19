import { firstValueFrom } from 'rxjs';
import { ReportesApiPrueba } from './reportes-api';
import { LIMITE_TOP } from './reportes.utils';

describe('ReportesApiPrueba', () => {
  it('devuelve los datos del restaurante actual', async () => {
    const api = new ReportesApiPrueba();
    const restaurante = await firstValueFrom(api.restauranteActual());

    expect(restaurante.idRestaurante).toBe(1);
    expect(restaurante.nombre).toContain('RestTEC');
  });

  it('devuelve exactamente Top 10 platos más vendidos en orden descendente', async () => {
    const api = new ReportesApiPrueba();
    const filas = await firstValueFrom(api.platosMasVendidos());

    expect(filas).toHaveLength(LIMITE_TOP);
    for (let i = 1; i < filas.length; i++) {
      expect(filas[i - 1].unidadesVendidas).toBeGreaterThanOrEqual(filas[i].unidadesVendidas);
    }
  });

  it('devuelve exactamente Top 10 platos con más ganancias en orden descendente', async () => {
    const api = new ReportesApiPrueba();
    const filas = await firstValueFrom(api.platosMasGanancia());

    expect(filas).toHaveLength(LIMITE_TOP);
    for (let i = 1; i < filas.length; i++) {
      expect(filas[i - 1].gananciaTotal).toBeGreaterThanOrEqual(filas[i].gananciaTotal);
    }
  });

  it('devuelve exactamente Top 10 platos con mejor feedback en orden descendente', async () => {
    const api = new ReportesApiPrueba();
    const filas = await firstValueFrom(api.platosMejorFeedback());

    expect(filas).toHaveLength(LIMITE_TOP);
    for (let i = 1; i < filas.length; i++) {
      expect(filas[i - 1].calificacionPromedio).toBeGreaterThanOrEqual(
        filas[i].calificacionPromedio,
      );
    }
  });

  it('devuelve exactamente Top 10 clientes con más órdenes en orden descendente', async () => {
    const api = new ReportesApiPrueba();
    const filas = await firstValueFrom(api.clientesMasOrdenes());

    expect(filas).toHaveLength(LIMITE_TOP);
    for (let i = 1; i < filas.length; i++) {
      expect(filas[i - 1].cantidadOrdenes).toBeGreaterThanOrEqual(filas[i].cantidadOrdenes);
    }
  });
});
