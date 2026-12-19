import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { PlatosApiPrueba } from '../../platos/platos-api';
import { ErrorMenu, MenuApi, MenuApiPrueba } from '../menu-api';
import { OpcionMenu } from '../menu.models';
import { VistaMenu } from './vista-menu';

describe('VistaMenu', () => {
  let fixture: ComponentFixture<VistaMenu>;
  let api: MenuApiPrueba;
  let dom: HTMLElement;

  async function iniciar(configurar?: (api: MenuApiPrueba) => void): Promise<void> {
    api = new MenuApiPrueba(new PlatosApiPrueba());
    configurar?.(api);
    TestBed.configureTestingModule({
      imports: [VistaMenu],
      providers: [provideRouter([]), { provide: MenuApi, useValue: api }],
    });
    fixture = TestBed.createComponent(VistaMenu);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const fila = (id: number) => dom.querySelector<HTMLTableRowElement>(`tr[data-plato="${id}"]`);
  const celdas = (id: number) =>
    [...fila(id)!.querySelectorAll('td')].map((td) => td.textContent!.trim());
  const soloDigitos = (t: string) => t.replace(/[^\d-]/g, '');
  const texto = (sel: string) => dom.querySelector(sel)?.textContent?.trim() ?? null;
  const boton = (raiz: ParentNode, txt: string) =>
    [...raiz.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent!.trim() === txt,
    );

  async function clic(b: HTMLElement | undefined | null): Promise<void> {
    b!.click();
    await fixture.whenStable();
  }

  async function escribir(sel: string, valor: string): Promise<void> {
    const el = dom.querySelector<HTMLInputElement>(sel)!;
    el.value = valor;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function elegirPlato(indice: number): Promise<void> {
    const select = dom.querySelector<HTMLSelectElement>('#agregar-plato')!;
    select.selectedIndex = indice;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('muestra el menú con costo, precio y ganancia; predeterminados primero', async () => {
    await iniciar();
    expect(dom.querySelectorAll('tbody tr')).toHaveLength(8);
    expect(texto('.encabezado__resumen')).toBe('8 platos en el menú');
    const [plato, , costo, precio, ganancia] = celdas(1);
    expect(plato).toContain('Arroz con Pollo');
    expect(plato).toContain('Predeterminado');
    expect([soloDigitos(costo), soloDigitos(precio), soloDigitos(ganancia)]).toEqual([
      '1800',
      '4200',
      '2400',
    ]);
    const nombres = [...dom.querySelectorAll('.plato__nombre')].map((n) => n.textContent!.trim());
    expect(nombres.slice(6)).toEqual(['Café chorreado', 'Chifrijo']);
  });

  it('todos los platos del menú se pueden quitar, también los predeterminados (D-31)', async () => {
    await iniciar();
    expect(boton(fila(3)!, 'Quitar')).toBeDefined();
    expect(boton(fila(8)!, 'Quitar')).toBeDefined();
    expect(dom.textContent).not.toContain('No se puede quitar');
  });

  it('quitar un predeterminado lo deja disponible para volver a agregarlo', async () => {
    await iniciar();
    await clic(boton(fila(3)!, 'Quitar'));
    await clic(boton(fila(3)!, 'Quitar'));
    expect(fila(3)).toBeNull();
    expect(texto('[role=status].alert')).toBe('Se quitó «Gallo pinto» del menú.');
    const opciones = [...dom.querySelectorAll('#agregar-plato option')].map((o) =>
      o.textContent!.trim(),
    );
    expect(opciones).toContain('Gallo pinto');
  });

  it('el selector para agregar solo ofrece platos que no están en el menú', async () => {
    await iniciar();
    const opciones = [...dom.querySelectorAll('#agregar-plato option')].map((o) =>
      o.textContent!.trim(),
    );
    expect(opciones).toEqual(['Elige un plato', 'Ensalada de palmito', 'Tres leches']);
  });

  it('agregar sin datos muestra los errores y no llama a la API', async () => {
    await iniciar();
    const agregar = vi.spyOn(api, 'agregar');
    await clic(boton(dom, 'Agregar al menú'));
    expect(texto('#agregar-plato-error')).toBe('Elige el plato que vas a agregar.');
    expect(texto('#agregar-costo-error')).toContain('de 0 a');
    expect(texto('#agregar-precio-error')).toContain('de ₡1 a');
    expect(agregar).not.toHaveBeenCalled();
  });

  it('agrega un plato: aparece en la tabla, sale del selector y el formulario se limpia', async () => {
    await iniciar();
    await elegirPlato(1); // Ensalada de palmito
    await escribir('#agregar-costo', '900');
    await escribir('#agregar-precio', '2500');
    await clic(boton(dom, 'Agregar al menú'));
    expect(fila(7)).not.toBeNull();
    expect(texto('[role=status].alert')).toBe('Se agregó «Ensalada de palmito» al menú.');
    expect(texto('.encabezado__resumen')).toBe('9 platos en el menú');
    const opciones = [...dom.querySelectorAll('#agregar-plato option')].map((o) =>
      o.textContent!.trim(),
    );
    expect(opciones).not.toContain('Ensalada de palmito');
    expect(dom.querySelector<HTMLInputElement>('#agregar-costo')!.value).toBe('');
    expect(dom.querySelector('#agregar-plato-error')).toBeNull();
  });

  it('cuando ya no quedan platos por agregar lo indica y ofrece crear uno', async () => {
    await iniciar((a) => vi.spyOn(a, 'platosDisponibles').mockReturnValue(of([])));
    expect(texto('.agregar__vacio')).toContain(
      'Todos los platos del catálogo ya están en el menú.',
    );
    expect(dom.querySelector('.agregar__vacio a')!.getAttribute('href')).toBe(
      '/restaurante/platos/nuevo',
    );
  });

  it('edita el costo y el precio en la misma fila', async () => {
    await iniciar();
    await clic(boton(fila(3)!, 'Editar'));
    expect(dom.querySelector<HTMLInputElement>('#editar-costo')!.value).toBe('1200');
    await escribir('#editar-costo', '1300');
    await escribir('#editar-precio', '3500');
    await clic(boton(fila(3)!, 'Guardar'));
    const [, , costo, precio, ganancia] = celdas(3);
    expect([soloDigitos(costo), soloDigitos(precio), soloDigitos(ganancia)]).toEqual([
      '1300',
      '3500',
      '2200',
    ]);
    expect(texto('[role=status].alert')).toBe(
      'Se actualizó el costo y el precio de «Gallo pinto».',
    );
  });

  it('la edición valida los montos y Cancelar no guarda', async () => {
    await iniciar();
    const actualizar = vi.spyOn(api, 'actualizar');
    await clic(boton(fila(8)!, 'Editar'));
    await escribir('#editar-precio', '0');
    await clic(boton(fila(8)!, 'Guardar'));
    expect(texto('.edicion__error')).toContain('Usa montos enteros');
    expect(actualizar).not.toHaveBeenCalled();
    await clic(boton(fila(8)!, 'Cancelar'));
    expect(soloDigitos(celdas(8)[3])).toBe('4500');
  });

  it('marca en rojo una ganancia negativa', async () => {
    await iniciar();
    await clic(boton(fila(10)!, 'Editar'));
    await escribir('#editar-costo', '1500');
    await clic(boton(fila(10)!, 'Guardar'));
    const celdaGanancia = fila(10)!.querySelectorAll('td')[4];
    expect(celdaGanancia.classList).toContain('monto--negativo');
    expect(soloDigitos(celdaGanancia.textContent!)).toBe('-300');
  });

  it('quitar pide confirmación y devuelve el plato a los disponibles', async () => {
    await iniciar();
    await clic(boton(fila(8)!, 'Quitar'));
    expect(fila(8)!.textContent).toContain('¿Quitar?');
    await clic(boton(fila(8)!, 'Cancelar'));
    expect(fila(8)).not.toBeNull();
    await clic(boton(fila(8)!, 'Quitar'));
    await clic(boton(fila(8)!, 'Quitar'));
    expect(fila(8)).toBeNull();
    expect(texto('[role=status].alert')).toBe('Se quitó «Chifrijo» del menú.');
    const opciones = [...dom.querySelectorAll('#agregar-plato option')].map((o) =>
      o.textContent!.trim(),
    );
    expect(opciones).toContain('Chifrijo');
  });

  it('muestra el error de negocio de la API sin perder datos', async () => {
    await iniciar((a) =>
      vi
        .spyOn(a, 'quitar')
        .mockReturnValue(
          throwError(() => new ErrorMenu('Ese plato ya no existe. Actualiza la página.')),
        ),
    );
    await clic(boton(fila(8)!, 'Quitar'));
    await clic(boton(fila(8)!, 'Quitar'));
    expect(texto('[role=alert]')).toBe('Ese plato ya no existe. Actualiza la página.');
    expect(fila(8)).not.toBeNull();
  });

  it('un error inesperado muestra un mensaje genérico', async () => {
    await iniciar((a) =>
      vi.spyOn(a, 'actualizar').mockReturnValue(throwError(() => new TypeError('x'))),
    );
    await clic(boton(fila(8)!, 'Editar'));
    await clic(boton(fila(8)!, 'Guardar'));
    expect(texto('[role=alert]')).toBe('No se pudo actualizar el menú. Intenta de nuevo.');
  });

  it('mientras guarda bloquea los botones de la fila', async () => {
    const pendiente = new Subject<OpcionMenu>();
    await iniciar((a) => vi.spyOn(a, 'actualizar').mockReturnValue(pendiente));
    await clic(boton(fila(8)!, 'Editar'));
    await clic(boton(fila(8)!, 'Guardar'));
    expect(boton(fila(8)!, 'Guardar')!.disabled).toBe(true);
    expect(boton(fila(8)!, 'Cancelar')!.disabled).toBe(true);
    expect(boton(dom, 'Agregar al menú')!.disabled).toBe(true);
    pendiente.complete();
  });

  it('si falla la carga muestra el error y permite reintentar', async () => {
    let intentos = 0;
    await iniciar((a) =>
      vi
        .spyOn(a, 'menu')
        .mockImplementation(() => (++intentos === 1 ? throwError(() => new Error('red')) : of([]))),
    );
    expect(texto('[role=alert]')).toContain('No se pudo cargar el menú');
    await clic(boton(dom, 'Volver a cargar'));
    expect(texto('.encabezado__resumen')).toBe('0 platos en el menú');
  });

  it('la navegación del restaurante incluye Menú', async () => {
    await iniciar();
    const enlaces = [...dom.querySelectorAll('app-nav-restaurante a')].map((a) =>
      a.textContent!.trim(),
    );
    expect(enlaces).toEqual(['Pedidos activos', 'Platos', 'Menú', 'Reportes']);
  });
});
