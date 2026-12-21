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
import { Rol } from '../../../../core/auth/auth.models';
import {
  PROVINCIAS_CR,
  cantonesDeProvincia,
  distritosDeCanton,
} from '../../../../core/ubicaciones/ubicaciones.datos';
import { NavAdministracion } from '../../nav-administracion/nav-administracion';
import { esTelefonoValido, soloDigitosTelefono } from '../../restaurantes/restaurantes.utils';
import { EmpleadosApi, ErrorEmpleados } from '../empleados-api';
import { EmpleadosAvisos } from '../empleados-avisos';
import { Empleado } from '../empleados.models';
import {
  CONTRASENA_MIN_LARGO,
  ROLES_EMPLEADO,
  SALARIO_MAX,
  SALARIO_MIN,
  esCorreoValido,
  esMayorDeEdad,
  nombreCompletoEmpleado,
} from '../empleados.utils';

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

function fechaMayorEdad(control: AbstractControl): ValidationErrors | null {
  const texto = String(control.value ?? '').trim();
  if (!texto) {
    return { requerido: true };
  }
  return esMayorDeEdad(texto) ? null : { menorEdad: true };
}

function correoValido(control: AbstractControl): ValidationErrors | null {
  const texto = String(control.value ?? '').trim();
  if (!texto) {
    return { requerido: true };
  }
  return esCorreoValido(texto) ? null : { formatoCorreo: true };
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
 * Formulario reactivo para crear (/administracion/empleados/nuevo) o editar
 * (/administracion/empleados/:idEmpleado/editar) un empleado (US05 AB#73).
 */
@Component({
  selector: 'app-formulario-empleado',
  imports: [ReactiveFormsModule, RouterLink, NavAdministracion],
  templateUrl: './formulario-empleado.html',
  styleUrl: './formulario-empleado.scss',
})
export class FormularioEmpleado implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(EmpleadosApi);
  private readonly avisos = inject(EmpleadosAvisos);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly provincias = PROVINCIAS_CR;
  protected readonly roles = ROLES_EMPLEADO;
  protected readonly salMin = SALARIO_MIN;
  protected readonly salMax = SALARIO_MAX;
  protected readonly minPass = CONTRASENA_MIN_LARGO;

  protected readonly idEmpleado = signal<number | null>(null);
  protected readonly esEdicion = computed(() => this.idEmpleado() !== null);

  protected readonly provinciaSeleccionada = signal<number | null>(null);
  protected readonly cantonSeleccionado = signal<number | null>(null);
  protected readonly verContrasena = signal(false);

  protected readonly cantones = computed(() => {
    const idProv = this.provinciaSeleccionada();
    return idProv === null ? [] : cantonesDeProvincia(idProv);
  });

  protected readonly distritos = computed(() => {
    const idCanton = this.cantonSeleccionado();
    return idCanton === null ? [] : distritosDeCanton(idCanton);
  });

  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);

  protected readonly form = this.fb.group({
    nombre1: this.fb.nonNullable.control('', [textoNoVacio]),
    nombre2: this.fb.nonNullable.control(''),
    apellido1: this.fb.nonNullable.control('', [textoNoVacio]),
    apellido2: this.fb.nonNullable.control('', [textoNoVacio]),
    fechaNacimiento: this.fb.nonNullable.control('', [fechaMayorEdad]),
    idProvincia: this.fb.control<number | null>(null, [Validators.required]),
    idCanton: this.fb.control<number | null>(null, [Validators.required]),
    idDistrito: this.fb.control<number | null>(null, [Validators.required]),
    salario: this.fb.control<number | null>(null, [enteroEnRango(SALARIO_MIN, SALARIO_MAX)]),
    rol: this.fb.control<Rol | null>(null, [Validators.required]),
    correo: this.fb.nonNullable.control('', [correoValido]),
    contrasena: this.fb.nonNullable.control('', [(ctrl) => this.validarContrasena(ctrl)]),
    telefonos: this.fb.array<FormControl<string>>([this.crearControlTelefono('')], [
      telefonosSinDuplicados,
    ]),
  });

  protected get telefonos(): FormArray<FormControl<string>> {
    return this.form.controls.telefonos;
  }

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('idEmpleado');
    if (param !== null) {
      const id = Number(param);
      if (!Number.isInteger(id) || id <= 0) {
        this.errorCarga.set('El identificador del empleado no es válido.');
        return;
      }
      this.idEmpleado.set(id);
      this.cargarEmpleado(id);
    }
  }

  protected cargarEmpleado(id = this.idEmpleado()): void {
    if (id === null) {
      return;
    }
    this.cargando.set(true);
    this.errorCarga.set(null);

    this.api.obtener(id).subscribe({
      next: (empleado) => {
        this.rellenarFormulario(empleado);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorEmpleados
            ? err.message
            : 'No se pudo cargar la información del empleado. Intenta de nuevo.',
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

  protected alternarVerContrasena(): void {
    this.verContrasena.update((v) => !v);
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

  protected mostrarError(campo: keyof typeof this.form.controls): boolean {
    const ctrl = this.form.controls[campo];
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
    this.form.controls.contrasena.updateValueAndValidity();

    if (this.form.invalid) {
      return;
    }

    const v = this.form.getRawValue();
    const datos = {
      nombre1: v.nombre1.trim(),
      nombre2: v.nombre2.trim(),
      apellido1: v.apellido1.trim(),
      apellido2: v.apellido2.trim(),
      fechaNacimiento: v.fechaNacimiento.trim(),
      idProvincia: v.idProvincia!,
      idCanton: v.idCanton!,
      idDistrito: v.idDistrito!,
      salario: Number(v.salario),
      rol: v.rol!,
      correo: v.correo.trim(),
      contrasena: v.contrasena,
      telefonos: v.telefonos.map((t) => t.trim()),
    };

    this.guardando.set(true);
    const id = this.idEmpleado();
    const peticion = id !== null ? this.api.actualizar(id, datos) : this.api.crear(datos);

    peticion.subscribe({
      next: (guardado) => {
        this.guardando.set(false);
        const nombre = nombreCompletoEmpleado(guardado);
        this.avisos.publicar(
          id !== null
            ? `Se guardaron los cambios de «${nombre}».`
            : `Se registró a «${nombre}».`,
        );
        void this.router.navigateByUrl('/administracion/empleados');
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorEnvio.set(
          err instanceof ErrorEmpleados
            ? err.message
            : 'No se pudo guardar el empleado. Intenta de nuevo.',
        );
      },
    });
  }

  private validarContrasena(control: AbstractControl): ValidationErrors | null {
    const valor = String(control.value ?? '');
    if (this.esEdicion()) {
      if (valor.length === 0) {
        return null;
      }
      return valor.trim().length >= CONTRASENA_MIN_LARGO ? null : { corta: true };
    }
    if (valor.trim().length === 0) {
      return { requerido: true };
    }
    return valor.trim().length >= CONTRASENA_MIN_LARGO ? null : { corta: true };
  }

  private crearControlTelefono(valor: string): FormControl<string> {
    return this.fb.nonNullable.control(valor, [telefonoValido]);
  }

  private rellenarFormulario(empleado: Empleado): void {
    this.provinciaSeleccionada.set(empleado.residencia.idProvincia);
    this.cantonSeleccionado.set(empleado.residencia.idCanton);

    this.form.patchValue({
      nombre1: empleado.nombre1,
      nombre2: empleado.nombre2 ?? '',
      apellido1: empleado.apellido1,
      apellido2: empleado.apellido2,
      fechaNacimiento: empleado.fechaNacimiento,
      idProvincia: empleado.residencia.idProvincia,
      idCanton: empleado.residencia.idCanton,
      idDistrito: empleado.residencia.idDistrito,
      salario: empleado.salario,
      rol: empleado.rol,
      correo: empleado.correo,
      contrasena: '',
    });

    this.telefonos.clear();
    for (const tel of empleado.telefonos) {
      this.telefonos.push(this.crearControlTelefono(tel));
    }
    if (this.telefonos.length === 0) {
      this.telefonos.push(this.crearControlTelefono(''));
    }
    this.form.controls.contrasena.updateValueAndValidity();
  }
}
