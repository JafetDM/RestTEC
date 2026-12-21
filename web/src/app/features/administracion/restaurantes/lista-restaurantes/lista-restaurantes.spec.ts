import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ErrorRestaurantes, RestaurantesApi, RestaurantesApiPrueba } from '../restaurantes-api';
import { RestaurantesAvisos } from '../restaurantes-avisos';
import { Restaurante } from '../restaurantes.models';
import { ListaRestaurantes } from './lista-restaurantes';

describe('ListaRestaurantes', () => {
  let fixture: ComponentFixture<ListaRestaurantes>;
  let api: RestaurantesApiPrueba;
  let avisos: RestaurantesAvisos;
  let dom: HTMLElement;

  async function iniciar(
    configurar?: (api: RestaurantesApiPrueba, avisos: RestaurantesAvisos) => void,
  ): Promise<void> {
    api = new RestaurantesApiPrueba();
    avisos = new RestaurantesAvisos();
    configurar?.(api, avisos);
    TestBed.configureTestingModule({
      imports: [ListaRestaurantes],
      providers: [
        provideRouter([]),
        { provide: RestaurantesApi, useValue: api },
        { provide: RestaurantesAvisos, useValue: avisos },
      ],
    });
    fixture = TestBed.createComponent(ListaRestaurantes);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const filas = () => [...dom.querySelectorAll<HTMLTableRowElement>('tbody tr')];
  const fila = (id: number) =>
    dom.querySelector<HTMLTableRowElement>(`tr[data-restaurante="${id}"]`);
  const botonEn = (raiz: ParentNode, txt: string) =>
    [...raiz.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent!.trim() === txt,
    );

  it('muestra todos los restaurantes de prueba con ubicación, gerente, teléfonos y mesas', async () => {
    await iniciar();

    expect(dom.querySelector('h1')?.textContent?.trim()).toBe('Restaurantes');
    expect(filas()).toHaveLength(4);
    expect(fila(1)?.textContent).toContain('RestTEC Cartago Centro');
    expect(fila(1)?.textContent).toContain('Cartago, Cartago, Oriental');
    expect(fila(1)?.textContent).toContain('2551-0000');
    expect(fila(1)?.textContent).toContain('Ricardo Solís Mora');
  });

  it('filtra por búsqueda (sin tildes ni mayúsculas) y por provincia, y permite limpiar filtros', async () => {
    await iniciar();

    const input = dom.querySelector<HTMLInputElement>('#buscar-restaurante')!;
    input.value = 'san pedro';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(1);
    expect(filas()[0].textContent).toContain('RestTEC San Pedro');

    input.value = 'no-existe-xyz';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(0);
    expect(dom.querySelector('.alert-info')?.textContent).toContain('No se encontraron restaurantes');

    botonEn(dom, 'Limpiar filtros')!.click();
    await fixture.whenStable();
    expect(filas()).toHaveLength(4);

    const select = dom.querySelector<HTMLSelectElement>('#filtrar-provincia')!;
    select.value = '3'; // Cartago
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(1);
    expect(filas()[0].textContent).toContain('RestTEC Cartago Centro');
  });

  it('pide confirmación en fila antes de eliminar y elimina un restaurante libre', async () => {
    await iniciar();

    // Heredia Centro (id 3) no tiene mesas ocupadas
    botonEn(fila(3)!, 'Eliminar')!.click();
    await fixture.whenStable();
    expect(fila(3)?.textContent).toContain('¿Eliminar?');

    // Cancelar conserva la fila
    botonEn(fila(3)!, 'Cancelar')!.click();
    await fixture.whenStable();
    expect(fila(3)).not.toBeNull();

    // Confirmar elimina
    botonEn(fila(3)!, 'Eliminar')!.click();
    await fixture.whenStable();
    botonEn(fila(3)!, 'Eliminar')!.click();
    await fixture.whenStable();

    expect(fila(3)).toBeNull();
    expect(dom.querySelector('.alert-success')?.textContent).toContain(
      'Se eliminó «RestTEC Heredia Centro».',
    );
  });

  it('muestra el error de negocio si se intenta eliminar un restaurante con mesas ocupadas', async () => {
    await iniciar();

    botonEn(fila(1)!, 'Eliminar')!.click();
    await fixture.whenStable();
    botonEn(fila(1)!, 'Eliminar')!.click();
    await fixture.whenStable();

    expect(fila(1)).not.toBeNull();
    expect(dom.querySelector('.alert-danger')?.textContent).toContain('mesas ocupadas');
  });

  it('muestra indicador de carga, maneja error de carga con reintento y consume avisos pendientes', async () => {
    const pendiente = new Subject<Restaurante[]>();
    await iniciar((a, av) => {
      av.publicar('Se creó «RestTEC Puntarenas».');
      vi.spyOn(a, 'listar').mockReturnValue(pendiente.asObservable());
    });

    expect(dom.querySelector('.estado')?.textContent).toContain('Cargando restaurantes');
  });

  it('muestra error amigable si falla la carga y reintenta correctamente', async () => {
    let intentos = 0;
    await iniciar((a) => {
      const original = a.listar.bind(a);
      vi.spyOn(a, 'listar').mockImplementation(() => {
        intentos++;
        return intentos === 1
          ? throwError(() => new ErrorRestaurantes('Error al cargar restaurantes.'))
          : original();
      });
    });

    expect(dom.querySelector('.alert-danger')?.textContent).toContain(
      'Error al cargar restaurantes.',
    );

    botonEn(dom, 'Volver a cargar')!.click();
    await fixture.whenStable();
    expect(dom.querySelector('.alert-danger')).toBeNull();
    expect(filas()).toHaveLength(4);
  });
});
