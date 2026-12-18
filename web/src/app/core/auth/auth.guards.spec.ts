import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Rol } from './auth.models';
import { AuthApi } from './auth-api';
import { autenticadoGuard, invitadoGuard, rolGuard } from './auth.guards';
import { AuthApiFalsa, respuestaLogin } from '../../testing/auth-falso';

describe('Guards de autenticación', () => {
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = (url: string) => ({ url }) as RouterStateSnapshot;

  function iniciar(rol: Rol | null): Router {
    sessionStorage.clear();
    if (rol) {
      sessionStorage.setItem('resttec.sesion', JSON.stringify(respuestaLogin(rol)));
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: new AuthApiFalsa() }],
    });
    return TestBed.inject(Router);
  }

  const ejecutar = (guard: typeof autenticadoGuard, url = '/x') =>
    TestBed.runInInjectionContext(() => guard(ruta, estado(url)));

  const url = (resultado: unknown) => (resultado as UrlTree).toString();

  describe('autenticadoGuard', () => {
    it('sin sesión redirige al login con returnUrl', () => {
      iniciar(null);
      expect(url(ejecutar(autenticadoGuard, '/cocina'))).toBe('/login?returnUrl=%2Fcocina');
    });

    it('con sesión deja pasar', () => {
      iniciar('CHEF');
      expect(ejecutar(autenticadoGuard)).toBe(true);
    });
  });

  describe('rolGuard', () => {
    it.each([
      ['DUENO', 'DUENO', true],
      ['ADMIN', 'ADMIN', true],
      ['CHEF', 'CHEF', true],
      ['DUENO', 'CHEF', false],
      ['CHEF', 'ADMIN', false],
      ['ADMIN', 'DUENO', false],
    ] as const)('rol %s en vista de %s -> permitido: %s', (rol, requerido, permitido) => {
      iniciar(rol);
      const resultado = ejecutar(rolGuard(requerido));
      if (permitido) {
        expect(resultado).toBe(true);
      } else {
        expect(url(resultado)).toBe('/no-autorizado');
      }
    });

    it('sin sesión no permite ninguna vista de rol', () => {
      iniciar(null);
      expect(url(ejecutar(rolGuard('DUENO', 'ADMIN', 'CHEF')))).toBe('/no-autorizado');
    });
  });

  describe('invitadoGuard', () => {
    it('sin sesión deja ver el login', () => {
      iniciar(null);
      expect(ejecutar(invitadoGuard)).toBe(true);
    });

    it.each([
      ['DUENO', '/administracion'],
      ['ADMIN', '/restaurante'],
      ['CHEF', '/cocina'],
    ] as const)('con sesión %s manda a %s', (rol, destino) => {
      iniciar(rol);
      expect(url(ejecutar(invitadoGuard))).toBe(destino);
    });
  });
});
