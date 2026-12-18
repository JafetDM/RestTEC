import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { AuthApiFalsa, respuestaLogin } from '../../testing/auth-falso';
import { AuthApi } from './auth-api';
import { LoginResponse } from './auth.models';
import { AuthService } from './auth.service';

const CLAVE = 'resttec.sesion';

describe('AuthService', () => {
  let api: AuthApiFalsa;

  function crear(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: api }],
    });
    return TestBed.inject(AuthService);
  }

  beforeEach(() => {
    sessionStorage.clear();
    api = new AuthApiFalsa();
  });

  it('sin sesión guardada no está autenticado', () => {
    const auth = crear();
    expect(auth.estaAutenticado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(auth.token()).toBeNull();
    expect(auth.rutaInicio()).toBe('/login');
  });

  it('login normaliza el correo, guarda la sesión y nunca guarda la contraseña', async () => {
    const auth = crear();
    await firstValueFrom(auth.login({ correo: '  Chef@RestTEC.test ', contrasena: 'Secreta-1' }));

    expect(api.peticiones[0]).toEqual({ correo: 'chef@resttec.test', contrasena: 'Secreta-1' });
    expect(auth.estaAutenticado()).toBe(true);
    expect(auth.token()).toBe('token-DUENO');
    expect(sessionStorage.getItem(CLAVE)).not.toContain('Secreta-1');
  });

  it.each([
    ['DUENO', '/administracion'],
    ['ADMIN', '/restaurante'],
    ['CHEF', '/cocina'],
  ] as const)('rol %s tiene como inicio %s', async (rol, ruta) => {
    api.respuesta = () => of(respuestaLogin(rol));
    const auth = crear();
    await firstValueFrom(auth.login({ correo: 'a@b.cr', contrasena: 'x' }));
    expect(auth.rutaInicio()).toBe(ruta);
  });

  it('rechaza un rol desconocido sin guardar sesión', async () => {
    const respuesta = { ...respuestaLogin('CHEF'), usuario: { ...respuestaLogin('CHEF').usuario, rol: 'CLIENTE' } };
    api.respuesta = () => of(respuesta as unknown as LoginResponse);
    const auth = crear();

    await expect(firstValueFrom(auth.login({ correo: 'a@b.cr', contrasena: 'x' }))).rejects.toThrow();
    expect(auth.estaAutenticado()).toBe(false);
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });

  it('recupera una sesión vigente guardada (recargar la página)', () => {
    sessionStorage.setItem(CLAVE, JSON.stringify(respuestaLogin('ADMIN')));
    const auth = crear();
    expect(auth.estaAutenticado()).toBe(true);
    expect(auth.usuario()?.rol).toBe('ADMIN');
  });

  it('descarta una sesión vencida', () => {
    sessionStorage.setItem(CLAVE, JSON.stringify(respuestaLogin('ADMIN', new Date(Date.now() - 1000))));
    const auth = crear();
    expect(auth.estaAutenticado()).toBe(false);
    expect(auth.usuario()).toBeNull();
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });

  it.each([['no-es-json'], ['{"token":"x"}'], ['{"token":"x","expira":"x","usuario":{"rol":"DUENO"}}']])(
    'descarta una sesión corrupta sin lanzar excepción: %s',
    (valor) => {
      sessionStorage.setItem(CLAVE, valor);
      const auth = crear();
      expect(auth.estaAutenticado()).toBe(false);
      expect(sessionStorage.getItem(CLAVE)).toBeNull();
    },
  );

  it('cerrarSesion borra la sesión y navega al login', async () => {
    const auth = crear();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await firstValueFrom(auth.login({ correo: 'a@b.cr', contrasena: 'x' }));

    auth.cerrarSesion('/cocina');

    expect(auth.estaAutenticado()).toBe(false);
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/cocina' } });
  });
});
