import { Rol } from '../../../core/auth/auth.models';
import { Ubicacion } from '../../../core/ubicaciones/ubicaciones.models';

/**
 * Entidad EMPLEADO del modelo conceptual v3 (Vista Administración, US05).
 * Nunca incluye la contraseña ni su hash (regla de seguridad de AGENTS.md).
 */
export interface Empleado {
  idEmpleado: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string;
  /** Fecha de nacimiento en formato ISO corto "AAAA-MM-DD". */
  fechaNacimiento: string;
  residencia: Ubicacion;
  /** Salario mensual en colones enteros. */
  salario: number;
  rol: Rol;
  /** Usuario único para iniciar sesión (normalizado en minúsculas). */
  correo: string;
  /** Teléfonos multivaluados (al menos uno). */
  telefonos: string[];
  /** Relación TRABAJA_EN (N:1): restaurante asignado o `null` si no está asignado. */
  idRestaurante: number | null;
}

/** Datos enviados al crear o actualizar un empleado. */
export interface DatosEmpleadoForm {
  nombre1: string;
  nombre2: string;
  apellido1: string;
  apellido2: string;
  fechaNacimiento: string;
  idProvincia: number;
  idCanton: number;
  idDistrito: number;
  salario: number;
  rol: Rol;
  correo: string;
  /** Obligatoria al crear; al editar puede ir vacía para conservar la actual. */
  contrasena: string;
  telefonos: string[];
}
