import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { NavRestaurante } from '../../nav-restaurante/nav-restaurante';
import { ErrorPlatos, PlatosApi } from '../platos-api';
import { AvisosPlatos } from '../platos-avisos';
import { Categoria, DatosPlato, Ingrediente, Plato } from '../platos.models';
import { normalizar } from '../platos.utils';

type Campo = 'nombre' | 'descripcion' | 'calorias' | 'tiempoPreparacion' | 'idsCategorias' | 'idsIngredientes';

/** Lista con al menos un elemento (categorías e ingredientes: participación total del plato). */
function alMenosUno(control: AbstractControl<number[]>): ValidationErrors | null {
  return control.value.length > 0 ? null : { alMenosUno: true };
}

/** Rechaza textos que solo tienen espacios. */
function sinSoloEspacios(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.length > 0 && control.value.trim() === '' ? { required: true } : null;
}

/** Número entero (las calorías y los minutos no llevan decimales). */
function entero(control: AbstractControl<number | null>): ValidationErrors | null {
  return control.value === null || Number.isInteger(control.value) ? null : { entero: true };
}

/**
 * Formulario para crear o editar un plato (US06, tarea AB#78).
 * Campos del plato con selección de categorías e ingredientes.
 * Valida en la vista antes de enviar y muestra los errores de negocio que devuelva la API.
 */
