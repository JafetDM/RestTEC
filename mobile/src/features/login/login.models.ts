export interface CredencialesCliente {
  correo: string;
  contrasena: string;
}

export type ErroresLogin = Partial<Record<keyof CredencialesCliente, string>>;

/** Comprueba los campos antes de intentar el inicio de sesión. */
export function validarLogin(credenciales: CredencialesCliente): ErroresLogin {
  const errores: ErroresLogin = {};
  const correo = credenciales.correo.trim();
  if (!correo) errores.correo = 'Escribe tu correo electrónico.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) errores.correo = 'Escribe un correo electrónico válido.';
  if (!credenciales.contrasena.trim()) errores.contrasena = 'Escribe tu contraseña.';
  return errores;
}
