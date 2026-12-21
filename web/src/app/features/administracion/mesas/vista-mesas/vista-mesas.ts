import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { formatearUbicacion } from '../../../../core/ubicaciones/ubicaciones.datos';
import { NavAdministracion } from '../../nav-administracion/nav-administracion';
import { ErrorRestaurantes, RestaurantesApi } from '../../restaurantes/restaurantes-api';
import { Mesa, Restaurante } from '../../restaurantes/restaurantes.models';
import {
  CAPACIDAD_MESA_MAX,
  CAPACIDAD_MESA_MIN,
  NUMERO_MESA_MAX,
  NUMERO_MESA_MIN,
  capacidadEnMesas,
  mesasOcupadas,
  ordenarMesas,
} from '../../restaurantes/restaurantes.utils';

function enteroEnRango(min: number, max: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = control.value;
    if (valor === null || valor === undefined || valor === '') {
      return { requerido: true };
    }
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero < min || numero > max) {
      return { rango: true };
    }
    return null;
  };
}

/**
 * Gestión de mesas en el contexto de un restaurante seleccionado (US04 AB#69).
 * Accesible en /administracion/mesas (eligiendo el restaurante) o directo desde la lista
 * en /administracion/restaurantes/:idRestaurante/mesas.
 */
@Component({
  selector: 'app-vista-mesas',
  imports: [ReactiveFormsModule, NavAdministracion],
  templateUrl: './vista-mesas.html',
  styleUrl: './vista-mesas.scss',
})
export class VistaMesas implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(RestaurantesApi);
  private readonly route = inject(ActivatedRoute);

  protected readonly textoUbicacion = formatearUbicacion;
  protected readonly numMin = NUMERO_MESA_MIN;
  protected readonly numMax = NUMERO_MESA_MAX;
  protected readonly capMin = CAPACIDAD_MESA_MIN;
  protected readonly capMax = CAPACIDAD_MESA_MAX;

  protected readonly restaurantes = signal<Restaurante[]>([]);
  protected readonly idRestauranteSeleccionado = signal<number | null>(null);
  protected readonly mesas = signal<Mesa[]>([]);

  protected readonly cargando = signal(true);
  protected readonly cargandoMesas = signal(false);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly editando = signal<number | null>(null);
  protected readonly confirmando = signal<number | null>(null);
  protected readonly procesando = signal<number | null>(null);
  protected readonly aviso = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  protected readonly restauranteSeleccionado = computed(() => {
    const id = this.idRestauranteSeleccionado();
    return id === null ? null : (this.restaurantes().find((r) => r.idRestaurante === id) ?? null);
  });

  protected readonly capacidadUsada = computed(() => capacidadEnMesas(this.mesas()));
  protected readonly capacidadDisponible = computed(() => {
    const rest = this.restauranteSeleccionado();
    return rest ? Math.max(0, rest.capacidad - this.capacidadUsada()) : 0;
  });
  protected readonly cantidadOcupadas = computed(() => mesasOcupadas(this.mesas()));

  protected readonly formCrear = this.fb.group({
    numero: this.fb.control<number | null>(null, [enteroEnRango(NUMERO_MESA_MIN, NUMERO_MESA_MAX)]),
    capacidad: this.fb.control<number | null>(null, [
      enteroEnRango(CAPACIDAD_MESA_MIN, CAPACIDAD_MESA_MAX),
    ]),
  });

  protected readonly formEditar = this.fb.group({
    numero: this.fb.control<number | null>(null, [enteroEnRango(NUMERO_MESA_MIN, NUMERO_MESA_MAX)]),
    capacidad: this.fb.control<number | null>(null, [
      enteroEnRango(CAPACIDAD_MESA_MIN, CAPACIDAD_MESA_MAX),
    ]),
  });

  protected readonly enviadoCrear = signal(false);
  protected readonly enviadoEditar = signal(false);

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('idRestaurante');
    if (param !== null) {
      const id = Number(param);
      if (Number.isInteger(id) && id > 0) {
        this.idRestauranteSeleccionado.set(id);
      }
    }
    this.cargarRestaurantes();
  }

  protected cargarRestaurantes(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);

    this.api.listar().subscribe({
      next: (lista) => {
        this.restaurantes.set(lista);
        this.cargando.set(false);

        const idInicial = this.idRestauranteSeleccionado();
        if (idInicial !== null) {
          if (lista.some((r) => r.idRestaurante === idInicial)) {
            this.cargarMesas(idInicial);
          } else {
            this.idRestauranteSeleccionado.set(null);
            this.aviso.set({
              tipo: 'error',
              texto: 'El restaurante indicado no existe. Selecciona uno de la lista.',
            });
          }
        }
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorRestaurantes
            ? err.message
            : 'No se pudo cargar el listado de restaurantes. Intenta de nuevo.',
        );
        this.cargando.set(false);
      },
    });
  }

  protected alSeleccionarRestaurante(valor: string): void {
    this.aviso.set(null);
    this.editando.set(null);
    this.confirmando.set(null);
    this.enviadoCrear.set(false);
    this.formCrear.reset();

    const id = Number(valor);
    if (!valor || !Number.isInteger(id)) {
      this.idRestauranteSeleccionado.set(null);
      this.mesas.set([]);
      return;
    }

    this.idRestauranteSeleccionado.set(id);
    this.cargarMesas(id);
  }

  protected errorCrear(campo: 'numero' | 'capacidad'): boolean {
    const ctrl = this.formCrear.controls[campo];
    return ctrl.invalid && (ctrl.touched || this.enviadoCrear());
  }

  protected errorEdicion(campo: 'numero' | 'capacidad'): boolean {
    const ctrl = this.formEditar.controls[campo];
    return ctrl.invalid && (ctrl.touched || this.enviadoEditar());
  }

  protected crearMesa(): void {
    const idRest = this.idRestauranteSeleccionado();
    if (idRest === null || this.procesando() !== null) {
      return;
    }

    this.enviadoCrear.set(true);
    this.aviso.set(null);
    this.formCrear.markAllAsTouched();
    if (this.formCrear.invalid) {
      return;
    }

    const v = this.formCrear.getRawValue();
    this.procesando.set(0);

    this.api
      .crearMesa(idRest, {
        numero: Number(v.numero),
        capacidad: Number(v.capacidad),
      })
      .subscribe({
        next: (creada) => {
          this.mesas.update((lista) => ordenarMesas([...lista, creada]));
          this.enviadoCrear.set(false);
          this.formCrear.reset();
          this.procesando.set(null);
          this.aviso.set({
            tipo: 'exito',
            texto: `Se agregó la mesa #${creada.numero} (${creada.capacidad} personas).`,
          });
        },
        error: (err) => {
          this.procesando.set(null);
          this.aviso.set({
            tipo: 'error',
            texto:
              err instanceof ErrorRestaurantes
                ? err.message
                : 'No se pudo crear la mesa. Intenta de nuevo.',
          });
        },
      });
  }

  protected empezarEdicion(mesa: Mesa): void {
    this.aviso.set(null);
    this.confirmando.set(null);
    this.enviadoEditar.set(false);
    this.editando.set(mesa.numero);
    this.formEditar.setValue({
      numero: mesa.numero,
      capacidad: mesa.capacidad,
    });
  }

  protected cancelarEdicion(): void {
    this.editando.set(null);
    this.enviadoEditar.set(false);
  }

  protected guardarEdicion(mesaOriginal: Mesa): void {
    const idRest = this.idRestauranteSeleccionado();
    if (idRest === null || this.procesando() !== null) {
      return;
    }

    this.enviadoEditar.set(true);
    this.aviso.set(null);
    this.formEditar.markAllAsTouched();
    if (this.formEditar.invalid) {
      return;
    }

    const v = this.formEditar.getRawValue();
    this.procesando.set(mesaOriginal.numero);

    this.api
      .actualizarMesa(idRest, mesaOriginal.numero, {
        numero: Number(v.numero),
        capacidad: Number(v.capacidad),
      })
      .subscribe({
        next: (actualizada) => {
          this.mesas.update((lista) =>
            ordenarMesas(
              lista.map((m) => (m.numero === mesaOriginal.numero ? actualizada : m)),
            ),
          );
          this.editando.set(null);
          this.enviadoEditar.set(false);
          this.procesando.set(null);
          this.aviso.set({
            tipo: 'exito',
            texto: `Se actualizó la mesa #${actualizada.numero}.`,
          });
        },
        error: (err) => {
          this.procesando.set(null);
          this.aviso.set({
            tipo: 'error',
            texto:
              err instanceof ErrorRestaurantes
                ? err.message
                : 'No se pudo actualizar la mesa. Intenta de nuevo.',
          });
        },
      });
  }

  protected pedirConfirmacion(mesa: Mesa): void {
    if (mesa.ocupado) {
      return;
    }
    this.aviso.set(null);
    this.editando.set(null);
    this.confirmando.set(mesa.numero);
  }

  protected cancelarEliminacion(): void {
    this.confirmando.set(null);
  }

  protected eliminarMesa(mesa: Mesa): void {
    const idRest = this.idRestauranteSeleccionado();
    if (idRest === null || this.procesando() !== null) {
      return;
    }

    this.procesando.set(mesa.numero);
    this.aviso.set(null);

    this.api.eliminarMesa(idRest, mesa.numero).subscribe({
      next: () => {
        this.mesas.update((lista) => lista.filter((m) => m.numero !== mesa.numero));
        this.confirmando.set(null);
        this.procesando.set(null);
        this.aviso.set({
          tipo: 'exito',
          texto: `Se eliminó la mesa #${mesa.numero}.`,
        });
      },
      error: (err) => {
        this.confirmando.set(null);
        this.procesando.set(null);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorRestaurantes
              ? err.message
              : 'No se pudo eliminar la mesa. Intenta de nuevo.',
        });
      },
    });
  }

  private cargarMesas(idRestaurante: number): void {
    this.cargandoMesas.set(true);
    this.api.mesas(idRestaurante).subscribe({
      next: (lista) => {
        this.mesas.set(ordenarMesas(lista));
        this.cargandoMesas.set(false);
      },
      error: (err) => {
        this.cargandoMesas.set(false);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorRestaurantes
              ? err.message
              : 'No se pudieron cargar las mesas del restaurante.',
        });
      },
    });
  }
}
