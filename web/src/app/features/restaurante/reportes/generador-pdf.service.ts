import { Injectable } from '@angular/core';
import type { jsPDF as JsPdfDocument } from 'jspdf';
import type { UserOptions } from 'jspdf-autotable';
import { ResumenReportes, TipoReporte } from './reportes.models';
import {
  METADATOS_REPORTES,
  fechaParaArchivo,
  formatoCalificacion,
  formatoColonesPdf,
  formatoFechaHora,
  metadatoDeReporte,
} from './reportes.utils';

/** Colores de la identidad visual "cocina tica" (D-16) en RGB. */
const COLOR_CULANTRO: [number, number, number] = [30, 77, 59];
const COLOR_MADURO: [number, number, number] = [242, 179, 61];
const COLOR_TINTA: [number, number, number] = [26, 36, 32];
const COLOR_TINTA_SUAVE: [number, number, number] = [80, 96, 90];
const COLOR_FILA_ALTERNA: [number, number, number] = [244, 247, 245];
const COLOR_TOTAL_FONDO: [number, number, number] = [232, 238, 234];

type AutoTableFn = (doc: JsPdfDocument, options: UserOptions) => void;

interface TablaReporte {
  columnas: string[];
  filas: (string | number)[][];
  pie?: (string | number)[][];
  estilosColumnas: UserOptions['columnStyles'];
}

/**
 * Servicio generador de PDFs para los reportes gerenciales (US12).
 *
 * Carga `jspdf` y `jspdf-autotable` de forma diferida (`await import(...)`) para mantener
 * el paquete inicial de Angular intacto dentro del presupuesto (D-35).
 * Funciona 100 % en el navegador del cliente (sin CDNs ni binarios nativos en el servidor),
 * por lo que opera igual en localhost, IIS (Sprint 2) y Azure (Sprint 3).
 */
@Injectable({ providedIn: 'root' })
export class GeneradorPdfService {
  /** Genera y descarga el PDF del reporte seleccionado. */
  async descargarReporte(tipo: TipoReporte, resumen: ResumenReportes): Promise<string> {
    const { doc, autoTable } = await this.crearDocumento();
    this.dibujarSeccionReporte(doc, autoTable, tipo, resumen);
    this.agregarPiesDePagina(doc, resumen);

    const meta = metadatoDeReporte(tipo);
    const archivo = `${meta.nombreArchivo}-${fechaParaArchivo(resumen.generadoEn)}.pdf`;
    this.guardarDocumento(doc, archivo);
    return archivo;
  }

  /** Genera y descarga un único PDF consolidado con los 4 reportes (uno por página). */
  async descargarConsolidado(resumen: ResumenReportes): Promise<string> {
    const { doc, autoTable } = await this.crearDocumento();

    METADATOS_REPORTES.forEach((meta, indice) => {
      if (indice > 0) {
        doc.addPage();
      }
      this.dibujarSeccionReporte(doc, autoTable, meta.tipo, resumen);
    });

    this.agregarPiesDePagina(doc, resumen);

    const archivo = `reportes-resttec-${fechaParaArchivo(resumen.generadoEn)}.pdf`;
    this.guardarDocumento(doc, archivo);
    return archivo;
  }

  /** Punto aislado para disparar la descarga (sobrescribible o espiable en pruebas). */
  protected guardarDocumento(doc: JsPdfDocument, nombreArchivo: string): void {
    doc.save(nombreArchivo);
  }

  /** Carga las librerías PDF bajo demanda para no engordar el bundle inicial. */
  private async crearDocumento(): Promise<{ doc: JsPdfDocument; autoTable: AutoTableFn }> {
    const [{ jsPDF }, autoTableMod] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    const autoTable = autoTableMod.default as AutoTableFn;
    return { doc, autoTable };
  }

  private dibujarSeccionReporte(
    doc: JsPdfDocument,
    autoTable: AutoTableFn,
    tipo: TipoReporte,
    resumen: ResumenReportes,
  ): void {
    const anchoPagina = doc.internal.pageSize.getWidth();
    const margenX = 14;
    const meta = metadatoDeReporte(tipo);

    // Banda superior verde culantro
    doc.setFillColor(...COLOR_CULANTRO);
    doc.rect(0, 0, anchoPagina, 26, 'F');

    // Línea de acento amarillo maduro
    doc.setFillColor(...COLOR_MADURO);
    doc.rect(0, 26, anchoPagina, 1.8, 'F');

    // Marca y datos del restaurante
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text('RestTEC', margenX, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(resumen.restaurante.nombre, margenX, 18.5);
    doc.text(
      `${resumen.restaurante.ubicacion}  |  Tel. ${resumen.restaurante.telefono}`,
      margenX,
      23,
    );

    const fechaTexto = formatoFechaHora(resumen.generadoEn);
    if (fechaTexto) {
      doc.setFontSize(9);
      doc.text(`Generado: ${fechaTexto}`, anchoPagina - margenX, 18.5, { align: 'right' });
    }

    // Título y descripción del reporte
    doc.setTextColor(...COLOR_TINTA);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(meta.titulo, margenX, 38);

    doc.setTextColor(...COLOR_TINTA_SUAVE);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(meta.descripcion, margenX, 44);

    const tabla = this.construirTabla(tipo, resumen);

    if (tabla.filas.length === 0) {
      doc.setTextColor(...COLOR_TINTA_SUAVE);
      doc.setFontSize(10);
      doc.text('Aún no hay datos suficientes para este reporte.', margenX, 56);
      return;
    }

    autoTable(doc, {
      startY: 50,
      margin: { left: margenX, right: margenX, bottom: 20 },
      head: [tabla.columnas],
      body: tabla.filas,
      foot: tabla.pie,
      showFoot: 'lastPage',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        textColor: COLOR_TINTA,
        cellPadding: 2.8,
        lineColor: [215, 223, 219],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: COLOR_CULANTRO,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: COLOR_TOTAL_FONDO,
        textColor: COLOR_TINTA,
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: COLOR_FILA_ALTERNA,
      },
      columnStyles: tabla.estilosColumnas,
    });
  }

