import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { formatearUbicacion } from '../../../../core/ubicaciones/ubicaciones.datos';
import { NavAdministracion } from '../../nav-administracion/nav-administracion';
import { RestaurantesApi } from '../../restaurantes/restaurantes-api';
import { Restaurante } from '../../restaurantes/restaurantes.models';
import { normalizarTexto } from '../../restaurantes/restaurantes.utils';
import { EmpleadosApi, ErrorEmpleados } from '../empleados-api';
import { Empleado } from '../empleados.models';
import { NOMBRE_ROL, nombreCompletoEmpleado, ordenarEmpleados } from '../empleados.utils';

/**
 * Vista de asignación y desasignación de empleados a un restaurante (relación TRABAJA_EN N:1,
 * Vista Administración, rol DUENO, US05 AB#74).
 */
@Component({
  selector: 'app-vista-asignacion',
  imports: [NavAdministracion],
  templateUrl: './vista-asignacion.html',
  styleUrl: './vista-asignacion.scss',
})
export class VistaAsignacion implements OnInit {
  private readonly empleadosApi = inject(EmpleadosApi);
  private readonly restaurantesApi = inject(RestaurantesApi);

  protected readonly nombreRol = NOMBRE_ROL;
  protected readonly nombreCompleto = nombreCompletoEmpleado;
  protected readonly textoUbicacion = formatearUbicacion;

  protected readonly restaurantes = signal<Restaurante[]>([]);
  protected readonly empleados = signal<Empleado[]>([]);
  protected readonly idRestauranteSeleccionado = signal<number | null>(null);

  protected readonly busqueda = signal('');
  protected readonly soloSinAsignar = signal(false);

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly procesando = signal<number | null>(null);
  protected readonly aviso = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  protected readonly nombresRestaurantes = computed(
    () => new Map(this.restaurantes().map((r) => [r.idRestaurante, r.nombre])),
  );

  protected readonly restauranteSeleccionado = computed(() => {
    const id = this.idRestauranteSeleccionado();
    return id === null ? null : (this.restaurantes().find((r) => r.idRestaurante === id) ?? null);
  });

  /** Empleados asignables (ADMIN y CHEF; DUENO administra todos los locales). */
  private readonly empleadosAsignables = computed(() =>
    ordenarEmpleados(this.empleados().filter((e) => e.rol !== 'DUENO')),
  );

  protected readonly asignadosAlRestaurante = computed(() => {
    const id = this.idRestauranteSeleccionado();
    if (id === null) {
      return [];
    }
    return this.empleadosAsignables().filter((e) => e.idRestaurante === id);
  });

  protected readonly disponiblesParaAsignar = computed(() => {
    const id = this.idRestauranteSeleccionado();
    if (id === null) {
      return [];
    }
    const termino = normalizarTexto(this.busqueda());
    const soloLibres = this.soloSinAsignar();

    return this.empleadosAsignables().filter((e) => {
      if (e.idRestaurante === id) {
        return false;
      }
      if (soloLibres && e.idRestaurante !== null) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const origen = this.nombreRestauranteActual(e);
      return [nombreCompletoEmpleado(e), e.correo, NOMBRE_ROL[e.rol], origen].some((c) =>
        normalizarTexto(c).includes(termino),
      );
    });
  });

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);

    forkJoin({
      restaurantes: this.restaurantesApi.listar(),
      empleados: this.empleadosApi.listar(),
    }).subscribe({
      next: ({ restaurantes, empleados }) => {
        this.restaurantes.set(restaurantes);
        this.empleados.set(empleados);
        if (this.idRestauranteSeleccionado() === null && restaurantes.length > 0) {
          this.idRestauranteSeleccionado.set(restaurantes[0].idRestaurante);
        }
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorEmpleados
            ? err.message
            : 'No se pudieron cargar restaurantes y empleados. Intenta de nuevo.',
        );
        this.cargando.set(false);
      },
    });
  }

  protected alSeleccionarRestaurante(valor: string): void {
    this.aviso.set(null);
    const id = Number(valor);
    this.idRestauranteSeleccionado.set(valor && Number.isInteger(id) ? id : null);
  }

  protected alCambiarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  protected alCambiarSoloSinAsignar(checked: boolean): void {
    this.soloSinAsignar.set(checked);
  }

  protected nombreRestauranteActual(empleado: Empleado): string {
    if (empleado.idRestaurante === null) {
      return 'Sin asignar';
    }
    return (
      this.nombresRestaurantes().get(empleado.idRestaurante) ??
      `Restaurante #${empleado.idRestaurante}`
    );
  }

  protected asignar(empleado: Empleado): void {
    const rest = this.restauranteSeleccionado();
    if (!rest || this.procesando() !== null) {
      return;
    }

    this.procesando.set(empleado.idEmpleado);
    this.aviso.set(null);

    this.empleadosApi.asignarARestaurante(empleado.idEmpleado, rest.idRestaurante).subscribe({
      next: (actualizado) => {
        this.empleados.update((lista) =>
          lista.map((e) => (e.idEmpleado === actualizado.idEmpleado ? actualizado : e)),
        );
        this.procesando.set(null);
        this.aviso.set({
          tipo: 'exito',
          texto: `Se asignó a «${nombreCompletoEmpleado(actualizado)}» a ${rest.nombre}.`,
        });
      },
      error: (err) => {
        this.procesando.set(null);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorEmpleados
              ? err.message
              : 'No se pudo asignar el empleado. Intenta de nuevo.',
        });
      },
    });
  }

  protected desasignar(empleado: Empleado): void {
    const rest = this.restauranteSeleccionado();
    if (!rest || this.procesando() !== null) {
      return;
    }

    this.procesando.set(empleado.idEmpleado);
    this.aviso.set(null);

    this.empleadosApi.desasignarDeRestaurante(empleado.idEmpleado).subscribe({
      next: (actualizado) => {
        this.empleados.update((lista) =>
          lista.map((e) => (e.idEmpleado === actualizado.idEmpleado ? actualizado : e)),
        );
        this.procesando.set(null);
        this.aviso.set({
          tipo: 'exito',
          texto: `Se desasignó a «${nombreCompletoEmpleado(actualizado)}» de ${rest.nombre}.`,
        });
      },
      error: (err) => {
        this.procesando.set(null);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorEmpleados
              ? err.message
              : 'No se pudo desasignar el empleado. Intenta de nuevo.',
        });
      },
    });
  }
}
