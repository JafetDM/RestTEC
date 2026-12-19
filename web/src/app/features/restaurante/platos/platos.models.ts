/**
 * Modelos de platos para la Vista Administrador de Restaurante (US06).
 * Reflejan las entidades PLATO, CATEGORÍA e INGREDIENTE y las relaciones PERTENECE y CONTIENE
 * del modelo conceptual. Cuando exista la API, estos tipos deben coincidir con sus DTOs.
 */

/** Categoría de platos (entidad CATEGORÍA). */
export interface Categoria {
  idCategoria: number;
  nombre: string;
}

/** Ingrediente (entidad INGREDIENTE). */
export interface Ingrediente {
  idIngrediente: number;
  nombre: string;
}

/** Plato del catálogo general (entidad PLATO). El costo y el precio van en el menú (OFRECE), no aquí. */
export interface Plato {
  idPlato: number;
  nombre: string;
  descripcion: string;
  calorias: number;
  /** Tiempo estimado de preparación, en minutos. */
  tiempoPreparacion: number;
  /** Los 6 platos predeterminados del enunciado no se pueden eliminar. */
  esPredeterminado: boolean;
  /** Relación PERTENECE: todo plato tiene al menos una categoría. */
  categorias: Categoria[];
  /** Relación CONTIENE: todo plato tiene al menos un ingrediente. */
  ingredientes: Ingrediente[];
}

/** Datos que se envían para crear o actualizar un plato (lo que llena el formulario). */
export interface DatosPlato {
  nombre: string;
  descripcion: string;
  calorias: number;
  /** Minutos. */
  tiempoPreparacion: number;
  idsCategorias: number[];
  idsIngredientes: number[];
}
