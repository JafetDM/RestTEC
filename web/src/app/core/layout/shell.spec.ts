import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthApi } from '../auth/auth-api';
import { AuthApiFalsa, respuestaLogin } from '../../testing/auth-falso';
import { Shell } from './shell';

describe('Shell', () => {
  beforeEach(() => {
    sessionStorage.clear();
    sessionStorage.setItem('resttec.sesion', JSON.stringify(respuestaLogin('CHEF')));
    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [provideRouter([]), { provide: AuthApi, useValue: new AuthApiFalsa() }],
    });
  });

  it('muestra el nombre y el rol del usuario', async () => {
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    const dom = fixture.nativeElement as HTMLElement;
    expect(dom.querySelector('.barra__nombre')?.textContent).toBe('Empleado CHEF');
    expect(dom.querySelector('.barra__rol')?.textContent).toBe('Chef');
  });

  it('Cerrar sesión borra la sesión y vuelve al login', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.barra__salir')!.click();

    expect(sessionStorage.getItem('resttec.sesion')).toBeNull();
    expect(navegar).toHaveBeenCalledWith(['/login'], undefined);
  });
});
