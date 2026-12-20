import { provincias } from './ubicaciones';

/** Datos personales y de contacto de un cliente. */
export interface DatosCliente {
  cedula: string;
  nombre1: string;
  nombre2: string;
  apellido1: string;
  apellido2: string;
  fechaNacimiento: string;
  provincia: string;
  canton: string;
  distrito: string;
  telefonos: string[];
  correo: string;
}

/** Datos del formulario de alta o edición de un cliente. */
export interface DatosRegistro extends DatosCliente {
  contrasena: string;
  confirmarContrasena: string;
}

export type ErroresRegistro = Partial<Record<keyof DatosRegistro, string>>;

/** Convierte los dígitos ingresados en una fecha DD/MM/AAAA. */
export function formatearFecha(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 8);
  return [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4)]
    .filter(Boolean).join('/');
}

function fechaValida(valor: string): boolean {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(valor)) return false;
  const [dia, mes, anio] = valor.split('/').map(Number);
  const fecha = new Date(0);
  fecha.setFullYear(anio, mes - 1, dia);
  fecha.setHours(0, 0, 0, 0);
  return anio > 0 && fecha.getFullYear() === anio && fecha.getMonth() === mes - 1
    && fecha.getDate() === dia && fecha <= new Date();
}

/** Valida los datos de registro sin modificar el formulario. */
export function validarRegistro(datos: DatosRegistro, exigirContrasena = true): ErroresRegistro {
  const errores: ErroresRegistro = {};
  if (!/^\d+$/.test(datos.cedula.trim())) errores.cedula = 'Ingresa un número de cédula válido.';
  if (!datos.nombre1.trim()) errores.nombre1 = 'Ingresa tu primer nombre.';
  if (!datos.apellido1.trim()) errores.apellido1 = 'Ingresa tu primer apellido.';
  if (!fechaValida(datos.fechaNacimiento)) errores.fechaNacimiento = 'Ingresa una fecha válida (DD/MM/AAAA).';

  const provincia = provincias.find(item => item.nombre === datos.provincia);
  const canton = provincia?.cantones.find(item => item.nombre === datos.canton);
  if (!provincia) errores.provincia = 'Selecciona una provincia.';
  if (!canton) errores.canton = 'Selecciona un cantón.';
  if (!canton?.distritos.includes(datos.distrito)) errores.distrito = 'Selecciona un distrito.';

  const telefonos = datos.telefonos.map(telefono => telefono.trim());
  if (telefonos.length === 0 || telefonos.some(telefono => !/^\+?[\d ()-]+$/.test(telefono) || telefono.replace(/\D/g, '').length < 8 || telefono.replace(/\D/g, '').length > 15)) {
    errores.telefonos = 'Ingresa al menos un teléfono válido de 8 a 15 dígitos.';
  } else if (new Set(telefonos.map(telefono => telefono.replace(/\D/g, ''))).size !== telefonos.length) {
    errores.telefonos = 'Elimina los números de teléfono repetidos.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) errores.correo = 'Ingresa un correo electrónico válido.';
  if (exigirContrasena || datos.contrasena || datos.confirmarContrasena) {
    if (!datos.contrasena.trim()) errores.contrasena = 'Ingresa una contraseña.';
    if (!datos.confirmarContrasena || datos.confirmarContrasena !== datos.contrasena) errores.confirmarContrasena = 'Las contraseñas deben coincidir.';
  }
  return errores;
}

/** Extrae los datos del cliente y descarta los campos de contraseña del formulario. */
export function extraerDatosCliente(datos: DatosRegistro): DatosCliente {
  return {
    cedula: datos.cedula.trim(), nombre1: datos.nombre1.trim(), nombre2: datos.nombre2.trim(),
    apellido1: datos.apellido1.trim(), apellido2: datos.apellido2.trim(), fechaNacimiento: datos.fechaNacimiento,
    provincia: datos.provincia, canton: datos.canton, distrito: datos.distrito,
    telefonos: datos.telefonos.map(telefono => telefono.trim()), correo: datos.correo.trim().toLowerCase(),
  };
}
