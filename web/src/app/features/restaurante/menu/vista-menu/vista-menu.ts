import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { NavRestaurante } from '../../nav-restaurante/nav-restaurante';
import { Plato } from '../../platos/platos.models';
import { ErrorMenu, MONTO_MAXIMO, MenuApi } from '../menu-api';
import { MontosMenu, OpcionMenu } from '../menu.models';
import { formatoColones, ganancia, ordenarMenu } from '../menu.utils';

interface Aviso {
  tipo: 'exito' | 'error';
  texto: string;
}

/** Número entero (los montos en colones no llevan decimales). */
function entero(control: AbstractControl<number | null>): ValidationErrors | null {
  return control.value === null || Number.isInteger(control.value) ? null : { entero: true };
}

/** Validaciones de un monto en colones: obligatorio, entero y entre `minimo` y MONTO_MAXIMO. */
function monto(minimo: number) {
  return [Validators.required, Validators.min(minimo), Validators.max(MONTO_MAXIMO), entero];
}

/**
 * Menú del restaurante (US06, tarea AB#79): platos que ofrece el restaurante con su costo y precio
 * (relación OFRECE). Permite agregar platos del catálogo, cambiar costo y precio, y quitar platos.
 * Los platos predeterminados se pueden quitar del menú (y volver a agregar), pero no eliminar del
 * catálogo de platos (D-31).
 */
@Component({
  selector: 'app-vista-menu',
  imports: [ReactiveFormsModule, RouterLink, NavRestaurante],
  templateUrl: './vista-menu.html',
  styleUrl: './vista-menu.scss',
})
export class VistaMenu {
  private readonly api = inject(MenuApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  protected readonly opciones = signal<OpcionMenu[]>([]);
  protected readonly disponibles = signal<Plato[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly aviso = signal<Aviso | null>(null);

  /** Plato que tiene una operación en curso (agregar usa 0). */
  protected readonly procesando = signal<number | null>(null);
  protected readonly editando = signal<number | null>(null);
  protected readonly confirmando = signal<number | null>(null);
  protected readonly intentoAgregar = signal(false);
  protected readonly intentoEditar = signal(false);

  protected readonly formAgregar = this.fb.group({
    idPlato: this.fb.control<number | null>(null, Validators.required),
    costo: this.fb.control<number | null>(null, monto(0)),
    precio: this.fb.control<number | null>(null, monto(1)),
  });

  protected readonly formEditar = this.fb.group({
    costo: this.fb.control<number | null>(null, monto(0)),
    precio: this.fb.control<number | null>(null, monto(1)),
  });

  protected readonly ordenadas = computed(() => ordenarMenu(this.opciones()));
  protected readonly colones = formatoColones;
  protected readonly ganancia = ganancia;
  protected readonly maximo = MONTO_MAXIMO;

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({ menu: this.api.menu(), disponibles: this.api.platosDisponibles() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ menu, disponibles }) => {
          this.opciones.set(menu);
          this.disponibles.set(ordenarPorNombre(disponibles));
          this.cargando.set(false);
        },
        error: () => {
          this.errorCarga.set('No se pudo cargar el menú. Intenta de nuevo.');
          this.cargando.set(false);
        },
      });
  }

  /** Error visible de un campo del formulario para agregar. */
  protected errorAgregar(campo: 'idPlato' | 'costo' | 'precio'): boolean {
    const control = this.formAgregar.controls[campo];
    return control.invalid && (control.touched || this.intentoAgregar());
  }

  protected errorEdicion(campo: 'costo' | 'precio'): boolean {
    const control = this.formEditar.controls[campo];
    return control.invalid && (control.touched || this.intentoEditar());
  }

  protected agregar(): void {
    this.intentoAgregar.set(true);
    if (this.formAgregar.invalid || this.procesando() !== null) {
      this.formAgregar.markAllAsTouched();
      return;
    }
    const { idPlato, costo, precio } = this.formAgregar.getRawValue();
    const plato = this.disponibles().find((p) => p.idPlato === idPlato);
    this.ejecutar(
      0,
      this.api.agregar(idPlato ?? 0, { costo: costo ?? 0, precio: precio ?? 0 }),
      (opcion) => {
        this.opciones.update((lista) => [...lista, opcion]);
        this.disponibles.update((lista) => lista.filter((p) => p.idPlato !== opcion.idPlato));
        this.formAgregar.reset();
        this.intentoAgregar.set(false);
        return `Se agregó «${plato?.nombre ?? opcion.nombre}» al menú.`;
      },
      this.formAgregar,
    );
  }

  protected empezarEdicion(opcion: OpcionMenu): void {
    this.aviso.set(null);
    this.confirmando.set(null);
    this.intentoEditar.set(false);
    this.formEditar.reset({ costo: opcion.costo, precio: opcion.precio });
    this.editando.set(opcion.idPlato);
  }

  protected cancelarEdicion(): void {
    this.editando.set(null);
  }

  protected guardarEdicion(opcion: OpcionMenu): void {
    this.intentoEditar.set(true);
    if (this.formEditar.invalid || this.procesando() !== null) {
      this.formEditar.markAllAsTouched();
      return;
    }
    const { costo, precio } = this.formEditar.getRawValue();
    const montos: MontosMenu = { costo: costo ?? 0, precio: precio ?? 0 };
    this.ejecutar(
      opcion.idPlato,
      this.api.actualizar(opcion.idPlato, montos),
      (actualizada) => {
        this.opciones.update((lista) =>
          lista.map((o) => (o.idPlato === actualizada.idPlato ? actualizada : o)),
        );
        this.editando.set(null);
        return `Se actualizó el costo y el precio de «${actualizada.nombre}».`;
      },
      this.formEditar,
    );
  }

  protected pedirConfirmacion(opcion: OpcionMenu): void {
    this.aviso.set(null);
    this.editando.set(null);
    this.confirmando.set(opcion.idPlato);
  }

  protected cancelarQuitar(): void {
    this.confirmando.set(null);
  }

  protected quitar(opcion: OpcionMenu): void {
    if (this.procesando() !== null) {
      return;
    }
    this.ejecutar(opcion.idPlato, this.api.quitar(opcion.idPlato), () => {
      this.opciones.update((lista) => lista.filter((o) => o.idPlato !== opcion.idPlato));
      this.confirmando.set(null);
      this.recargarDisponibles();
      return `Se quitó «${opcion.nombre}» del menú.`;
    });
  }

  /**
   * Ejecuta una operación de la API: bloquea mientras está en curso, muestra el aviso de éxito
   * o el mensaje de error (sin detalles técnicos) y vuelve a habilitar el formulario.
   */
  private ejecutar<T>(
    id: number,
    peticion: Observable<T>,
    alTerminar: (resultado: T) => string,
    formulario?: { disable(): void; enable(): void },
  ): void {
    this.aviso.set(null);
    this.procesando.set(id);
    formulario?.disable();
    peticion.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resultado) => {
        this.procesando.set(null);
        formulario?.enable();
        this.aviso.set({ tipo: 'exito', texto: alTerminar(resultado) });
      },
      error: (err: unknown) => {
        this.procesando.set(null);
        formulario?.enable();
        this.confirmando.set(null);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorMenu
              ? err.message
              : 'No se pudo actualizar el menú. Intenta de nuevo.',
        });
      },
    });
  }

  private recargarDisponibles(): void {
    this.api
      .platosDisponibles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (disponibles) => this.disponibles.set(ordenarPorNombre(disponibles)),
        error: () => this.disponibles.set([]),
      });
  }
}

function ordenarPorNombre(platos: Plato[]): Plato[] {
  return [...platos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