@Component({
  selector: 'app-formulario-plato',
  imports: [ReactiveFormsModule, RouterLink, NavRestaurante],
  templateUrl: './formulario-plato.html',
  styleUrl: './formulario-plato.scss',
})
export class FormularioPlato {
  private readonly api = inject(PlatosApi);
  private readonly avisos = inject(AvisosPlatos);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** `null` al crear; el id del plato al editar. */
  protected readonly idPlato: number | null;
  protected readonly editando: boolean;

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly ingredientes = signal<Ingrediente[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorGuardar = signal<string | null>(null);
  protected readonly intentoEnviar = signal(false);
  /** Plato original al editar (para el título y la regla de los predeterminados). */
  protected readonly original = signal<Plato | null>(null);
  protected readonly filtroIngredientes = signal('');
  /** Ids elegidos; se mantienen en señales para que la vista reaccione al marcar o quitar. */
  protected readonly idsCategorias = signal<number[]>([]);
  protected readonly idsIngredientes = signal<number[]>([]);

  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(80), sinSoloEspacios]],
    descripcion: ['', [Validators.required, Validators.maxLength(300), sinSoloEspacios]],
    calorias: [null as number | null, [Validators.required, Validators.min(0), Validators.max(5000), entero]],
    tiempoPreparacion: [
      null as number | null,
      [Validators.required, Validators.min(1), Validators.max(240), entero],
    ],
    idsCategorias: this.fb.control<number[]>([], alMenosUno),
    idsIngredientes: this.fb.control<number[]>([], alMenosUno),
  });

  protected readonly esPredeterminado = computed(() => this.original()?.esPredeterminado ?? false);

  protected readonly ingredientesVisibles = computed(() => {
    const filtro = normalizar(this.filtroIngredientes());
    return this.ingredientes().filter((i) => normalizar(i.nombre).includes(filtro));
  });

  protected readonly ingredientesElegidos = computed(() => {
    const ids = this.idsIngredientes();
    return this.ingredientes().filter((i) => ids.includes(i.idIngrediente));
  });

  constructor() {
    const param = inject(ActivatedRoute).snapshot.paramMap.get('idPlato');
    this.editando = param !== null;
    this.idPlato = param === null ? null : Number(param);
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    const id = this.idPlato;
    if (this.editando && (id === null || !Number.isInteger(id) || id <= 0)) {
      this.errorCarga.set('Ese plato no existe.');
      this.cargando.set(false);
      return;
    }
    forkJoin({
      categorias: this.api.categorias(),
      ingredientes: this.api.ingredientes(),
      plato: id === null ? of(null) : this.api.plato(id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categorias, ingredientes, plato }) => {
          this.categorias.set(categorias);
          this.ingredientes.set(ingredientes);
          if (plato) {
            this.llenar(plato);
          }
          this.cargando.set(false);
        },
        error: (err: unknown) => {
          this.errorCarga.set(
            err instanceof ErrorPlatos ? err.message : 'No se pudo cargar el formulario. Intenta de nuevo.',
          );
          this.cargando.set(false);
        },
      });
  }

  /** Un campo muestra su error si ya fue tocado o si se intentó guardar. */
  protected mostrarError(campo: Campo): boolean {
    const control = this.form.controls[campo];
    return control.invalid && (control.touched || this.intentoEnviar());
  }

  protected tieneError(campo: Campo, error: string): boolean {
    return this.form.controls[campo].hasError(error);
  }

  protected alternarCategoria(id: number, marcada: boolean): void {
    this.actualizarLista('idsCategorias', id, marcada);
  }

  protected alternarIngrediente(id: number, marcado: boolean): void {
    this.actualizarLista('idsIngredientes', id, marcado);
  }

  protected filtrarIngredientes(evento: Event): void {
    this.filtroIngredientes.set((evento.target as HTMLInputElement).value);
  }

  protected marcada(evento: Event): boolean {
    return (evento.target as HTMLInputElement).checked;
  }

  protected guardar(): void {
    this.intentoEnviar.set(true);
    this.errorGuardar.set(null);
    if (this.form.invalid || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }

    const valores = this.form.getRawValue();
    const datos: DatosPlato = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim(),
      calorias: valores.calorias ?? 0,
      tiempoPreparacion: valores.tiempoPreparacion ?? 0,
      idsCategorias: valores.idsCategorias,
      idsIngredientes: valores.idsIngredientes,
    };
    const peticion = this.idPlato === null ? this.api.crear(datos) : this.api.actualizar(this.idPlato, datos);

    this.guardando.set(true);
    this.form.disable();
    peticion.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (plato) => {
        this.avisos.publicar(
          this.editando ? `Se guardaron los cambios de «${plato.nombre}».` : `Se creó «${plato.nombre}».`,
        );
        void this.router.navigateByUrl('/restaurante/platos');
      },
      error: (err: unknown) => {
        this.errorGuardar.set(
          err instanceof ErrorPlatos ? err.message : 'No se pudo guardar el plato. Intenta de nuevo.',
        );
        this.guardando.set(false);
        this.habilitar();
      },
    });
  }

  private llenar(plato: Plato): void {
    this.original.set(plato);
    this.form.setValue({
      nombre: plato.nombre,
      descripcion: plato.descripcion,
      calorias: plato.calorias,
      tiempoPreparacion: plato.tiempoPreparacion,
      idsCategorias: plato.categorias.map((c) => c.idCategoria),
      idsIngredientes: plato.ingredientes.map((i) => i.idIngrediente),
    });
    this.idsCategorias.set(this.form.controls.idsCategorias.value);
    this.idsIngredientes.set(this.form.controls.idsIngredientes.value);
    this.habilitar();
  }

  /** Habilita el formulario; el nombre de un plato predeterminado queda bloqueado (D-29). */
  private habilitar(): void {
    this.form.enable();
    if (this.esPredeterminado()) {
      this.form.controls.nombre.disable();
    }
  }

  private actualizarLista(campo: 'idsCategorias' | 'idsIngredientes', id: number, incluir: boolean): void {
    const control = this.form.controls[campo];
    const actual = control.value.filter((x) => x !== id);
    const nuevo = incluir ? [...actual, id] : actual;
    control.setValue(nuevo);
    control.markAsTouched();
    (campo === 'idsCategorias' ? this.idsCategorias : this.idsIngredientes).set(nuevo);
  }
}