  private construirTabla(tipo: TipoReporte, resumen: ResumenReportes): TablaReporte {
    switch (tipo) {
      case 'PLATOS_MAS_VENDIDOS': {
        const filas = resumen.platosMasVendidos;
        const totalUnidades = filas.reduce((s, f) => s + f.unidadesVendidas, 0);
        const totalIngresos = filas.reduce((s, f) => s + f.ingresosTotales, 0);
        return {
          columnas: ['#', 'Plato', 'Categorías', 'Unidades', 'Precio unit.', 'Ingresos totales'],
          filas: filas.map((f, i) => [
            i + 1,
            f.nombre,
            f.categorias.join(', '),
            f.unidadesVendidas,
            formatoColonesPdf(f.precioUnitario),
            formatoColonesPdf(f.ingresosTotales),
          ]),
          pie: [
            [
              '',
              `Total Top ${filas.length}`,
              '',
              totalUnidades,
              '',
              formatoColonesPdf(totalIngresos),
            ],
          ],
          estilosColumnas: {
            0: { halign: 'center', cellWidth: 10 },
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right', fontStyle: 'bold' },
          },
        };
      }

      case 'PLATOS_MAS_GANANCIA': {
        const filas = resumen.platosMasGanancia;
        const totalGanancia = filas.reduce((s, f) => s + f.gananciaTotal, 0);
        return {
          columnas: [
            '#',
            'Plato',
            'Costo',
            'Precio',
            'Ganancia unit.',
            'Unidades',
            'Ganancia total',
          ],
          filas: filas.map((f, i) => [
            i + 1,
            f.nombre,
            formatoColonesPdf(f.costoUnitario),
            formatoColonesPdf(f.precioUnitario),
            formatoColonesPdf(f.gananciaUnitaria),
            f.unidadesVendidas,
            formatoColonesPdf(f.gananciaTotal),
          ]),
          pie: [
            [
              '',
              `Ganancia acumulada (Top ${filas.length})`,
              '',
              '',
              '',
              '',
              formatoColonesPdf(totalGanancia),
            ],
          ],
          estilosColumnas: {
            0: { halign: 'center', cellWidth: 9 },
            2: { halign: 'right' },
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right' },
            6: { halign: 'right', fontStyle: 'bold' },
          },
        };
      }

      case 'PLATOS_MEJOR_FEEDBACK': {
        const filas = resumen.platosMejorFeedback;
        const totalResenas = filas.reduce((s, f) => s + f.cantidadResenas, 0);
        return {
          columnas: ['#', 'Plato', 'Calificación', 'Reseñas', 'Comentario destacado'],
          filas: filas.map((f, i) => [
            i + 1,
            f.nombre,
            formatoCalificacion(f.calificacionPromedio),
            f.cantidadResenas,
            f.comentarioDestacado,
          ]),
          pie: [['', 'Total de reseñas consideradas', '', totalResenas, '']],
          estilosColumnas: {
            0: { halign: 'center', cellWidth: 10 },
            2: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },
            3: { halign: 'right', cellWidth: 20 },
          },
        };
      }

      case 'CLIENTES_MAS_ORDENES': {
        const filas = resumen.clientesMasOrdenes;
        const totalOrdenes = filas.reduce((s, f) => s + f.cantidadOrdenes, 0);
        const totalGastado = filas.reduce((s, f) => s + f.montoTotalGastado, 0);
        return {
          columnas: ['#', 'Cédula', 'Cliente', 'Correo', 'Órdenes', 'Total gastado'],
          filas: filas.map((f, i) => [
            i + 1,
            f.cedula,
            f.nombreCompleto,
            f.correo,
            f.cantidadOrdenes,
            formatoColonesPdf(f.montoTotalGastado),
          ]),
          pie: [
            [
              '',
              '',
              `Total Top ${filas.length} clientes`,
              '',
              totalOrdenes,
              formatoColonesPdf(totalGastado),
            ],
          ],
          estilosColumnas: {
            0: { halign: 'center', cellWidth: 10 },
            1: { cellWidth: 26 },
            4: { halign: 'right', fontStyle: 'bold', cellWidth: 18 },
            5: { halign: 'right', cellWidth: 30 },
          },
        };
      }
    }
  }

  private agregarPiesDePagina(doc: JsPdfDocument, resumen: ResumenReportes): void {
    const totalPaginas = doc.getNumberOfPages();
    const ancho = doc.internal.pageSize.getWidth();
    const alto = doc.internal.pageSize.getHeight();

    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
      doc.setPage(pagina);
      doc.setDrawColor(201, 211, 206);
      doc.setLineWidth(0.2);
      doc.line(14, alto - 14, ancho - 14, alto - 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR_TINTA_SUAVE);
      doc.text(`${resumen.restaurante.nombre} — Reporte gerencial`, 14, alto - 9);
      doc.text(`Página ${pagina} de ${totalPaginas}`, ancho - 14, alto - 9, { align: 'right' });
    }
  }
}
