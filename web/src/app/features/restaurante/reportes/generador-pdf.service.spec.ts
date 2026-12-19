import type { jsPDF as JsPdfDocument } from 'jspdf';
import { GeneradorPdfService } from './generador-pdf.service';
import {
  RESTAURANTE_REPORTES_PRUEBA,
  crearClientesMasOrdenesPrueba,
  crearPlatosMasGananciaPrueba,
  crearPlatosMasVendidosPrueba,
  crearPlatosMejorFeedbackPrueba,
} from './reportes.datos-prueba';
import { ResumenReportes, TipoReporte } from './reportes.models';
import {
  topClientesMasOrdenes,
  topPlatosMasGanancia,
  topPlatosMasVendidos,
  topPlatosMejorFeedback,
} from './reportes.utils';

class GeneradorPdfEspia extends GeneradorPdfService {
  readonly guardados: { archivo: string; paginas: number }[] = [];

  protected override guardarDocumento(doc: JsPdfDocument, nombreArchivo: string): void {
    this.guardados.push({
      archivo: nombreArchivo,
      paginas: doc.getNumberOfPages(),
    });
  }
}

function resumenPrueba(): ResumenReportes {
  return {
    restaurante: { ...RESTAURANTE_REPORTES_PRUEBA },
    generadoEn: '2027-01-04T14:30:00.000Z',
    platosMasVendidos: topPlatosMasVendidos(crearPlatosMasVendidosPrueba()),
    platosMasGanancia: topPlatosMasGanancia(crearPlatosMasGananciaPrueba()),
    platosMejorFeedback: topPlatosMejorFeedback(crearPlatosMejorFeedbackPrueba()),
    clientesMasOrdenes: topClientesMasOrdenes(crearClientesMasOrdenesPrueba()),
  };
}

describe('GeneradorPdfService', () => {
  it.each<TipoReporte>([
    'PLATOS_MAS_VENDIDOS',
    'PLATOS_MAS_GANANCIA',
    'PLATOS_MEJOR_FEEDBACK',
    'CLIENTES_MAS_ORDENES',
  ])('genera el PDF individual sin errores para %s', async (tipo) => {
    const servicio = new GeneradorPdfEspia();

    const archivo = await servicio.descargarReporte(tipo, resumenPrueba());

    expect(archivo).toMatch(/\.pdf$/);
    expect(archivo).toContain('2027-01-04');
    expect(servicio.guardados).toHaveLength(1);
    expect(servicio.guardados[0].archivo).toBe(archivo);
    expect(servicio.guardados[0].paginas).toBeGreaterThanOrEqual(1);
  });

  it('genera un PDF consolidado con los 4 reportes (al menos 4 páginas)', async () => {
    const servicio = new GeneradorPdfEspia();

    const archivo = await servicio.descargarConsolidado(resumenPrueba());

    expect(archivo).toBe('reportes-resttec-2027-01-04.pdf');
    expect(servicio.guardados).toHaveLength(1);
    expect(servicio.guardados[0].paginas).toBeGreaterThanOrEqual(4);
  });

  it('maneja un reporte sin filas sin lanzar excepciones', async () => {
    const servicio = new GeneradorPdfEspia();
    const vacio: ResumenReportes = {
      ...resumenPrueba(),
      platosMejorFeedback: [],
    };

    const archivo = await servicio.descargarReporte('PLATOS_MEJOR_FEEDBACK', vacio);

    expect(archivo).toContain('top-10-platos-mejor-feedback');
    expect(servicio.guardados).toHaveLength(1);
  });
});
