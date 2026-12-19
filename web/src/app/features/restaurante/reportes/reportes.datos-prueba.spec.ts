import { MENU_PRUEBA } from '../pedidos/datos-prueba';
import {
  RESTAURANTE_REPORTES_PRUEBA,
  crearClientesMasOrdenesPrueba,
  crearPlatosMasGananciaPrueba,
  crearPlatosMasVendidosPrueba,
  crearPlatosMejorFeedbackPrueba,
} from './reportes.datos-prueba';

describe('reportes.datos-prueba', () => {
  it('incluye al menos 10 registros en cada conjunto de datos para validar el Top 10', () => {
    expect(crearPlatosMasVendidosPrueba().length).toBeGreaterThanOrEqual(10);
    expect(crearPlatosMasGananciaPrueba().length).toBeGreaterThanOrEqual(10);
    expect(crearPlatosMejorFeedbackPrueba().length).toBeGreaterThanOrEqual(10);
    expect(crearClientesMasOrdenesPrueba().length).toBeGreaterThanOrEqual(10);
    expect(RESTAURANTE_REPORTES_PRUEBA.nombre).toBeTruthy();
  });

  it('mantiene coherentes los ingresos, costos, precios y ganancias de los platos', () => {
    const vendidos = crearPlatosMasVendidosPrueba();
    const ganancias = crearPlatosMasGananciaPrueba();

    for (const fila of vendidos) {
      expect(fila.ingresosTotales).toBe(fila.unidadesVendidas * fila.precioUnitario);
      expect(fila.categorias.length).toBeGreaterThan(0);
    }

    for (const fila of ganancias) {
      expect(fila.gananciaUnitaria).toBe(fila.precioUnitario - fila.costoUnitario);
      expect(fila.gananciaTotal).toBe(fila.gananciaUnitaria * fila.unidadesVendidas);

      const enMenuPedidos = MENU_PRUEBA[fila.idPlato];
      if (enMenuPedidos) {
        expect(fila.costoUnitario).toBe(enMenuPedidos.costo);
        expect(fila.precioUnitario).toBe(enMenuPedidos.precio);
      }
    }
  });

  it('mantiene calificaciones de feedback válidas (1 a 5) y cédulas únicas en clientes', () => {
    for (const fila of crearPlatosMejorFeedbackPrueba()) {
      expect(fila.calificacionPromedio).toBeGreaterThanOrEqual(1);
      expect(fila.calificacionPromedio).toBeLessThanOrEqual(5);
      expect(fila.cantidadResenas).toBeGreaterThan(0);
      expect(fila.comentarioDestacado.trim().length).toBeGreaterThan(0);
    }

    const clientes = crearClientesMasOrdenesPrueba();
    const cedulas = new Set(clientes.map((c) => c.cedula));
    expect(cedulas.size).toBe(clientes.length);
  });
});
