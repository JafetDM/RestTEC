import { Categoria } from '../platos/platos.models';

/**
 * Modelos del menú para la Vista Administrador de Restaurante (US06).
 * Reflejan la relación OFRECE (RESTAURANTE – PLATO) con sus atributos Costo y Precio.
 * Cada restaurante tiene su propio menú; el restaurante lo determina la sesión del administrador
 * (en el Sprint 2, la API lo toma del token, nunca de un id enviado por la web).
 */

/** Un plato del menú del restaurante con su costo y precio (OFRECE). Montos en colones. */
export interface OpcionMenu {
  idPlato: number;
  nombre: string;
  esPredeterminado: boolean;
  categorias: Categoria[];
  costo: number;
  precio: number;
}

/** Costo y precio que se envían al agregar o actualizar una opción del menú. */
export interface MontosMenu {
  costo: number;
  precio: number;
}
