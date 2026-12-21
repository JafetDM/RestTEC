import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { RestaurantesApi, RestaurantesApiPrueba } from '../restaurantes-api';
import { RestaurantesAvisos } from '../restaurantes-avisos';
import { FormularioRestaurante } from './formulario-restaurante';

describe('FormularioRestaurante', () => {
  let fixture: ComponentFixture<FormularioRestaurante>;
  let api: RestaurantesApiPrueba;
  let avisos: RestaurantesAvisos;
  let router: Router;
  let dom: HTMLElement;

  async function iniciar(idRestaurante?: string): Promise<void> {
    api = new RestaurantesApiPrueba();
    avisos = new RestaurantesAvisos();
    TestBed.configureTestingModule({
      imports: [FormularioRestaurante],
      providers: [
        provideRouter([]),
        { provide: RestaurantesApi, useValue: api },
        { provide: RestaurantesAvisos, useValue: avisos },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(idRestaurante ? { idRestaurante } : {}),
            },
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(FormularioRestaurante);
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

  it('filtra cantones por provincia y distritos por cantón, permite múltiples teléfonos y crea el restaurante', async () => {
    await iniciar();

    await escribir('#rest-nombre', 'RestTEC Liberia');
    // Provincia 5 = Guanacaste (índice 5 porque 0 es el placeholder)
    await seleccionar('#rest-provincia', 5);
    const opcionesCanton = [...dom.querySelectorAll('#rest-canton option')].map((o) =>
      o.textContent!.trim(),
    );
    expect(opcionesCanton).toContain('Liberia');
    expect(opcionesCanton).not.toContain('Cartago');

    // Elegir Liberia (índice 1)
    await seleccionar('#rest-canton', 1);
    const opcionesDistrito = [...dom.querySelectorAll('#rest-distrito option')].map((o) =>
      o.textContent!.trim(),
    );
    expect(opcionesDistrito).toContain('Liberia');

    await seleccionar('#rest-distrito', 1);
    await escribir('#rest-capacidad', '45');
    await seleccionar('#rest-gerente', 1); // primer gerente disponible
    await escribir('#rest-tel-0', '2666-1000');

    // Agregar segundo teléfono
    const btnAgregar = [...dom.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent!.includes('Agregar teléfono'),
    )!;
    btnAgregar.click();
    await fixture.whenStable();
    await escribir('#rest-tel-1', '8811-2233');

    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/administracion');
    expect(avisos.consumir()).toContain('Se creó «RestTEC Liberia».');

    const lista = await firstValueFrom(api.listar());
    expect(lista.some((r) => r.nombre === 'RestTEC Liberia')).toBe(true);
  });

  it('precarga los datos en modo edición y guarda cambios', async () => {
    await iniciar('1');

    expect(dom.querySelector('h1')?.textContent?.trim()).toBe('Editar restaurante');
    expect(dom.querySelector<HTMLInputElement>('#rest-nombre')?.value).toBe(
      'RestTEC Cartago Centro',
    );
    expect(dom.querySelector<HTMLInputElement>('#rest-capacidad')?.value).toBe('60');

    await escribir('#rest-capacidad', '75');
    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/administracion');
    expect(avisos.consumir()).toContain('Se guardaron los cambios de «RestTEC Cartago Centro».');

    const actualizado = await firstValueFrom(api.obtener(1));
    expect(actualizado.capacidad).toBe(75);
  });

  it('muestra error de negocio si se intenta reducir la capacidad por debajo de la suma de mesas', async () => {
    await iniciar('1'); // Cartago Centro tiene 40 personas asignadas en mesas

    await escribir('#rest-capacidad', '20');
    dom.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(dom.querySelector('.alert-danger')?.textContent).toContain('suma de sus mesas');
  });
});
