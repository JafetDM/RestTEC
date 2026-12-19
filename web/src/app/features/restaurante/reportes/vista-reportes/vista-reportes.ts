import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { NavRestaurante } from '../../nav-restaurante/nav-restaurante';
import { GeneradorPdfService } from '../generador-pdf.service';
import { ErrorReportes, ReportesApi } from '../reportes-api';
import {
  ClienteMasOrdenes,
  DatosRestauranteReporte,
  PlatoMasGanancia,
  PlatoMasVendido,
  PlatoMejorFeedback,
  ResumenReportes,
  TipoReporte,
} from '../reportes.models';
import {
  METADATOS_REPORTES,
  formatoCalificacion,
  formatoColones,
  metadatoDeReporte,
} from '../reportes.utils';

/**
 * Vista de reportes gerenciales del Administrador de Restaurante (/restaurante/reportes).
 * Muestra los 4 reportes Top 10 exigidos por el enunciado usando la abstracción ReportesApi.
 */
@Component({
  selector: 'app-vista-reportes',
  imports: [NavRestaurante],
  templateUrl: './vista-reportes.html',
  styleUrl: './vista-reportes.scss',
})
export class VistaReportes implements OnInit {
  private readonly api = inject(ReportesApi);
  private readonly generadorPdf = inject(GeneradorPdfService);

  protected readonly metadatos = METADATOS_REPORTES;
  protected readonly colones = formatoColones;
  protected readonly calificacion = formatoCalificacion;

  protected readonly reporteActivo = signal<TipoReporte>('PLATOS_MAS_VENDIDOS');
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly generandoPdf = signal<'actual' | 'todos' | null>(null);
  protected readonly avisoPdf = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  protected readonly restaurante = signal<DatosRestauranteReporte | null>(null);
  protected readonly platosMasVendidos = signal<PlatoMasVendido[]>([]);
  protected readonly platosMasGanancia = signal<PlatoMasGanancia[]>([]);
  protected readonly platosMejorFeedback = signal<PlatoMejorFeedback[]>([]);
  protected readonly clientesMasOrdenes = signal<ClienteMasOrdenes[]>([]);

  protected readonly metadatoActivo = computed(() => metadatoDeReporte(this.reporteActivo()));

  protected readonly cantidadFilasActivas = computed(() => {
    switch (this.reporteActivo()) {
      case 'PLATOS_MAS_VENDIDOS':
        return this.platosMasVendidos().length;
      case 'PLATOS_MAS_GANANCIA':
        return this.platosMasGanancia().length;
      case 'PLATOS_MEJOR_FEEDBACK':
        return this.platosMejorFeedback().length;
      case 'CLIENTES_MAS_ORDENES':
        return this.clientesMasOrdenes().length;
    }
  });

  protected readonly totalUnidadesVendidas = computed(() =>
    this.platosMasVendidos().reduce((suma, f) => suma + f.unidadesVendidas, 0),
  );

  protected readonly totalIngresosVendidos = computed(() =>
    this.platosMasVendidos().reduce((suma, f) => suma + f.ingresosTotales, 0),
  );

  protected readonly totalGananciaAcumulada = computed(() =>
    this.platosMasGanancia().reduce((suma, f) => suma + f.gananciaTotal, 0),
  );

  protected readonly totalResenas = computed(() =>
    this.platosMejorFeedback().reduce((suma, f) => suma + f.cantidadResenas, 0),
  );

  protected readonly totalOrdenesClientes = computed(() =>
    this.clientesMasOrdenes().reduce((suma, f) => suma + f.cantidadOrdenes, 0),
  );

  protected readonly totalGastadoClientes = computed(() =>
    this.clientesMasOrdenes().reduce((suma, f) => suma + f.montoTotalGastado, 0),
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected seleccionarReporte(tipo: TipoReporte): void {
    this.reporteActivo.set(tipo);
    this.avisoPdf.set(null);
  }

  protected async descargarPdfActual(): Promise<void> {
    const resumen = this.construirResumen();
    if (!resumen || this.generandoPdf() !== null) {
      return;
    }

    this.generandoPdf.set('actual');
    this.avisoPdf.set(null);
    try {
      const archivo = await this.generadorPdf.descargarReporte(this.reporteActivo(), resumen);
      this.avisoPdf.set({
        tipo: 'exito',
        texto: `Se descargó el PDF «${archivo}».`,
      });
    } catch {
      this.avisoPdf.set({
        tipo: 'error',
        texto: 'No se pudo generar el PDF del reporte. Intenta de nuevo.',
      });
    } finally {
      this.generandoPdf.set(null);
    }
  }

  protected async descargarPdfTodos(): Promise<void> {
    const resumen = this.construirResumen();
    if (!resumen || this.generandoPdf() !== null) {
      return;
    }

    this.generandoPdf.set('todos');
    this.avisoPdf.set(null);
    try {
      const archivo = await this.generadorPdf.descargarConsolidado(resumen);
      this.avisoPdf.set({
        tipo: 'exito',
        texto: `Se descargó el PDF consolidado «${archivo}».`,
      });
    } catch {
      this.avisoPdf.set({
        tipo: 'error',
        texto: 'No se pudo generar el PDF consolidado. Intenta de nuevo.',
      });
    } finally {
      this.generandoPdf.set(null);
    }
  }

  private construirResumen(): ResumenReportes | null {
    const rest = this.restaurante();
    if (!rest) {
      return null;
    }
    return {
      restaurante: rest,
      generadoEn: new Date().toISOString(),
      platosMasVendidos: this.platosMasVendidos(),
      platosMasGanancia: this.platosMasGanancia(),
      platosMejorFeedback: this.platosMejorFeedback(),
      clientesMasOrdenes: this.clientesMasOrdenes(),
    };
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);

    forkJoin({
      restaurante: this.api.restauranteActual(),
      platosMasVendidos: this.api.platosMasVendidos(),
      platosMasGanancia: this.api.platosMasGanancia(),
      platosMejorFeedback: this.api.platosMejorFeedback(),
      clientesMasOrdenes: this.api.clientesMasOrdenes(),
    }).subscribe({
      next: (datos) => {
        this.restaurante.set(datos.restaurante);
        this.platosMasVendidos.set(datos.platosMasVendidos);
        this.platosMasGanancia.set(datos.platosMasGanancia);
        this.platosMejorFeedback.set(datos.platosMejorFeedback);
        this.clientesMasOrdenes.set(datos.clientesMasOrdenes);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorReportes
            ? err.message
            : 'No se pudieron cargar los reportes del restaurante. Intenta de nuevo.',
        );
        this.cargando.set(false);
      },
    });
  }
}
