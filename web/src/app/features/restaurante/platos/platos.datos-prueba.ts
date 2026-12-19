import { Categoria, Ingrediente, Plato } from './platos.models';

/**
 * Datos de prueba del Sprint 1 (vistas sin BD).
 * Incluye las 11 categorías por defecto y los 6 platos predeterminados del enunciado,
 * más algunos platos propios del restaurante que sí se pueden eliminar.
 * Las calorías y los tiempos son valores de ejemplo: el enunciado no los define.
 */

export const CATEGORIAS_POR_DEFECTO: readonly Categoria[] = [
  'Desayunos',
  'Almuerzos',
  'Cenas',
  'Ensaladas',
  'Postres',
  'Café',
  'Cerveza',
  'Vino',
  'Licor',
  'Panadería',
  'Aperitivos',
].map((nombre, i) => ({ idCategoria: i + 1, nombre }));

const NOMBRES_INGREDIENTES = [
  'Arroz', 'Pollo', 'Ensalada rusa', 'Papas tostadas', 'Frijoles molidos', 'Té frío',
  'Albóndigas de carne', 'Fideos', 'Frijoles', 'Cebolla', 'Chile dulce', 'Culantro',
  'Salsa Lizano', 'Huevo', 'Natilla', 'Queso fresco', 'Plátano maduro', 'Café',
  'Ensalada', 'Picadillo', 'Proteína a elegir', 'Res', 'Yuca', 'Chayote', 'Elote',
  'Zanahoria', 'Papa', 'Plátano verde', 'Mondongo', 'Verduras', 'Tubérculos',
  'Palmito', 'Lechuga', 'Tomate', 'Leche', 'Harina', 'Chicharrón', 'Pico de gallo',
  'Tortilla tostada',
];

export const INGREDIENTES_PRUEBA: readonly Ingrediente[] = NOMBRES_INGREDIENTES.map(
  (nombre, i) => ({ idIngrediente: i + 1, nombre }),
);

function categorias(...nombres: string[]): Categoria[] {
  return nombres.map((n) => buscar(CATEGORIAS_POR_DEFECTO, (c) => c.nombre === n, n));
}

function ingredientes(...nombres: string[]): Ingrediente[] {
  return nombres.map((n) => buscar(INGREDIENTES_PRUEBA, (i) => i.nombre === n, n));
}

function buscar<T>(lista: readonly T[], criterio: (x: T) => boolean, nombre: string): T {
  const encontrado = lista.find(criterio);
  if (!encontrado) {
    throw new Error(`Dato de prueba inexistente: ${nombre}`);
  }
  return { ...encontrado };
}

/** Crea una copia nueva de los platos de prueba (cada instancia de la API trabaja sobre la suya). */
export function crearPlatosDePrueba(): Plato[] {
  return [
    {
      idPlato: 1,
      nombre: 'Arroz con Pollo',
      descripcion:
        'Arroz con pollo, acompañado de ensalada rusa, papas tostadas y frijoles molidos, con té frío.',
      calorias: 780,
      tiempoPreparacion: 25,
      esPredeterminado: true,
      categorias: categorias('Almuerzos'),
      ingredientes: ingredientes('Arroz', 'Pollo', 'Ensalada rusa', 'Papas tostadas', 'Frijoles molidos', 'Té frío'),
    },
    {
      idPlato: 2,
      nombre: 'Sopa de albóndigas',
      descripcion: 'Albóndigas de carne con fideos y té frío.',
      calorias: 520,
      tiempoPreparacion: 30,
      esPredeterminado: true,
      categorias: categorias('Almuerzos', 'Cenas'),
      ingredientes: ingredientes('Albóndigas de carne', 'Fideos', 'Té frío'),
    },
    {
      idPlato: 3,
      nombre: 'Gallo pinto',
      descripcion:
        'Arroz y frijoles sofritos con cebolla, chile dulce, culantro y salsa Lizano, con huevo, natilla, queso fresco, plátano maduro y café.',
      calorias: 690,
      tiempoPreparacion: 15,
      esPredeterminado: true,
      categorias: categorias('Desayunos'),
      ingredientes: ingredientes(
        'Arroz', 'Frijoles', 'Cebolla', 'Chile dulce', 'Culantro', 'Salsa Lizano',
        'Huevo', 'Natilla', 'Queso fresco', 'Plátano maduro', 'Café',
      ),
    },
    {
      idPlato: 4,
      nombre: 'Casado',
      descripcion:
        'Arroz blanco, frijoles, ensalada, plátano maduro frito, picadillo y proteína a elegir (pollo, res, cerdo o pescado), con té frío.',
      calorias: 850,
      tiempoPreparacion: 20,
      esPredeterminado: true,
      categorias: categorias('Almuerzos', 'Cenas'),
      ingredientes: ingredientes(
        'Arroz', 'Frijoles', 'Ensalada', 'Plátano maduro', 'Picadillo', 'Proteína a elegir', 'Té frío',
      ),
    },
    {
      idPlato: 5,
      nombre: 'Olla de carne',
      descripcion:
        'Caldo casero con res, yuca, chayote, elote, zanahoria, papa y plátano verde, con té frío.',
      calorias: 610,
      tiempoPreparacion: 45,
      esPredeterminado: true,
      categorias: categorias('Almuerzos'),
      ingredientes: ingredientes(
        'Res', 'Yuca', 'Chayote', 'Elote', 'Zanahoria', 'Papa', 'Plátano verde', 'Té frío',
      ),
    },
    {
      idPlato: 6,
      nombre: 'Sopa de Mondongo',
      descripcion: 'Mondongo, verduras y tubérculos, con té frío.',
      calorias: 540,
      tiempoPreparacion: 40,
      esPredeterminado: true,
      categorias: categorias('Almuerzos'),
      ingredientes: ingredientes('Mondongo', 'Verduras', 'Tubérculos', 'Té frío'),
    },
    {
      idPlato: 7,
      nombre: 'Ensalada de palmito',
      descripcion: 'Palmito, lechuga y tomate con aderezo de la casa.',
      calorias: 210,
      tiempoPreparacion: 10,
      esPredeterminado: false,
      categorias: categorias('Ensaladas'),
      ingredientes: ingredientes('Palmito', 'Lechuga', 'Tomate'),
    },
    {
      idPlato: 8,
      nombre: 'Chifrijo',
      descripcion: 'Arroz, frijoles, chicharrón y pico de gallo, con tortilla tostada.',
      calorias: 720,
      tiempoPreparacion: 15,
      esPredeterminado: false,
      categorias: categorias('Aperitivos'),
      ingredientes: ingredientes('Arroz', 'Frijoles', 'Chicharrón', 'Pico de gallo', 'Tortilla tostada'),
    },
    {
      idPlato: 9,
      nombre: 'Tres leches',
      descripcion: 'Bizcocho húmedo bañado en tres leches.',
      calorias: 430,
      tiempoPreparacion: 5,
      esPredeterminado: false,
      categorias: categorias('Postres', 'Panadería'),
      ingredientes: ingredientes('Leche', 'Harina', 'Huevo'),
    },
    {
      idPlato: 10,
      nombre: 'Café chorreado',
      descripcion: 'Café costarricense preparado en chorreador.',
      calorias: 5,
      tiempoPreparacion: 5,
      esPredeterminado: false,
      categorias: categorias('Café'),
      ingredientes: ingredientes('Café'),
    },
  ];
}
