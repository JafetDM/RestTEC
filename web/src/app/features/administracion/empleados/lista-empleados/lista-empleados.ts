import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Rol } from '../../../../core/auth/auth.models';
import { formatearUbicacion } from '../../../../core/ubicaciones/ubicaciones.datos';
import { NavAdministracion } from '../../nav-administracion/nav-administracion';
import { RestaurantesApi } from '../../restaurantes/restaurantes-api';
import { normalizarTexto } from '../../restaurantes/restaurantes.utils';
import { EmpleadosApi, ErrorEmpleados } from '../empleados-api';
import { EmpleadosAvisos } from '../empleados-avisos';
import { Empleado } from '../empleados.models';
import {
  NOMBRE_ROL,
  ROLES_EMPLEADO,
  formatoColones,
  formatoFechaNacimiento,
  nombreCompletoEmpleado,
} from '../empleados.utils';

/**
 * Listado de empleados registrados (Vista Administración, rol DUENO, US05 AB#72).
 * Muestra nombre completo, rol, correo, teléfonos, residencia, salario y restaurante asignado.
 */
@Component({
  selector: 'app-lista-empleados',
  imports: [RouterLink, NavAdministracion],
  templateUrl: './lista-empleados.html',
  styleUrl: './lista-empleados.scss',
})
export class ListaEmpleados implements OnInit {
  private readonly empleadosApi = inject(EmpleadosApi);
  private readonly restaurantesApi = inject(RestaurantesApi);
  private readonly avisos = inject(EmpleadosAvisos);

  protected readonly roles = ROLES_EMPLEADO;
  protected readonly nombreRol = NOMBRE_ROL;
  protected readonly nombreCompleto = nombreCompletoEmpleado;
  protected readonly textoUbicacion = formatearUbicacion;
  protected readonly colones = formatoColones;
  protected readonly fechaNac = formatoFechaNacimiento;

  protected readonly empleados = signal<Empleado[]>([]);
  protected readonly nombresRestaurantes = signal<ReadonlyMap<number, string>>(new Map());
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly busqueda = signal('');
  protected readonly rolFiltro = signal<Rol | ''>('');

  protected readonly confirmando = signal<number | null>(null);
  protected readonly eliminando = signal<number | null>(null);
  protected readonly aviso = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  protected readonly hayFiltros = computed(
    () => this.busqueda().trim().length > 0 || this.rolFiltro() !== '',
  );

  protected readonly filtrados = computed(() => {
    const termino = normalizarTexto(this.busqueda());
    const rol = this.rolFiltro();

    return this.empleados().filter((e) => {
      if (rol !== '' && e.rol !== rol) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const rest = this.etiquetaRestaurante(e);
      const campos = [
        nombreCompletoEmpleado(e),
        e.correo,
        formatearUbicacion(e.residencia),
        NOMBRE_ROL[e.rol],
        rest,
        ...e.telefonos,
      ];
      return campos.some((c) => normalizarTexto(c).includes(termino));
    });
  });

  ngOnInit(): void {
    const pendiente = this.avisos.consumir();
    if (pendiente) {
      this.aviso.set({ tipo: 'exito', texto: pendiente });
    }
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);

    forkJoin({
      empleados: this.empleadosApi.listar(),
      restaurantes: this.restaurantesApi.listar(),
    }).subscribe({
      next: ({ empleados, restaurantes }) => {
        this.empleados.set(empleados);
        this.nombresRestaurantes.set(
          new Map(restaurantes.map((r) => [r.idRestaurante, r.nombre])),
        );
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorEmpleados
            ? err.message
            : 'No se pudo cargar el listado de empleados. Intenta de nuevo.',
        );
        this.cargando.set(false);
      },
    });
  }

  protected etiquetaRestaurante(empleado: Empleado): string {
    if (empleado.rol === 'DUENO') {
      return 'Todos los locales';
    }
    if (empleado.idRestaurante === null) {
      return 'Sin asignar';
    }
    return this.nombresRestaurantes().get(empleado.idRestaurante) ?? `Restaurante #${empleado.idRestaurante}`;
  }

  protected alCambiarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  protected alCambiarRol(valor: string): void {
    this.rolFiltro.set(valor === 'DUENO' || valor === 'ADMIN' || valor === 'CHEF' ? valor : '');
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.rolFiltro.set('');
  }

  protected pedirConfirmacion(empleado: Empleado): void {
    this.aviso.set(null);
    this.confirmando.set(empleado.idEmpleado);
  }

  protected cancelarEliminacion(): void {
    this.confirmando.set(null);
  }

  protected confirmarEliminacion(empleado: Empleado): void {
    if (this.eliminando() !== null) {
      return;
    }

    this.eliminando.set(empleado.idEmpleado);
    this.aviso.set(null);

    this.empleadosApi.eliminar(empleado.idEmpleado).subscribe({
      next: () => {
        this.empleados.update((lista) =>
          lista.filter((e) => e.idEmpleado !== empleado.idEmpleado),
        );
        this.confirmando.set(null);
        this.eliminando.set(null);
        this.aviso.set({
          tipo: 'exito',
          texto: `Se eliminó a «${nombreCompletoEmpleado(empleado)}».`,
        });
      },
      error: (err) => {
        this.confirmando.set(null);
        this.eliminando.set(null);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorEmpleados
              ? err.message
              : 'No se pudo eliminar el empleado. Intenta de nuevo.',
        });
      },
    });
  }
}
