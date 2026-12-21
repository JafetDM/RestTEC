import { Rol } from '../../../core/auth/auth.models';
import { Empleado } from './empleados.models';

/** Límites de validación para empleados. */
export const SALARIO_MIN = 1;
export const SALARIO_MAX = 50_000_000;
export const EDAD_MINIMA_EMPLEADO = 18;
export const CONTRASENA_MIN_LARGO = 8;

/** Roles válidos del sistema (D-08) con su etiqueta en pantalla. */
export const ROLES_EMPLEADO: readonly { codigo: Rol; etiqueta: string }[] = [
  { codigo: 'DUENO', etiqueta: 'Dueño' },
  { codigo: 'ADMIN', etiqueta: 'Administrador' },
  { codigo: 'CHEF', etiqueta: 'Chef' },
];

export const NOMBRE_ROL: Readonly<Record<Rol, string>> = {
  DUENO: 'Dueño',
  ADMIN: 'Administrador',
  CHEF: 'Chef',
};

const formatoColonesIntl = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
});

/** Da formato de colones enteros a un salario, por ejemplo ₡650 000. */
export function formatoColones(monto: number): string {
  return formatoColonesIntl.format(monto);
}

/** Une Nombre1, Nombre2 (si existe), Apellido1 y Apellido2 en un solo texto. */
export function nombreCompletoEmpleado(
  e: Pick<Empleado, 'nombre1' | 'nombre2' | 'apellido1' | 'apellido2'>,
): string {
  return [e.nombre1, e.nombre2, e.apellido1, e.apellido2]
    .map((p) => (p ?? '').trim())
    .filter((p) => p.length > 0)
    .join(' ');
}

/** Normaliza un correo quitando espacios y pasando a minúsculas (D-19 / contrato de auth). */
export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}

/** Validación sencilla y consistente de correo electrónico. */
export function esCorreoValido(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizarCorreo(correo));
}

/** Formatea una fecha "AAAA-MM-DD" como "DD/MM/AAAA" sin depender de DatePipe (D-39). */
export function formatoFechaNacimiento(fechaIso: string): string {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso.trim());
  if (!coincidencia) {
    return '';
  }
  return `${coincidencia[3]}/${coincidencia[2]}/${coincidencia[1]}`;
}

/**
 * Verifica que una fecha "AAAA-MM-DD" exista en el calendario y corresponda
 * al menos a la edad mínima indicada (18 años por defecto).
 */
export function esMayorDeEdad(
  fechaIso: string,
  hoy: Date = new Date(),
  edadMinima = EDAD_MINIMA_EMPLEADO,
): boolean {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso.trim());
  if (!coincidencia) {
    return false;
  }
  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const fecha = new Date(anio, mes - 1, dia);
  if (
    fecha.getFullYear() !== anio ||
    fecha.getMonth() !== mes - 1 ||
    fecha.getDate() !== dia
  ) {
    return false;
  }
  let edad = hoy.getFullYear() - anio;
  const antesDeCumple =
    hoy.getMonth() + 1 < mes || (hoy.getMonth() + 1 === mes && hoy.getDate() < dia);
  if (antesDeCumple) {
    edad--;
  }
  return edad >= edadMinima && anio >= 1900;
}

/** Ordena empleados alfabéticamente por nombre completo sin mutar el arreglo original. */
export function ordenarEmpleados(empleados: readonly Empleado[]): Empleado[] {
  return [...empleados].sort((a, b) =>
    nombreCompletoEmpleado(a).localeCompare(nombreCompletoEmpleado(b), 'es'),
  );
}
