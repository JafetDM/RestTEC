import {
  ClienteMasOrdenes,
  PlatoMasGanancia,
  PlatoMasVendido,
  PlatoMejorFeedback,
} from './reportes.models';
import {
  LIMITE_TOP,
  METADATOS_REPORTES,
  fechaParaArchivo,
  formatoCalificacion,
  formatoColones,
  formatoColonesPdf,
  formatoFechaHora,
  metadatoDeReporte,
  topClientesMasOrdenes,
  topPlatosMasGanancia,
  topPlatosMasVendidos,
  topPlatosMejorFeedback,
} from './reportes.utils';

describe('reportes.utils', () => {
  it('incluye metadatos para los 4 reportes del enunciado', () => {
    expect(METADATOS_REPORTES).toHaveLength(4);
    expect(metadatoDeReporte('PLATOS_MAS_GANANCIA').nombreArchivo).toBe(
      'top-10-platos-mas-ganancias',
    );
  });

  it('formatea colones, calificaciones y fechas sin DatePipe', () => {
    expect(formatoColones(4200)).toContain('4');
    expect(formatoColones(4200)).toContain('200');
    expect(formatoColonesPdf(42000)).toBe('CRC 42,000');
    expect(formatoColonesPdf(-1500)).toBe('-CRC 1,500');
    expect(formatoCalificacion(4.86)).toBe('4.9 / 5');
    expect(formatoFechaHora('2027-01-04T15:05:00')).toMatch(/^04\/01\/2027 \d{2}:05$/);
    expect(formatoFechaHora('fecha-invalida')).toBe('');
    expect(fechaParaArchivo('2027-01-04T15:05:00')).toBe('2027-01-04');
    expect(fechaParaArchivo('invalida')).toBe('sin-fecha');
  });

  it('ordena platos más vendidos por unidades e ingresos y recorta al Top 10 sin mutar el original', () => {
    const filas: PlatoMasVendido[] = Array.from({ length: 12 }, (_, i) => ({
      idPlato: i + 1,
      nombre: `Plato ${i + 1}`,
      categorias: ['Almuerzos'],
      unidadesVendidas: i === 5 ? 100 : i * 5,
      precioUnitario: 3000,
      ingresosTotales: (i === 5 ? 100 : i * 5) * 3000,
    }));
    const copiaOriginal = filas.map((f) => f.idPlato);

    const top = topPlatosMasVendidos(filas);

    expect(top).toHaveLength(LIMITE_TOP);
    expect(top[0].idPlato).toBe(6);
    expect(top[1].unidadesVendidas).toBe(55);
    expect(filas.map((f) => f.idPlato)).toEqual(copiaOriginal);
  });

  it('ordena platos con más ganancias por ganancia total y desempata por ganancia unitaria', () => {
    const filas: PlatoMasGanancia[] = [
      {
        idPlato: 1,
        nombre: 'B',
        costoUnitario: 1000,
        precioUnitario: 2000,
        gananciaUnitaria: 1000,
        unidadesVendidas: 10,
        gananciaTotal: 10000,
      },
      {
        idPlato: 2,
        nombre: 'A',
        costoUnitario: 1000,
        precioUnitario: 3000,
        gananciaUnitaria: 2000,
        unidadesVendidas: 5,
        gananciaTotal: 10000,
      },
      {
        idPlato: 3,
        nombre: 'C',
        costoUnitario: 2000,
        precioUnitario: 5000,
        gananciaUnitaria: 3000,
        unidadesVendidas: 10,
        gananciaTotal: 30000,
      },
    ];

    const top = topPlatosMasGanancia(filas);

    expect(top.map((f) => f.idPlato)).toEqual([3, 2, 1]);
  });

  it('ordena platos con mejor feedback por promedio y desempata por cantidad de reseñas', () => {
    const filas: PlatoMejorFeedback[] = [
      {
        idPlato: 1,
        nombre: 'Olla de carne',
        calificacionPromedio: 4.9,
        cantidadResenas: 20,
        comentarioDestacado: 'Muy buena',
      },
      {
        idPlato: 2,
        nombre: 'Casado',
        calificacionPromedio: 4.9,
        cantidadResenas: 50,
        comentarioDestacado: 'Excelente',
      },
      {
        idPlato: 3,
        nombre: 'Gallo pinto',
        calificacionPromedio: 4.7,
        cantidadResenas: 80,
        comentarioDestacado: 'Rico',
      },
    ];

    const top = topPlatosMejorFeedback(filas);

    expect(top.map((f) => f.idPlato)).toEqual([2, 1, 3]);
  });

  it('ordena clientes con más órdenes y desempata por monto total gastado', () => {
    const filas: ClienteMasOrdenes[] = [
      {
        cedula: '1-0001-0001',
        nombreCompleto: 'Cliente A',
        correo: 'a@test.cr',
        cantidadOrdenes: 10,
        montoTotalGastado: 50000,
      },
      {
        cedula: '1-0002-0002',
        nombreCompleto: 'Cliente B',
        correo: 'b@test.cr',
        cantidadOrdenes: 10,
        montoTotalGastado: 80000,
      },
      {
        cedula: '1-0003-0003',
        nombreCompleto: 'Cliente C',
        correo: 'c@test.cr',
        cantidadOrdenes: 15,
        montoTotalGastado: 60000,
      },
    ];

    const top = topClientesMasOrdenes(filas);

    expect(top.map((c) => c.cedula)).toEqual(['1-0003-0003', '1-0002-0002', '1-0001-0001']);
  });
});
