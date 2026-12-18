import { HttpErrorResponse } from '@angular/common/http';
import { mensajeErrorLogin } from './auth-errors';

describe('mensajeErrorLogin', () => {
  const http = (status: number) => new HttpErrorResponse({ status });

  it.each([
    [0, 'No hay conexión con el servidor'],
    [400, 'El correo o la contraseña no coinciden'],
    [401, 'El correo o la contraseña no coinciden'],
    [403, 'Tu cuenta no tiene acceso a la web'],
    [429, 'Hiciste demasiados intentos'],
    [500, 'El servidor tuvo un problema'],
    [502, 'No hay conexión con el servidor'],
    [503, 'No hay conexión con el servidor'],
    [504, 'No hay conexión con el servidor'],
    [404, 'No se pudo iniciar sesión'],
  ])('HTTP %i -> "%s…"', (status, esperado) => {
    expect(mensajeErrorLogin(http(status))).toContain(esperado);
  });

  it('un error que no es HTTP da un mensaje genérico sin detalles técnicos', () => {
    expect(mensajeErrorLogin(new Error('TypeError: x is undefined'))).toBe('No se pudo iniciar sesión. Intenta de nuevo.');
  });
});
