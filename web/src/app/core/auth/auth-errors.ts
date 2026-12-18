import { HttpErrorResponse } from '@angular/common/http';

/**
 * Traduce un error del inicio de sesión a un mensaje para el usuario.
 * Nunca expone detalles técnicos: cada excepción visible en la defensa resta puntos.
 */
export function mensajeErrorLogin(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'No se pudo iniciar sesión. Intenta de nuevo.';
  }
  switch (error.status) {
    case 0: // sin red o el servidor web no responde
    case 502: // IIS / proxy no logra comunicarse con la API
    case 503:
    case 504:
      return 'No hay conexión con el servidor. Revisa tu red e intenta de nuevo.';
    case 400:
    case 401:
      return 'El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.';
    case 403:
      return 'Tu cuenta no tiene acceso a la web. Los clientes usan la app móvil de RestTEC.';
    case 429:
      return 'Hiciste demasiados intentos. Espera un minuto e intenta de nuevo.';
    default:
      return error.status >= 500
        ? 'El servidor tuvo un problema. Intenta de nuevo en unos minutos.'
        : 'No se pudo iniciar sesión. Intenta de nuevo.';
  }
}
