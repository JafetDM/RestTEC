import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthApiFalsa, respuestaLogin } from '../../testing/auth-falso';
import { AuthApi } from './auth-api';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  function iniciar(conSesion: boolean): void {
    sessionStorage.clear();
    if (conSesion) {
      sessionStorage.setItem('resttec.sesion', JSON.stringify(respuestaLogin('CHEF')));
    }
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthApi, useValue: new AuthApiFalsa() },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }

  afterEach(() => backend.verify());

  it('agrega el token a las peticiones de la API', () => {
    iniciar(true);
    http.get('/api/pedidos').subscribe();
    expect(backend.expectOne('/api/pedidos').request.headers.get('Authorization')).toBe('Bearer token-CHEF');
  });

  it('no envía token al login ni a otros dominios', () => {
    iniciar(true);
    http.post('/api/auth/login', {}).subscribe();
    http.get('https://otro-sitio.com/datos').subscribe();
    expect(backend.expectOne('/api/auth/login').request.headers.has('Authorization')).toBe(false);
    expect(backend.expectOne('https://otro-sitio.com/datos').request.headers.has('Authorization')).toBe(false);
  });

  it('sin sesión no agrega encabezado', () => {
    iniciar(false);
    http.get('/api/pedidos').subscribe();
    expect(backend.expectOne('/api/pedidos').request.headers.has('Authorization')).toBe(false);
  });

  it('un 401 de la API cierra la sesión', () => {
    iniciar(true);
    const auth = TestBed.inject(AuthService);
    http.get('/api/pedidos').subscribe({ error: () => undefined });
    backend.expectOne('/api/pedidos').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.estaAutenticado()).toBe(false);
  });

  it('un 401 del login no cierra la sesión (lo maneja la pantalla de login)', () => {
    iniciar(true);
    const auth = TestBed.inject(AuthService);
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    backend.expectOne('/api/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.estaAutenticado()).toBe(true);
  });
});
