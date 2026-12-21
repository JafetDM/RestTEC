import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  PROVINCIAS_CR,
  cantonesDeProvincia,
  distritosDeCanton,
} from '../../../../core/ubicaciones/ubicaciones.datos';
import { NavAdministracion } from '../../nav-administracion/nav-administracion';
import { ErrorRestaurantes, RestaurantesApi } from '../restaurantes-api';
import { RestaurantesAvisos } from '../restaurantes-avisos';
import { GerenteResumen, Restaurante } from '../restaurantes.models';
import {
  CAPACIDAD_RESTAURANTE_MAX,
  CAPACIDAD_RESTAURANTE_MIN,
  capacidadEnMesas,
  esTelefonoValido,
  soloDigitosTelefono,
} from '../restaurantes.utils';

function textoNoVacio(control: AbstractControl): ValidationErrors | null {
  return String(control.value ?? '').trim().length > 0 ? null : { requerido: true };
}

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

function telefonoValido(control: AbstractControl): ValidationErrors | null {
  const texto = String(control.value ?? '').trim();
  if (!texto) {
    return { requerido: true };
  }
  return esTelefonoValido(texto) ? null : { formatoTelefono: true };
}

function telefonosSinDuplicados(control: AbstractControl): ValidationErrors | null {
  const array = control as FormArray<FormControl<string>>;
  const vistos = new Set<string>();
  for (const ctrl of array.controls) {
    const texto = ctrl.value.trim();
    if (!texto || !esTelefonoValido(texto)) {
      continue;
    }
    const digitos = soloDigitosTelefono(texto);
    if (vistos.has(digitos)) {
      return { duplicado: true };
    }
    vistos.add(digitos);
  }
  return null;
}

/**
 * Formulario reactivo para crear (/administracion/restaurantes/nuevo) o editar
 * (/administracion/restaurantes/:idRestaurante/editar) un restaurante (US04 AB#68).
 */
