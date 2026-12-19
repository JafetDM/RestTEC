import {
  ClienteMasOrdenes,
  DatosRestauranteReporte,
  PlatoMasGanancia,
  PlatoMasVendido,
  PlatoMejorFeedback,
} from './reportes.models';

/**
 * Datos de prueba de los 4 reportes gerenciales (US12, Sprint 1).
 *
 * Se incluyen 12 platos y 12 clientes (más de 10) para comprobar que los cálculos
 * de Top 10 realmente ordenan y recortan los registros.
 * Los costos y precios de los platos 1–6 y 11–15 coinciden con MENU_PRUEBA de pedidos
 * para mantener coherencia en toda la vista del administrador de restaurante (D-44).
 */

/** Restaurante del administrador de prueba (restaurante 1). */
export const RESTAURANTE_REPORTES_PRUEBA: DatosRestauranteReporte = {
  idRestaurante: 1,
  nombre: 'RestTEC Cartago Centro',
  ubicacion: 'Cartago, Cartago, Oriental',
  telefono: '2551-0000',
};

interface RegistroPlatoPrueba {
  idPlato: number;
  nombre: string;
  categorias: string[];
  costoUnitario: number;
  precioUnitario: number;
  unidadesVendidas: number;
  calificacionPromedio: number;
  cantidadResenas: number;
  comentarioDestacado: string;
}

/** Fuente única de métricas de platos para que ventas, ganancias y feedback sean coherentes entre sí. */
const PLATOS_METRICAS_PRUEBA: readonly RegistroPlatoPrueba[] = [
  {
    idPlato: 4,
    nombre: 'Casado',
    categorias: ['Almuerzos', 'Cenas'],
    costoUnitario: 2400,
    precioUnitario: 4500,
    unidadesVendidas: 148,
    calificacionPromedio: 4.9,
    cantidadResenas: 64,
    comentarioDestacado: 'Excelente porción y el plátano maduro siempre llega recién hecho.',
  },
  {
    idPlato: 3,
    nombre: 'Gallo pinto',
    categorias: ['Desayunos'],
    costoUnitario: 1400,
    precioUnitario: 3000,
    unidadesVendidas: 162,
    calificacionPromedio: 4.8,
    cantidadResenas: 71,
    comentarioDestacado: 'Sabor tradicional con buen punto de salsa Lizano y natilla fresca.',
  },
  {
    idPlato: 1,
    nombre: 'Arroz con Pollo',
    categorias: ['Almuerzos'],
    costoUnitario: 2300,
    precioUnitario: 4200,
    unidadesVendidas: 134,
    calificacionPromedio: 4.7,
    cantidadResenas: 53,
    comentarioDestacado: 'Muy bien acompañado con ensalada rusa y papas tostadas.',
  },
  {
    idPlato: 5,
    nombre: 'Olla de carne',
    categorias: ['Almuerzos'],
    costoUnitario: 3000,
    precioUnitario: 5200,
    unidadesVendidas: 112,
    calificacionPromedio: 4.9,
    cantidadResenas: 48,
    comentarioDestacado: 'Caldo casero riquísimo, la carne suave y las verduras en su punto.',
  },
  {
    idPlato: 11,
    nombre: 'Café chorreado',
    categorias: ['Café'],
    costoUnitario: 350,
    precioUnitario: 1000,
    unidadesVendidas: 215,
    calificacionPromedio: 4.6,
    cantidadResenas: 59,
    comentarioDestacado: 'Aroma increíble y siempre servido bien caliente.',
  },
  {
    idPlato: 12,
    nombre: 'Refresco natural',
    categorias: ['Aperitivos'],
    costoUnitario: 400,
    precioUnitario: 1200,
    unidadesVendidas: 184,
    calificacionPromedio: 4.5,
    cantidadResenas: 42,
    comentarioDestacado: 'Natural y sin exceso de azúcar, ideal para el almuerzo.',
  },
  {
    idPlato: 2,
    nombre: 'Sopa de albóndigas',
    categorias: ['Almuerzos', 'Cenas'],
    costoUnitario: 2500,
    precioUnitario: 4600,
    unidadesVendidas: 78,
    calificacionPromedio: 4.6,
    cantidadResenas: 31,
    comentarioDestacado: 'Muy reconfortante, las albóndigas tienen excelente sazón.',
  },
  {
    idPlato: 6,
    nombre: 'Sopa de Mondongo',
    categorias: ['Almuerzos'],
    costoUnitario: 2700,
    precioUnitario: 4800,
    unidadesVendidas: 64,
    calificacionPromedio: 4.4,
    cantidadResenas: 27,
    comentarioDestacado: 'Sabor auténtico de fin de semana, porción generosa.',
  },
  {
    idPlato: 8,
    nombre: 'Chifrijo',
    categorias: ['Aperitivos'],
    costoUnitario: 1900,
    precioUnitario: 4200,
    unidadesVendidas: 126,
    calificacionPromedio: 4.8,
    cantidadResenas: 58,
    comentarioDestacado: 'Chicharrón crujiente y pico de gallo muy fresco.',
  },
  {
    idPlato: 15,
    nombre: 'Tres leches',
    categorias: ['Postres', 'Panadería'],
    costoUnitario: 900,
    precioUnitario: 2200,
    unidadesVendidas: 96,
    calificacionPromedio: 4.7,
    cantidadResenas: 44,
    comentarioDestacado: 'Bizcocho bien húmedo y merengue ligero.',
  },
  {
    idPlato: 13,
    nombre: 'Cerveza nacional',
    categorias: ['Cerveza'],
    costoUnitario: 900,
    precioUnitario: 1800,
    unidadesVendidas: 89,
    calificacionPromedio: 4.2,
    cantidadResenas: 23,
    comentarioDestacado: 'Siempre bien fría.',
  },
  {
    idPlato: 7,
    nombre: 'Ensalada de palmito',
    categorias: ['Ensaladas'],
    costoUnitario: 1200,
    precioUnitario: 2900,
    unidadesVendidas: 52,
    calificacionPromedio: 4.3,
    cantidadResenas: 19,
    comentarioDestacado: 'Fresca y ligera, excelente opción de entrada.',
  },
];

