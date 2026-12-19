import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ErrorPlatos, PlatosApi, PlatosApiPrueba } from '../platos-api';
import { AvisosPlatos } from '../platos-avisos';
import { ListaPlatos } from './lista-platos';

describe('ListaPlatos', () => {
  let fixture: ComponentFixture<ListaPlatos>;
  let api: PlatosApiPrueba;
  let dom: HTMLElement;

  async function iniciar(configurar?: (api: PlatosApiPrueba) => void, aviso?: string): Promise<void> {
    api = new PlatosApiPrueba();
    configurar?.(api);
    TestBed.configureTestingModule({
      imports: [ListaPlatos],
      providers: [provideRouter([]), { provide: PlatosApi, useValue: api }],
    });
    if (aviso) {
      TestBed.inject(AvisosPlatos).publicar(aviso);
    }
    fixture = TestBed.createComponent(ListaPlatos);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const filas = () => [...dom.querySelectorAll<HTMLTableRowElement>('tbody tr')];
  const fila = (id: number) => dom.querySelector<HTMLTableRowElement>(`tr[data-plato="${id}"]`)!;
  const nombres = () => filas().map((f) => f.querySelector('.plato__nombre')!.textContent!.trim());
  const boton = (raiz: ParentNode, texto: string) =>
    [...raiz.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === texto);

  async function escribirBusqueda(texto: string): Promise<void> {
    const input = dom.querySelector<HTMLInputElement>('#buscar-plato')!;
    input.value = texto;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function clic(b: HTMLButtonElement | undefined): Promise<void> {
    b!.click();
    await fixture.whenStable();
  }

  it('muestra todos los platos, con los 6 predeterminados primero', async () => {
    await iniciar();
    expect(filas()).toHaveLength(10);
    expect(nombres().slice(0, 6)).toEqual([
      'Arroz con Pollo', 'Casado', 'Gallo pinto', 'Olla de carne', 'Sopa de albóndigas', 'Sopa de Mondongo',
    ]);
    expect(dom.querySelector('.encabezado__resumen')!.textContent).toContain('10 platos, 6 predeterminados');
  });

  it('los platos predeterminados no tienen la opción de eliminar', async () => {
    await iniciar();
    const predeterminadas = filas().filter((f) => f.querySelector('.etiqueta-predeterminado'));
    expect(predeterminadas).toHaveLength(6);
    for (const f of predeterminadas) {
      expect(boton(f, 'Eliminar')).toBeUndefined();
      expect(f.textContent).toContain('No se puede eliminar');
    }
  });

  it('los demás platos sí tienen el botón Eliminar', async () => {
    await iniciar();
    const propias = filas().filter((f) => !f.querySelector('.etiqueta-predeterminado'));
    expect(propias).toHaveLength(4);
    propias.forEach((f) => expect(boton(f, 'Eliminar')).toBeDefined());
  });

  it('muestra categorías, calorías, tiempo y cantidad de ingredientes', async () => {
    await iniciar();
    const gallo = fila(3);
    expect(gallo.textContent).toContain('Desayunos');
    expect(gallo.textContent).toContain('690 kcal');
    expect(gallo.textContent).toContain('15 min');
    const celdaIngredientes = gallo.querySelectorAll('td')[4];
    expect(celdaIngredientes.textContent!.trim()).toBe('11');
    expect(celdaIngredientes.getAttribute('title')).toContain('Salsa Lizano');
  });

  it('eliminar pide confirmación; Cancelar no borra nada', async () => {
    await iniciar();
    await clic(boton(fila(7), 'Eliminar'));
    expect(fila(7).textContent).toContain('¿Eliminar?');
    await clic(boton(fila(7), 'Cancelar'));
    expect(filas()).toHaveLength(10);
    expect(fila(7).textContent).not.toContain('¿Eliminar?');
  });

  it('confirmar elimina el plato y muestra el aviso', async () => {
    await iniciar();
    await clic(boton(fila(7), 'Eliminar'));
    await clic(boton(fila(7), 'Eliminar'));
    expect(fila(7)).toBeNull();
    expect(filas()).toHaveLength(9);
    expect(dom.querySelector('[role=status].alert')!.textContent).toContain('Se eliminó «Ensalada de palmito»');
    expect(dom.querySelector('.encabezado__resumen')!.textContent).toContain('9 platos');
  });

  it('si la API rechaza la eliminación, muestra su mensaje y conserva el plato', async () => {
    await iniciar((a) =>
      vi.spyOn(a, 'eliminar').mockReturnValue(throwError(() => new ErrorPlatos('Ese plato ya no existe.'))),
    );
    await clic(boton(fila(8), 'Eliminar'));
    await clic(boton(fila(8), 'Eliminar'));
    expect(dom.querySelector('[role=alert]')!.textContent).toContain('Ese plato ya no existe.');
    expect(fila(8)).not.toBeNull();
  });

  it('un error inesperado al eliminar muestra un mensaje genérico, sin detalles técnicos', async () => {
    await iniciar((a) =>
      vi.spyOn(a, 'eliminar').mockReturnValue(throwError(() => new TypeError('x is undefined'))),
    );
    await clic(boton(fila(8), 'Eliminar'));
    await clic(boton(fila(8), 'Eliminar'));
    const alerta = dom.querySelector('[role=alert]')!.textContent!;
    expect(alerta).toContain('No se pudo eliminar «Chifrijo»');
    expect(alerta).not.toContain('undefined');
  });

  it('mientras elimina, bloquea los botones para evitar doble clic', async () => {
    const pendiente = new Subject<void>();
    await iniciar((a) => vi.spyOn(a, 'eliminar').mockReturnValue(pendiente));
    await clic(boton(fila(9), 'Eliminar'));
    await clic(boton(fila(9), 'Eliminar'));
    expect(boton(fila(9), 'Eliminar')!.disabled).toBe(true);
    expect(boton(fila(9), 'Cancelar')!.disabled).toBe(true);
    expect(api.eliminar).toHaveBeenCalledTimes(1);
    pendiente.complete();
  });

  it('busca por nombre, sin importar tildes ni mayúsculas', async () => {
    await iniciar();
    await escribirBusqueda('ALBONDIGAS');
    expect(nombres()).toEqual(['Sopa de albóndigas']);
  });

  it('filtra por categoría', async () => {
    await iniciar();
    const select = dom.querySelector<HTMLSelectElement>('#filtro-categoria')!;
    expect(select.options).toHaveLength(12); // "Todas" + 11 categorías
    select.value = String(1); // Desayunos
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(nombres()).toEqual(['Gallo pinto']);
  });

  it('sin resultados muestra un mensaje y permite quitar los filtros', async () => {
    await iniciar();
    await escribirBusqueda('pizza');
    expect(filas()).toHaveLength(0);
    expect(dom.querySelector('.vacio')!.textContent).toContain('Ningún plato coincide');
    await clic(boton(dom, 'Quitar filtros'));
    expect(filas()).toHaveLength(10);
    expect(dom.querySelector<HTMLInputElement>('#buscar-plato')!.value).toBe('');
  });

  it('si falla la carga muestra el error y permite reintentar', async () => {
    let intentos = 0;
    await iniciar((a) =>
      vi.spyOn(a, 'platos').mockImplementation(() =>
        ++intentos === 1 ? throwError(() => new Error('red')) : of([]),
      ),
    );
    expect(dom.querySelector('[role=alert]')!.textContent).toContain('No se pudieron cargar los platos');
    await clic(boton(dom, 'Volver a cargar'));
    expect(dom.querySelector('.vacio')!.textContent).toContain('Todavía no hay platos');
  });

  it('muestra la navegación del restaurante con "Platos" como sección actual', async () => {
    await iniciar();
    const enlaces = [...dom.querySelectorAll('app-nav-restaurante a')].map((a) => a.textContent!.trim());
    expect(enlaces).toEqual(['Pedidos activos', 'Platos', 'Menú', 'Reportes']);
  });

  it('tiene el botón Nuevo plato y un enlace Editar en cada fila (también en los predeterminados)', async () => {
    await iniciar();
    expect(dom.querySelector('a[href="/restaurante/platos/nuevo"]')!.textContent!.trim()).toBe('Nuevo plato');
    expect(fila(3).querySelector('a[href="/restaurante/platos/3/editar"]')!.textContent!.trim()).toBe('Editar');
    expect(fila(8).querySelector('a[href="/restaurante/platos/8/editar"]')).not.toBeNull();
  });

  it('mientras se confirma la eliminación oculta Editar en esa fila', async () => {
    await iniciar();
    await clic(boton(fila(8), 'Eliminar'));
    expect(fila(8).querySelector('a[href$="/editar"]')).toBeNull();
  });

  it('muestra una sola vez el aviso que dejó el formulario', async () => {
    await iniciar(undefined, 'Se creó «Arroz con camarones».');
    expect(dom.querySelector('[role=status].alert')!.textContent).toContain('Se creó «Arroz con camarones».');
    expect(TestBed.inject(AvisosPlatos).tomar()).toBeNull();
  });
});
