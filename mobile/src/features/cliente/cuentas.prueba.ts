import * as Crypto from 'expo-crypto';
import type { CredencialesCliente } from '../login/login.models';
import { extraerDatosCliente, type DatosCliente, type DatosRegistro, type ErroresRegistro } from '../registro/registro.models';

/** Cuenta ficticia de la maqueta. Existe únicamente en memoria durante el Sprint 1. */
export interface CuentaPrueba {
  datos: DatosCliente;
  sal: string;
  huella: string;
}

export const cuentaInicial: CuentaPrueba = {
  datos: {
    cedula: '123456789', nombre1: 'Ana', nombre2: 'María', apellido1: 'Mora', apellido2: 'Solís',
    fechaNacimiento: '18/05/2000', provincia: 'Cartago', canton: 'La Unión', distrito: 'Tres Ríos',
    telefonos: ['88888888'], correo: 'cliente@resttec.test',
  },
  sal: 'resttec-cliente-prueba-01',
  huella: 'e0b02c52f46c6d65ab29fd69fa4f817ab8f62ff5e617486e563f159881a2345a',
};

/** Huella temporal para la maqueta. La autenticación real se hará en el API con PBKDF2. */
async function calcularHuella(contrasena: string, sal: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${sal}:${contrasena}`);
}

/** Comprueba que la cédula y el correo estén disponibles para el cliente. */
export function validarUnicidad(cuentas: readonly CuentaPrueba[], datos: DatosCliente, cedulaActual?: string): ErroresRegistro {
  const errores: ErroresRegistro = {};
  const otras = cuentas.filter(cuenta => cuenta.datos.cedula !== cedulaActual);
  if (otras.some(cuenta => cuenta.datos.cedula === datos.cedula.trim())) errores.cedula = 'Esta cédula ya está registrada.';
  if (otras.some(cuenta => cuenta.datos.correo === datos.correo.trim().toLowerCase())) errores.correo = 'Este correo ya está registrado.';
  return errores;
}

/** Crea una cuenta de prueba sin retener las contraseñas ingresadas. */
export async function crearCuenta(datos: DatosRegistro): Promise<CuentaPrueba> {
  const sal = Crypto.randomUUID();
  return { datos: extraerDatosCliente(datos), sal, huella: await calcularHuella(datos.contrasena, sal) };
}

/** Actualiza los datos y cambia la huella solo cuando se ingresó una nueva contraseña. */
export async function actualizarCuenta(cuenta: CuentaPrueba, datos: DatosRegistro): Promise<CuentaPrueba> {
  const nuevosDatos = { ...extraerDatosCliente(datos), cedula: cuenta.datos.cedula };
  if (!datos.contrasena) return { ...cuenta, datos: nuevosDatos };
  const sal = Crypto.randomUUID();
  return { datos: nuevosDatos, sal, huella: await calcularHuella(datos.contrasena, sal) };
}

/** Identifica una cuenta de prueba por correo y contraseña. */
export async function autenticarClientePrueba(cuentas: readonly CuentaPrueba[], credenciales: CredencialesCliente): Promise<CuentaPrueba | undefined> {
  const correo = credenciales.correo.trim().toLowerCase();
  const cuenta = cuentas.find(item => item.datos.correo === correo);
  if (!cuenta) return undefined;
  const huella = await calcularHuella(credenciales.contrasena, cuenta.sal);
  return huella === cuenta.huella ? cuenta : undefined;
}
