import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { vi } from 'vitest';
import { RestaurantesApi, RestaurantesApiPrueba } from '../../restaurantes/restaurantes-api';
import { EmpleadosApi, EmpleadosApiPrueba, ErrorEmpleados } from '../empleados-api';
import { EmpleadosAvisos } from '../empleados-avisos';
import { ListaEmpleados } from './lista-empleados';

describe('ListaEmpleados', () => {
  let fixture: ComponentFixture<ListaEmpleados>;
  let api: EmpleadosApiPrueba;
  let restApi: RestaurantesApiPrueba;
  let avisos: EmpleadosAvisos;
  let dom: HTMLElement;

  async function iniciar(
    configurar?: (api: EmpleadosApiPrueba, avisos: EmpleadosAvisos) => void,
  ): Promise<void> {
    api = new EmpleadosApiPrueba();
    restApi = new RestaurantesApiPrueba();
    avisos = new EmpleadosAvisos();
    configurar?.(api, avisos);
    TestBed.configureTestingModule({
      imports: [ListaEmpleados],
      providers: [
        provideRouter([]),
        { provide: EmpleadosApi, useValue: api },
        { provide: RestaurantesApi, useValue: restApi },
        { provide: EmpleadosAvisos, useValue: avisos },
      ],
    });
    fixture = TestBed.createComponent(ListaEmpleados);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const filas = () => [...dom.querySelectorAll<HTMLTableRowElement>('tbody tr')];
  const fila = (id: number) => dom.querySelector<HTMLTableRowElement>(`tr[data-empleado="${id}"]`);
  const botonEn = (raiz: ParentNode, txt: string) =>
    [...raiz.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent!.trim() === txt,
    );

  it('muestra todos los empleados con su rol, contacto, residencia, salario y restaurante asignado', async () => {
    await iniciar();

    expect(dom.querySelector('h1')?.textContent?.trim()).toBe('Empleados');
    expect(filas()).toHaveLength(10);
    expect(fila(3)?.textContent).toContain('María Elena Fernández Vargas');
    expect(fila(3)?.textContent).toContain('RestTEC Cartago Centro');
    expect(fila(16)?.textContent).toContain('Sin asignar');
    expect(fila(1)?.textContent).toContain('Todos los locales');
  });

  it('filtra por búsqueda y por rol y permite limpiar filtros', async () => {
    await iniciar();

    const input = dom.querySelector<HTMLInputElement>('#buscar-empleado')!;
    input.value = 'maria elena';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(1);
    expect(filas()[0].textContent).toContain('chef@resttec.test');

    input.value = 'sin-resultados-xyz';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(0);
    botonEn(dom, 'Limpiar filtros')!.click();
    await fixture.whenStable();
    expect(filas()).toHaveLength(10);

    const select = dom.querySelector<HTMLSelectElement>('#filtrar-rol')!;
    select.value = 'CHEF';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(4);
  });

  it('elimina con confirmación en fila y bloquea eliminar al único Dueño', async () => {
    await iniciar();

    // Eliminar a Diego Rojas (16)
    botonEn(fila(16)!, 'Eliminar')!.click();
    await fixture.whenStable();
    botonEn(fila(16)!, 'Eliminar')!.click();
    await fixture.whenStable();

    expect(fila(16)).toBeNull();
    expect(dom.querySelector('.alert-success')?.textContent).toContain(
      'Diego Andrés Rojas Umaña',
    );

    // Intentar eliminar al único Dueño (1)
    botonEn(fila(1)!, 'Eliminar')!.click();
    await fixture.whenStable();
    botonEn(fila(1)!, 'Eliminar')!.click();
    await fixture.whenStable();

    expect(fila(1)).not.toBeNull();
    expect(dom.querySelector('.alert-danger')?.textContent).toContain('único Dueño');
  });

  it('muestra error amigable si falla la carga y reintenta correctamente', async () => {
    let intentos = 0;
    await iniciar((a) => {
      const original = a.listar.bind(a);
      vi.spyOn(a, 'listar').mockImplementation(() => {
        intentos++;
        return intentos === 1
          ? throwError(() => new ErrorEmpleados('Fallo cargando empleados.'))
          : original();
      });
    });

    expect(dom.querySelector('.alert-danger')?.textContent).toContain('Fallo cargando empleados.');
    botonEn(dom, 'Volver a cargar')!.click();
    await fixture.whenStable();
    expect(filas()).toHaveLength(10);
  });
});
