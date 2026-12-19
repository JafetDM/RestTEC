import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { GeneradorPdfService } from '../generador-pdf.service';
import { ErrorReportes, ReportesApi, ReportesApiPrueba } from '../reportes-api';
import { PlatoMasVendido } from '../reportes.models';
import { VistaReportes } from './vista-reportes';

describe('VistaReportes', () => {
  let fixture: ComponentFixture<VistaReportes>;
  let api: ReportesApiPrueba;
  let pdfMock: {
    descargarReporte: ReturnType<typeof vi.fn>;
    descargarConsolidado: ReturnType<typeof vi.fn>;
  };
  let dom: HTMLElement;

  async function iniciar(configurar?: (api: ReportesApiPrueba) => void): Promise<void> {
    api = new ReportesApiPrueba();
    pdfMock = {
      descargarReporte: vi.fn().mockResolvedValue('top-10-platos-mas-vendidos-2027-01-04.pdf'),
      descargarConsolidado: vi.fn().mockResolvedValue('reportes-resttec-2027-01-04.pdf'),
    };
    configurar?.(api);
    TestBed.configureTestingModule({
      imports: [VistaReportes],
      providers: [
        provideRouter([]),
        { provide: ReportesApi, useValue: api },
        { provide: GeneradorPdfService, useValue: pdfMock },
      ],
    });
    fixture = TestBed.createComponent(VistaReportes);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const tab = (tipo: string) =>
    dom.querySelector<HTMLButtonElement>(`button[data-reporte="${tipo}"]`);
  const botonPorTexto = (txt: string) =>
    [...dom.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent!.trim() === txt,
    );
  const filasBody = () => [...dom.querySelectorAll('tbody tr')];

  it('muestra por defecto el Top 10 de platos más vendidos y el restaurante actual', async () => {
    await iniciar();

    expect(dom.querySelector('h1')?.textContent?.trim()).toBe('Reportes');
    expect(dom.querySelector('.encabezado__resumen')?.textContent?.trim()).toBe(
      'RestTEC Cartago Centro',
    );
    expect(dom.querySelector('.panel-reporte h2')?.textContent?.trim()).toBe(
      'Top 10 platos más vendidos',
    );
    expect(filasBody()).toHaveLength(10);
    expect(filasBody()[0].textContent).toContain('Café chorreado');
  });

  it('permite cambiar entre los 4 reportes y renderiza la tabla correspondiente', async () => {
    await iniciar();

    tab('PLATOS_MAS_GANANCIA')!.click();
    await fixture.whenStable();
    expect(dom.querySelector('.panel-reporte h2')?.textContent?.trim()).toBe(
      'Top 10 platos con más ganancias',
    );
    expect(filasBody()).toHaveLength(10);
    expect(dom.textContent).toContain('Ganancia total acumulada');

    tab('PLATOS_MEJOR_FEEDBACK')!.click();
    await fixture.whenStable();
    expect(dom.querySelector('.panel-reporte h2')?.textContent?.trim()).toBe(
      'Top 10 platos con mejor feedback',
    );
    expect(filasBody()).toHaveLength(10);
    expect(filasBody()[0].textContent).toContain('/ 5');

    tab('CLIENTES_MAS_ORDENES')!.click();
    await fixture.whenStable();
    expect(dom.querySelector('.panel-reporte h2')?.textContent?.trim()).toBe(
      'Top 10 clientes con más órdenes',
    );
    expect(filasBody()).toHaveLength(10);
    expect(filasBody()[0].textContent).toContain('Laura Jiménez Mora');
  });

  it('muestra indicador de carga mientras espera respuesta de la API', async () => {
    const pendiente = new Subject<PlatoMasVendido[]>();
    await iniciar((a) => {
      vi.spyOn(a, 'platosMasVendidos').mockReturnValue(pendiente.asObservable());
    });

    expect(dom.querySelector('.estado')?.textContent).toContain('Cargando reportes');
    expect(dom.querySelector('table')).toBeNull();
  });

  it('muestra mensaje amigable en caso de error y permite reintentar', async () => {
    let llamadas = 0;
    await iniciar((a) => {
      const original = a.platosMasVendidos.bind(a);
      vi.spyOn(a, 'platosMasVendidos').mockImplementation(() => {
        llamadas++;
        return llamadas === 1
          ? throwError(() => new ErrorReportes('No se pudo consultar el reporte de ventas.'))
          : original();
      });
    });

    expect(dom.querySelector('.alert-danger')?.textContent).toContain(
      'No se pudo consultar el reporte de ventas.',
    );

    const botonReintentar = dom.querySelector<HTMLButtonElement>('.alert-danger button')!;
    botonReintentar.click();
    await fixture.whenStable();

    expect(dom.querySelector('.alert-danger')).toBeNull();
    expect(filasBody()).toHaveLength(10);
  });

  it('muestra estado vacío cuando un reporte no tiene registros y deshabilita Descargar PDF', async () => {
    await iniciar((a) => {
      vi.spyOn(a, 'platosMejorFeedback').mockReturnValue(of([]));
    });

    tab('PLATOS_MEJOR_FEEDBACK')!.click();
    await fixture.whenStable();

    expect(dom.querySelector('table')).toBeNull();
    expect(dom.querySelector('.alert-info')?.textContent).toContain(
      'Aún no hay datos suficientes',
    );
    expect(botonPorTexto('Descargar PDF')?.disabled).toBe(true);
  });

  it('descarga el PDF del reporte activo y muestra confirmación', async () => {
    await iniciar();

    botonPorTexto('Descargar PDF')!.click();
    await fixture.whenStable();

    expect(pdfMock.descargarReporte).toHaveBeenCalledTimes(1);
    expect(pdfMock.descargarReporte.mock.calls[0][0]).toBe('PLATOS_MAS_VENDIDOS');
    expect(dom.querySelector('.alert-success')?.textContent).toContain(
      'top-10-platos-mas-vendidos-2027-01-04.pdf',
    );
  });

  it('descarga el PDF consolidado con los 4 reportes', async () => {
    await iniciar();

    botonPorTexto('Descargar todos (PDF)')!.click();
    await fixture.whenStable();

    expect(pdfMock.descargarConsolidado).toHaveBeenCalledTimes(1);
    expect(dom.querySelector('.alert-success')?.textContent).toContain(
      'reportes-resttec-2027-01-04.pdf',
    );
  });

  it('muestra mensaje amigable si falla la generación del PDF', async () => {
    await iniciar();
    pdfMock.descargarReporte.mockRejectedValueOnce(new Error('fallo interno'));

    botonPorTexto('Descargar PDF')!.click();
    await fixture.whenStable();

    expect(dom.querySelector('.alert-danger')?.textContent).toContain(
      'No se pudo generar el PDF del reporte',
    );
  });
});
