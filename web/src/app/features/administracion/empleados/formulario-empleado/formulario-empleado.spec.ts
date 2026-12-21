import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { EmpleadosApi, EmpleadosApiPrueba } from '../empleados-api';
import { EmpleadosAvisos } from '../empleados-avisos';
import { FormularioEmpleado } from './formulario-empleado';

describe('FormularioEmpleado', () => {
  let fixture: ComponentFixture<FormularioEmpleado>;
  let api: EmpleadosApiPrueba;
  let avisos: EmpleadosAvisos;
  let router: Router;
  let dom: HTMLElement;

  async function iniciar(idEmpleado?: string): Promise<void> {
    api = new EmpleadosApiPrueba();
    avisos = new EmpleadosAvisos();
    TestBed.configureTestingModule({
      imports: [FormularioEmpleado],
      providers: [
        provideRouter([]),
        { provide: EmpleadosApi, useValue: api },
        { provide: EmpleadosAvisos, useValue: avisos },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(idEmpleado ? { idEmpleado } : {}),
            },
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(FormularioEmpleado);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  async function seleccionar(sel: string, indice: number): Promise<void> {
    const el = dom.querySelector<HTMLSelectElement>(sel)!;
    el.selectedIndex = indice;
    el.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function escribir(sel: string, valor: string): Promise<void> {
    const el = dom.querySelector<HTMLInputElement>(sel)!;
    el.value = valor;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  it('valida campos obligatorios al enviar vacío sin llamar a la API', async () => {
    await iniciar();
    const crearSpy = vi.spyOn(api, 'crear');

    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(crearSpy).not.toHaveBeenCalled();
    expect(dom.querySelector('.alert-danger')?.textContent).toContain('Revisa los campos marcados');
  });

  it('crea un empleado nuevo con cascada de residencia, rol, contraseña y teléfonos', async () => {
    await iniciar();

    await escribir('#emp-nombre1', 'Valeria');
    await escribir('#emp-apellido1', 'Chaves');
    await escribir('#emp-apellido2', 'Brenes');
    await escribir('#emp-fecha-nac', '1994-05-15');
    await seleccionar('#emp-provincia', 3); // Cartago
    await seleccionar('#emp-canton', 1); // Cartago
    await seleccionar('#emp-distrito', 1); // Oriental
    await escribir('#emp-salario', '760000');
    await seleccionar('#emp-rol', 3); // CHEF
    await escribir('#emp-correo', 'vchaves@resttec.test');
    await escribir('#emp-contrasena', 'ClaveSegura123');
    await escribir('#emp-tel-0', '8877-6655');

    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/administracion/empleados');
    expect(avisos.consumir()).toContain('Valeria Chaves Brenes');

    const lista = await firstValueFrom(api.listar());
    expect(lista.some((e) => e.correo === 'vchaves@resttec.test')).toBe(true);
  });

  it('precarga datos en modo edición y permite guardar sin cambiar la contraseña', async () => {
    await iniciar('3'); // María Elena Fernández Vargas

    expect(dom.querySelector('h1')?.textContent?.trim()).toBe('Editar empleado');
    expect(dom.querySelector<HTMLInputElement>('#emp-nombre1')?.value).toBe('María');
    expect(dom.querySelector<HTMLInputElement>('#emp-contrasena')?.value).toBe('');

    await escribir('#emp-salario', '790000');
    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/administracion/empleados');
    const actualizado = await firstValueFrom(api.obtener(3));
    expect(actualizado.salario).toBe(790000);
  });

  it('muestra error de negocio si el correo ya existe', async () => {
    await iniciar();

    await escribir('#emp-nombre1', 'Pedro');
    await escribir('#emp-apellido1', 'Mora');
    await escribir('#emp-apellido2', 'Solís');
    await escribir('#emp-fecha-nac', '1990-01-10');
    await seleccionar('#emp-provincia', 3);
    await seleccionar('#emp-canton', 1);
    await seleccionar('#emp-distrito', 1);
    await escribir('#emp-salario', '700000');
    await seleccionar('#emp-rol', 3);
    await escribir('#emp-correo', 'chef@resttec.test'); // ya existe
    await escribir('#emp-contrasena', 'ClaveSegura123');
    await escribir('#emp-tel-0', '8811-9900');

    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(dom.querySelector('.alert-danger')?.textContent).toContain('Ya existe un empleado');
  });
});
