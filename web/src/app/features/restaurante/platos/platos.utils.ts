import { Plato } from './platos.models';

/** Atributo derivado PLATO.Cantidad: número de ingredientes del plato (AGENTS.md, sección 4). */
export function cantidadIngredientes(plato: Plato): number {
  return plato.ingredientes.length;
}

/** Nombres de los ingredientes separados por comas (para el texto de ayuda de la tabla). */
export function nombresIngredientes(plato: Plato): string {
  return plato.ingredientes.map((i) => i.nombre).join(', ');
}

/** Texto en minúsculas y sin tildes, para buscar sin importar mayúsculas ni acentos. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Predeterminados primero; dentro de cada grupo, por nombre en orden alfabético. */
export function ordenarPlatos(platos: readonly Plato[]): Plato[] {
  return [...platos].sort(
    (a, b) =>
      Number(b.esPredeterminado) - Number(a.esPredeterminado) ||
      a.nombre.localeCompare(b.nombre, 'es'),
  );
}

/**
 * Filtra por texto (nombre, descripción o ingredientes) y por categoría.
 * `idCategoria` nulo significa "todas las categorías".
 */
export function filtrarPlatos(
  platos: readonly Plato[],
  texto: string,
  idCategoria: number | null,
): Plato[] {
  const busqueda = normalizar(texto);
  return platos.filter((plato) => {
    const enCategoria =
      idCategoria === null || plato.categorias.some((c) => c.idCategoria === idCategoria);
    const coincide =
      busqueda === '' ||
      normalizar(plato.nombre).includes(busqueda) ||
      normalizar(plato.descripcion).includes(busqueda) ||
      plato.ingredientes.some((i) => normalizar(i.nombre).includes(busqueda));
    return enCategoria && coincide;
  });
}
