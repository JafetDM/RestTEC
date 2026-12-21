import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { RestaurantesApi, RestaurantesApiPrueba } from '../../restaurantes/restaurantes-api';
import { VistaMesas } from './vista-mesas';

describe('VistaMesas', () => {
  let fixture: ComponentFixture<VistaMesas>;
  let api: RestaurantesApiPrueba;
  let dom: HTMLElement;

  async function iniciar(idRestaurante?: string): Promise<void> {
    api = new RestaurantesApiPrueba();
    TestBed.configureTestingModule({
      imports: [VistaMesas],
      providers: [
        provideRouter([]),
        { provide: RestaurantesApi, useValue: api },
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
    fixture = TestBed.createComponent(VistaMesas);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const fila = (num: number) => dom.querySelector<HTMLTableRowElement>(`tr[data-mesa="${num}"]`);
  const filas = () => [...dom.querySelectorAll<HTMLTableRowElement>('tbody tr')];
  const botonEn = (raiz: ParentNode, txt: string) =>
    [...raiz.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent!.trim() === txt,
    );

  async function escribir(sel: string, valor: string): Promise<void> {
    const el = dom.querySelector<HTMLInputElement>(sel)!;
    el.value = valor;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  it('pide seleccionar un restaurante cuando se abre /administracion/mesas sin parámetro', async () => {
    await iniciar();

    expect(dom.querySelector('.alert-info')?.textContent).toContain('Selecciona un restaurante');
    expect(dom.querySelector('table')).toBeNull();

    const select = dom.querySelector<HTMLSelectElement>('#selector-restaurante')!;
    select.value = '3'; // RestTEC Heredia Centro (4 mesas)
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(filas()).toHaveLength(4);
    expect(fila(1)?.textContent).toContain('Mesa #1');
  });

  it('preselecciona el restaurante cuando viene por parámetro y muestra mesas ocupadas con Eliminar deshabilitado', async () => {
    await iniciar('1'); // Cartago Centro: 9 mesas, #1 ocupada, #6 disponible

    const select = dom.querySelector<HTMLSelectElement>('#selector-restaurante')!;
    expect(select.value).toBe('1');
    expect(select.selectedOptions[0]?.textContent).toContain('RestTEC Cartago Centro');
    expect(filas()).toHaveLength(9);
    expect(botonEn(fila(1)!, 'Eliminar')?.disabled).toBe(true);
    expect(botonEn(fila(6)!, 'Eliminar')?.disabled).toBe(false);
  });

  it('crea, edita y elimina una mesa validando duplicados y capacidad del restaurante', async () => {
    await iniciar('3'); // Heredia Centro: capacidad 36, suma actual 16

    // Crear mesa #5 de 8 personas
    await escribir('#mesa-numero', '5');
    await escribir('#mesa-capacidad', '8');
    dom.querySelector<HTMLButtonElement>('form.crear-mesa__form button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(fila(5)).not.toBeNull();
    expect(dom.querySelector('.alert-success')?.textContent).toContain('Se agregó la mesa #5');

    // Intentar número duplicado
    await escribir('#mesa-numero', '5');
    await escribir('#mesa-capacidad', '4');
    dom.querySelector<HTMLButtonElement>('form.crear-mesa__form button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(dom.querySelector('.alert-danger')?.textContent).toContain('Ya existe la mesa #5');

    // Editar mesa #5 -> #12 con 6 personas
    botonEn(fila(5)!, 'Editar')!.click();
    await fixture.whenStable();
    await escribir('#editar-mesa-numero', '12');
    await escribir('#editar-mesa-capacidad', '6');
    botonEn(fila(5)!, 'Guardar')!.click();
    await fixture.whenStable();

    expect(fila(5)).toBeNull();
    expect(fila(12)?.textContent).toContain('6 personas');

    // Eliminar mesa #12 con confirmación
    botonEn(fila(12)!, 'Eliminar')!.click();
    await fixture.whenStable();
    botonEn(fila(12)!, 'Eliminar')!.click();
    await fixture.whenStable();

    expect(fila(12)).toBeNull();
    expect(dom.querySelector('.alert-success')?.textContent).toContain('Se eliminó la mesa #12.');
  });
});
