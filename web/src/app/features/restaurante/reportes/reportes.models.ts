/** Identificador de cada uno de los cuatro reportes gerenciales del enunciado. */
export type TipoReporte =
  | 'PLATOS_MAS_VENDIDOS'
  | 'PLATOS_MAS_GANANCIA'
  | 'PLATOS_MEJOR_FEEDBACK'
  | 'CLIENTES_MAS_ORDENES';

/** Datos del restaurante que aparecen en el encabezado del reporte y del PDF. */
export interface DatosRestauranteReporte {
  idRestaurante: number;
  nombre: string;
  ubicacion: string;
  telefono: string;
}

/** Metadatos de presentación para cada tipo de reporte. */
export interface MetadatoReporte {
  tipo: TipoReporte;
  titulo: string;
  tituloCorto: string;
  descripcion: string;
  nombreArchivo: string;
}

/** Fila del reporte "Top 10 de los platos más vendidos". */
export interface PlatoMasVendido {
  idPlato: number;
  nombre: string;
  categorias: string[];
  unidadesVendidas: number;
  precioUnitario: number;
  ingresosTotales: number;
}

/** Fila del reporte "Top 10 de los platos que más ganancias generan". */
export interface PlatoMasGanancia {
  idPlato: number;
  nombre: string;
  costoUnitario: number;
  precioUnitario: number;
  gananciaUnitaria: number;
  unidadesVendidas: number;
  gananciaTotal: number;
}

/** Fila del reporte "Top 10 de los platos con mejor feedback" (origen: MongoDB). */
export interface PlatoMejorFeedback {
  idPlato: number;
  nombre: string;
  calificacionPromedio: number;
  cantidadResenas: number;
  comentarioDestacado: string;
}

/** Fila del reporte "Top 10 de los clientes que más órdenes han generado". */
export interface ClienteMasOrdenes {
  cedula: string;
  nombreCompleto: string;
  correo: string;
  cantidadOrdenes: number;
  montoTotalGastado: number;
}

/** Conjunto completo de los cuatro reportes para vista o exportación consolidada. */
export interface ResumenReportes {
  restaurante: DatosRestauranteReporte;
  generadoEn: string;
  platosMasVendidos: PlatoMasVendido[];
  platosMasGanancia: PlatoMasGanancia[];
  platosMejorFeedback: PlatoMejorFeedback[];
  clientesMasOrdenes: ClienteMasOrdenes[];
}
