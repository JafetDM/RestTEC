import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AuthApi } from '../../../core/auth/auth-api';
import { LoginResponse, Rol } from '../../../core/auth/auth.models';
import { AuthApiFalsa, respuestaLogin } from '../../../testing/auth-falso';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let api: AuthApiFalsa;
  let navegar: ReturnType<typeof vi.spyOn>;
  let dom: HTMLElement;

  async function iniciar(queryParams: Record<string, string> = {}): Promise<void> {
    sessionStorage.clear();
    api = new AuthApiFalsa();
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthApi, useValue: api },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } } },
      ],
    });
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function escribir(selector: string, valor: string): Promise<void> {
    const input = dom.querySelector<HTMLInputElement>(selector)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function enviar(): Promise<void> {
    dom.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await fixture.whenStable();
  }

  const texto = (selector: string) => dom.querySelector(selector)?.textContent?.trim() ?? null;

  it('campos vacíos: muestra ambos errores y no llama a la API', async () => {
    await iniciar();
    await enviar();

    expect(texto('#correo-error')).toBe('Escribe tu correo electrónico.');
    expect(texto('#contrasena-error')).toBe('Escribe tu contraseña.');
    expect(dom.querySelector('#correo')!.getAttribute('aria-invalid')).toBe('true');
    expect(api.peticiones).toHaveLength(0);
  });

  it('correo con formato inválido muestra el error de formato', async () => {
    await iniciar();
    await escribir('#correo', 'abc');
    expect(texto('#correo-error')).toContain('Escribe un correo válido');
  });

  it('mientras inicia sesión muestra el estado de carga y bloquea el formulario', async () => {
    await iniciar();
    const pendiente = new Subject<LoginResponse>();
    api.respuesta = () => pendiente;
    await escribir('#correo', 'chef@resttec.test');
    await escribir('#contrasena', 'RestTEC-2026');
    await enviar();

    const boton = dom.querySelector<HTMLButtonElement>('button[type=submit]')!;
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Iniciando sesión…');
    expect(dom.querySelector<HTMLInputElement>('#correo')!.disabled).toBe(true);

    await enviar(); // doble clic: no envía de nuevo
    expect(api.peticiones).toHaveLength(1);

    pendiente.error(new HttpErrorResponse({ status: 500 }));
    await fixture.whenStable();
    expect(boton.disabled).toBe(false);
    expect(dom.querySelector<HTMLInputElement>('#correo')!.disabled).toBe(false);
  });

  it('credenciales inválidas: muestra la alerta, limpia la contraseña y no duplica errores', async () => {
    await iniciar();
    api.respuesta = () => throwError(() => new HttpErrorResponse({ status: 401 }));
    await escribir('#correo', 'chef@resttec.test');
    await escribir('#contrasena', 'mala');
    await enviar();

    expect(texto('[role=alert]')).toContain('El correo o la contraseña no coinciden');
    expect(dom.querySelector<HTMLInputElement>('#contrasena')!.value).toBe('');
    expect(dom.querySelector('#contrasena-error')).toBeNull();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('sin conexión con la API muestra el mensaje de conexión', async () => {
    await iniciar();
    api.respuesta = () => throwError(() => new HttpErrorResponse({ status: 0 }));
    await escribir('#correo', 'chef@resttec.test');
    await escribir('#contrasena', 'RestTEC-2026');
    await enviar();
    expect(texto('[role=alert]')).toContain('No hay conexión con el servidor');
  });

  it.each([
    ['DUENO', '/administracion'],
    ['ADMIN', '/restaurante'],
    ['CHEF', '/cocina'],
  ] as const)('login válido de %s lleva a %s', async (rol: Rol, destino: string) => {
    await iniciar();
    api.respuesta = () => of(respuestaLogin(rol));
    await escribir('#correo', `${rol.toLowerCase()}@resttec.test`);
    await escribir('#contrasena', 'RestTEC-2026');
    await enviar();
    expect(navegar).toHaveBeenCalledWith(destino);
  });

  it('después del login vuelve a la ruta pedida (returnUrl)', async () => {
    await iniciar({ returnUrl: '/cocina' });
    api.respuesta = () => of(respuestaLogin('CHEF'));
    await escribir('#correo', 'chef@resttec.test');
    await escribir('#contrasena', 'RestTEC-2026');
    await enviar();
    expect(navegar).toHaveBeenCalledWith('/cocina');
  });

  it.each([['//sitio-externo.com'], ['https://sitio-externo.com'], ['/login']])(
    'ignora un returnUrl no permitido (%s) y va al inicio del rol',
    async (returnUrl) => {
      await iniciar({ returnUrl });
      api.respuesta = () => of(respuestaLogin('ADMIN'));
      await escribir('#correo', 'admin@resttec.test');
      await escribir('#contrasena', 'RestTEC-2026');
      await enviar();
      expect(navegar).toHaveBeenCalledWith('/restaurante');
    },
  );

  it('el botón Mostrar alterna la visibilidad de la contraseña', async () => {
    await iniciar();
    const input = dom.querySelector<HTMLInputElement>('#contrasena')!;
    const boton = dom.querySelector<HTMLButtonElement>('button[aria-controls=contrasena]')!;
    expect(input.type).toBe('password');
    boton.click();
    await fixture.whenStable();
    expect(input.type).toBe('text');
    expect(boton.textContent?.trim()).toBe('Ocultar');
  });
});