/** Genera las filas de platos vendidos (12 registros sin recortar). */
export function crearPlatosMasVendidosPrueba(): PlatoMasVendido[] {
  return PLATOS_METRICAS_PRUEBA.map((p) => ({
    idPlato: p.idPlato,
    nombre: p.nombre,
    categorias: [...p.categorias],
    unidadesVendidas: p.unidadesVendidas,
    precioUnitario: p.precioUnitario,
    ingresosTotales: p.unidadesVendidas * p.precioUnitario,
  }));
}

/** Genera las filas de ganancias por plato (12 registros sin recortar). */
export function crearPlatosMasGananciaPrueba(): PlatoMasGanancia[] {
  return PLATOS_METRICAS_PRUEBA.map((p) => {
    const gananciaUnitaria = p.precioUnitario - p.costoUnitario;
    return {
      idPlato: p.idPlato,
      nombre: p.nombre,
      costoUnitario: p.costoUnitario,
      precioUnitario: p.precioUnitario,
      gananciaUnitaria,
      unidadesVendidas: p.unidadesVendidas,
      gananciaTotal: gananciaUnitaria * p.unidadesVendidas,
    };
  });
}

/** Genera las filas de feedback por plato (12 registros sin recortar). */
export function crearPlatosMejorFeedbackPrueba(): PlatoMejorFeedback[] {
  return PLATOS_METRICAS_PRUEBA.map((p) => ({
    idPlato: p.idPlato,
    nombre: p.nombre,
    calificacionPromedio: p.calificacionPromedio,
    cantidadResenas: p.cantidadResenas,
    comentarioDestacado: p.comentarioDestacado,
  }));
}

/** Genera las filas de clientes frecuentes (12 registros sin recortar). */
export function crearClientesMasOrdenesPrueba(): ClienteMasOrdenes[] {
  return [
    {
      cedula: '1-1234-0567',
      nombreCompleto: 'Laura Jiménez Mora',
      correo: 'laura.jimenez@correo.cr',
      cantidadOrdenes: 24,
      montoTotalGastado: 198400,
    },
    {
      cedula: '3-0456-0789',
      nombreCompleto: 'Andrés Quesada Rojas',
      correo: 'andres.quesada@correo.cr',
      cantidadOrdenes: 21,
      montoTotalGastado: 174200,
    },
    {
      cedula: '1-0745-0312',
      nombreCompleto: 'Marco Vinicio Rojas Brenes',
      correo: 'marco.rojas@correo.cr',
      cantidadOrdenes: 19,
      montoTotalGastado: 215600,
    },
    {
      cedula: '2-0789-0123',
      nombreCompleto: 'Sofía Vargas Castro',
      correo: 'sofia.vargas@correo.cr',
      cantidadOrdenes: 18,
      montoTotalGastado: 132900,
    },
    {
      cedula: '1-0987-0654',
      nombreCompleto: 'José Pablo Arias Solís',
      correo: 'jose.arias@correo.cr',
      cantidadOrdenes: 16,
      montoTotalGastado: 141800,
    },
    {
      cedula: '4-0321-0987',
      nombreCompleto: 'Valeria Chaves Brenes',
      correo: 'valeria.chaves@correo.cr',
      cantidadOrdenes: 15,
      montoTotalGastado: 118500,
    },
    {
      cedula: '5-0234-0876',
      nombreCompleto: 'Gabriela Mora Salas',
      correo: 'gabriela.mora@correo.cr',
      cantidadOrdenes: 14,
      montoTotalGastado: 109200,
    },
    {
      cedula: '1-1567-0234',
      nombreCompleto: 'Daniela Herrera Umaña',
      correo: 'daniela.herrera@correo.cr',
      cantidadOrdenes: 13,
      montoTotalGastado: 126400,
    },
    {
      cedula: '3-0512-0441',
      nombreCompleto: 'Esteban Cordero Mata',
      correo: 'esteban.cordero@correo.cr',
      cantidadOrdenes: 12,
      montoTotalGastado: 94600,
    },
    {
      cedula: '2-0643-0918',
      nombreCompleto: 'Camila Navarro Alpízar',
      correo: 'camila.navarro@correo.cr',
      cantidadOrdenes: 11,
      montoTotalGastado: 88300,
    },
    {
      cedula: '1-1398-0721',
      nombreCompleto: 'Diego Solano Villalobos',
      correo: 'diego.solano@correo.cr',
      cantidadOrdenes: 9,
      montoTotalGastado: 71500,
    },
    {
      cedula: '6-0188-0532',
      nombreCompleto: 'Natalia Acuña Pérez',
      correo: 'natalia.acuna@correo.cr',
      cantidadOrdenes: 7,
      montoTotalGastado: 58900,
    },
  ];
}
