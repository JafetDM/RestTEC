import type { PlatoMenu } from './menu.models';

/** Precios e identificadores de Cartago según MENU_PRUEBA de US07. */
const cartago: PlatoMenu[] = [
  { idPlato: 1, nombre: 'Arroz con pollo', descripcion: 'Arroz con pollo, ensalada rusa, papas tostadas y frijoles molidos, con té frío.', categorias: ['Almuerzos'], calorias: 780, tiempoPreparacion: 25, precio: 4200 },
  { idPlato: 2, nombre: 'Sopa de albóndigas', descripcion: 'Albóndigas de carne con fideos y té frío.', categorias: ['Almuerzos', 'Cenas'], calorias: 520, tiempoPreparacion: 30, precio: 4600 },
  { idPlato: 3, nombre: 'Gallo pinto', descripcion: 'Arroz y frijoles con huevo, natilla, queso fresco, plátano maduro y café.', categorias: ['Desayunos'], calorias: 690, tiempoPreparacion: 15, precio: 3000 },
  { idPlato: 4, nombre: 'Casado', descripcion: 'Arroz, frijoles, ensalada, plátano maduro, picadillo, proteína y té frío.', categorias: ['Almuerzos', 'Cenas'], calorias: 850, tiempoPreparacion: 20, precio: 4500 },
  { idPlato: 5, nombre: 'Olla de carne', descripcion: 'Caldo casero con res, yuca, chayote, elote, zanahoria, papa y plátano verde.', categorias: ['Almuerzos'], calorias: 610, tiempoPreparacion: 45, precio: 5200 },
  { idPlato: 6, nombre: 'Sopa de mondongo', descripcion: 'Mondongo, verduras y tubérculos, con té frío.', categorias: ['Almuerzos'], calorias: 540, tiempoPreparacion: 40, precio: 4800 },
  { idPlato: 11, nombre: 'Café chorreado', descripcion: 'Café costarricense preparado en chorreador.', categorias: ['Café'], calorias: 5, tiempoPreparacion: 5, precio: 1000 },
  { idPlato: 12, nombre: 'Refresco natural', descripcion: 'Bebida de fruta natural de temporada.', categorias: ['Bebidas'], calorias: 120, tiempoPreparacion: 5, precio: 1200 },
  { idPlato: 13, nombre: 'Cerveza nacional', descripcion: 'Cerveza nacional fría.', categorias: ['Cerveza'], calorias: 150, tiempoPreparacion: 5, precio: 1800 },
  { idPlato: 15, nombre: 'Tres leches', descripcion: 'Bizcocho húmedo bañado en tres leches.', categorias: ['Postres', 'Panadería'], calorias: 430, tiempoPreparacion: 5, precio: 2200 },
];

/** Ofertas ficticias por sucursal para demostrar que el menú y el precio dependen del restaurante. */
const ofertas: Record<number, Record<number, number>> = {
  2: { 1: 4500, 3: 3200, 4: 4800, 5: 5500, 11: 1200, 12: 1500, 15: 2500 },
  3: { 2: 4400, 3: 2800, 4: 4300, 6: 4700, 11: 1000, 13: 1700, 15: 2100 },
};

/** Consulta temporal del menú. Se sustituirá por la fuente de datos del Sprint 2. */
export function menuRestaurante(idRestaurante: number): PlatoMenu[] {
  if (idRestaurante === 1) return cartago;
  const precios = ofertas[idRestaurante];
  if (!precios) return [];
  return cartago.filter(plato => precios[plato.idPlato] !== undefined)
    .map(plato => ({ ...plato, precio: precios[plato.idPlato] }));
}