@Component({
  selector: 'app-formulario-restaurante',
  imports: [ReactiveFormsModule, RouterLink, NavAdministracion],
  templateUrl: './formulario-restaurante.html',
  styleUrl: './formulario-restaurante.scss',
})
export class FormularioRestaurante implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(RestaurantesApi);
  private readonly avisos = inject(RestaurantesAvisos);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly provincias = PROVINCIAS_CR;
  protected readonly capMin = CAPACIDAD_RESTAURANTE_MIN;
  protected readonly capMax = CAPACIDAD_RESTAURANTE_MAX;

  protected readonly idRestaurante = signal<number | null>(null);
  protected readonly esEdicion = computed(() => this.idRestaurante() !== null);
  protected readonly capacidadMinimaMesas = signal(0);

  protected readonly gerentes = signal<GerenteResumen[]>([]);
  protected readonly provinciaSeleccionada = signal<number | null>(null);
  protected readonly cantonSeleccionado = signal<number | null>(null);

  protected readonly cantones = computed(() => {
    const idProv = this.provinciaSeleccionada();
    return idProv === null ? [] : cantonesDeProvincia(idProv);
  });

  protected readonly distritos = computed(() => {
    const idCanton = this.cantonSeleccionado();
    return idCanton === null ? [] : distritosDeCanton(idCanton);
  });

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);

  protected readonly form = this.fb.group({
    nombre: this.fb.nonNullable.control('', [textoNoVacio]),
    idProvincia: this.fb.control<number | null>(null, [Validators.required]),
    idCanton: this.fb.control<number | null>(null, [Validators.required]),
    idDistrito: this.fb.control<number | null>(null, [Validators.required]),
    capacidad: this.fb.control<number | null>(null, [
      enteroEnRango(CAPACIDAD_RESTAURANTE_MIN, CAPACIDAD_RESTAURANTE_MAX),
    ]),
    idGerente: this.fb.control<number | null>(null, [Validators.required]),
    telefonos: this.fb.array<FormControl<string>>([this.crearControlTelefono('')], [
      telefonosSinDuplicados,
    ]),
  });

  protected get telefonos(): FormArray<FormControl<string>> {
    return this.form.controls.telefonos;
  }

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('idRestaurante');
    if (param !== null) {
      const id = Number(param);
      if (!Number.isInteger(id) || id <= 0) {
        this.cargando.set(false);
        this.errorCarga.set('El identificador del restaurante no es válido.');
        return;
      }
      this.idRestaurante.set(id);
    }
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);

    const id = this.idRestaurante();
    const cargaRestaurante = id !== null ? this.api.obtener(id) : of<Restaurante | null>(null);

    forkJoin({
      gerentes: this.api.gerentesDisponibles(id ?? undefined),
      restaurante: cargaRestaurante,
    }).subscribe({
      next: ({ gerentes, restaurante }) => {
        this.gerentes.set(gerentes);
        if (restaurante) {
          this.rellenarFormulario(restaurante);
        }
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorRestaurantes
            ? err.message
            : 'No se pudieron cargar los datos del formulario. Intenta de nuevo.',
        );
        this.cargando.set(false);
      },
    });
  }

  protected alCambiarProvincia(): void {
    const idProv = this.form.controls.idProvincia.value;
    this.provinciaSeleccionada.set(idProv);
    this.cantonSeleccionado.set(null);
    this.form.controls.idCanton.setValue(null);
    this.form.controls.idDistrito.setValue(null);
  }

  protected alCambiarCanton(): void {
    const idCanton = this.form.controls.idCanton.value;
    this.cantonSeleccionado.set(idCanton);
    this.form.controls.idDistrito.setValue(null);
  }

  protected agregarTelefono(): void {
    this.telefonos.push(this.crearControlTelefono(''));
  }

  protected quitarTelefono(indice: number): void {
    if (this.telefonos.length <= 1) {
      return;
    }
    this.telefonos.removeAt(indice);
  }

  protected mostrarError(nombreCampo: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[nombreCampo];
    return ctrl.invalid && (ctrl.touched || this.enviado());
  }

  protected mostrarErrorTelefono(indice: number): boolean {
    const ctrl = this.telefonos.at(indice);
    return ctrl.invalid && (ctrl.touched || this.enviado());
  }

  protected telefonosRepetidos(): boolean {
    return this.telefonos.hasError('duplicado') && (this.telefonos.touched || this.enviado());
  }

  protected guardar(): void {
    if (this.guardando()) {
      return;
    }

    this.enviado.set(true);
    this.errorEnvio.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const v = this.form.getRawValue();
    const datos = {
      nombre: v.nombre.trim(),
      idProvincia: v.idProvincia!,
      idCanton: v.idCanton!,
      idDistrito: v.idDistrito!,
      capacidad: Number(v.capacidad),
      idGerente: v.idGerente!,
      telefonos: v.telefonos.map((t) => t.trim()),
    };

    this.guardando.set(true);
    const id = this.idRestaurante();
    const peticion = id !== null ? this.api.actualizar(id, datos) : this.api.crear(datos);

    peticion.subscribe({
      next: (guardado) => {
        this.guardando.set(false);
        this.avisos.publicar(
          id !== null
            ? `Se guardaron los cambios de «${guardado.nombre}».`
            : `Se creó «${guardado.nombre}».`,
        );
        void this.router.navigateByUrl('/administracion');
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorEnvio.set(
          err instanceof ErrorRestaurantes
            ? err.message
            : 'No se pudo guardar el restaurante. Intenta de nuevo.',
        );
      },
    });
  }

  private crearControlTelefono(valor: string): FormControl<string> {
    return this.fb.nonNullable.control(valor, [telefonoValido]);
  }

  private rellenarFormulario(restaurante: Restaurante): void {
    this.capacidadMinimaMesas.set(capacidadEnMesas(restaurante.mesas));
    this.provinciaSeleccionada.set(restaurante.ubicacion.idProvincia);
    this.cantonSeleccionado.set(restaurante.ubicacion.idCanton);

    this.form.patchValue({
      nombre: restaurante.nombre,
      idProvincia: restaurante.ubicacion.idProvincia,
      idCanton: restaurante.ubicacion.idCanton,
      idDistrito: restaurante.ubicacion.idDistrito,
      capacidad: restaurante.capacidad,
      idGerente: restaurante.gerente.idEmpleado,
    });

    this.telefonos.clear();
    for (const tel of restaurante.telefonos) {
      this.telefonos.push(this.crearControlTelefono(tel));
    }
    if (this.telefonos.length === 0) {
      this.telefonos.push(this.crearControlTelefono(''));
    }
  }
}
