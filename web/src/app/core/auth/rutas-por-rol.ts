import { Rol } from './auth.models';

/** Todos los roles válidos para la web, en el orden en que se muestran. */
export const ROLES: readonly Rol[] = ['DUENO', 'ADMIN', 'CHEF'];

/** Vista de inicio de cada rol (D-09). */
export const RUTA_INICIO: Readonly<Record<Rol, string>> = {
  DUENO: '/administracion',
  ADMIN: '/restaurante',
  CHEF: '/cocina',
};

/** Nombre del rol para mostrar en pantalla. */
export const NOMBRE_ROL: Readonly<Record<Rol, string>> = {
  DUENO: 'Dueño',
  ADMIN: 'Administrador',
  CHEF: 'Chef',
};

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === 'string' && (ROLES as readonly string[]).includes(valor);
}
