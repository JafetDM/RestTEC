import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RestaurantesApi, RestaurantesApiPrueba } from '../../restaurantes/restaurantes-api';
import { EmpleadosApi, EmpleadosApiPrueba } from '../empleados-api';
import { VistaAsignacion } from './vista-asignacion';

describe('VistaAsignacion', () => {
  let fixture: ComponentFixture<VistaAsignacion>;
  let empleadosApi: EmpleadosApiPrueba;
  let restaurantesApi: RestaurantesApiPrueba;
  let dom: HTMLElement;

  async function iniciar(): Promise<void> {
    empleadosApi = new EmpleadosApiPrueba();
    restaurantesApi = new RestaurantesApiPrueba();
    TestBed.configureTestingModule({
      imports: [VistaAsignacion],
      providers: [
        provideRouter([]),
        { provide: EmpleadosApi, useValue: empleadosApi },
        { provide: RestaurantesApi, useValue: restaurantesApi },
      ],
    });
    fixture = TestBed.createComponent(VistaAsignacion);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const filaAsignado = (id: number) =>
    dom.querySelector<HTMLTableRowElement>(`tr[data-asignado="${id}"]`);
  const filaDisponible = (id: number) =>
    dom.querySelector<HTMLTableRowElement>(`tr[data-disponible="${id}"]`);

  it('selecciona el primer restaurante por defecto y excluye al Dueño de las listas de asignación', async () => {
    await iniciar();

    const select = dom.querySelector<HTMLSelectElement>('#asignacion-restaurante')!;
    expect(select.value).toBeTruthy();
    // El Dueño (id 1) nunca aparece en asignados ni disponibles
    expect(filaAsignado(1)).toBeNull();
    expect(filaDisponible(1)).toBeNull();
  });

  it('permite asignar un empleado sin asignar y desasignarlo del restaurante seleccionado', async () => {
    await iniciar();

    // Seleccionar RestTEC Cartago Centro (id 1)
    const select = dom.querySelector<HTMLSelectElement>('#asignacion-restaurante')!;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    // María Fernández (3) está asignada a Cartago Centro; Diego Rojas (16) está sin asignar
    expect(filaAsignado(3)).not.toBeNull();
    expect(filaDisponible(16)).not.toBeNull();

    // Asignar a Diego Rojas (16)
    filaDisponible(16)!.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(filaAsignado(16)).not.toBeNull();
    expect(filaDisponible(16)).toBeNull();
    expect(dom.querySelector('.alert-success')?.textContent).toContain('Diego Andrés Rojas Umaña');

    // Desasignar a Diego Rojas (16)
    filaAsignado(16)!.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(filaAsignado(16)).toBeNull();
    expect(filaDisponible(16)).not.toBeNull();
    expect(dom.querySelector('.alert-success')?.textContent).toContain('Se desasignó');
  });

  it('filtra disponibles con "Solo sin asignar" y por búsqueda', async () => {
    await iniciar();

    const select = dom.querySelector<HTMLSelectElement>('#asignacion-restaurante')!;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    const check = dom.querySelector<HTMLInputElement>('#solo-sin-asignar')!;
    check.checked = true;
    check.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    // Solo quedan Mauricio (13) y Diego (16) sin asignar
    const visibles = [...dom.querySelectorAll('tr[data-disponible]')];
    expect(visibles).toHaveLength(2);

    const buscar = dom.querySelector<HTMLInputElement>('#buscar-disponible')!;
    buscar.value = 'mauricio';
    buscar.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(dom.querySelectorAll('tr[data-disponible]')).toHaveLength(1);
    expect(filaDisponible(13)).not.toBeNull();
  });
});
