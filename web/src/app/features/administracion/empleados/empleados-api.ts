import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { resolverUbicacion } from '../../../core/ubicaciones/ubicaciones.datos';
import { esTelefonoValido, soloDigitosTelefono } from '../restaurantes/restaurantes.utils';
import { crearEmpleadosDePrueba } from './empleados.datos-prueba';
import { DatosEmpleadoForm, Empleado } from './empleados.models';
import {
  CONTRASENA_MIN_LARGO,
  SALARIO_MAX,
  SALARIO_MIN,
  esCorreoValido,
  esMayorDeEdad,
  normalizarCorreo,
  ordenarEmpleados,
} from './empleados.utils';

/** Error de negocio con un mensaje apto para mostrar al usuario en las vistas de Empleados. */
export class ErrorEmpleados extends Error {
  override readonly name = 'ErrorEmpleados';
}

/**
 * Puerto de acceso a empleados y su asignación a restaurantes (rol DUENO, US05).
 * Mismo patrón desacoplado que RestaurantesApi (D-60): en el Sprint 2 solo se reemplaza
 * `useFactory` por la implementación HTTP contra la API C# .NET.
 */
@Injectable({ providedIn: 'root', useFactory: () => new EmpleadosApiPrueba() })
export abstract class EmpleadosApi {
  /** Lista todos los empleados registrados. */
  abstract listar(): Observable<Empleado[]>;

  /** Obtiene un empleado por su id. Falla con ErrorEmpleados si no existe. */
  abstract obtener(idEmpleado: number): Observable<Empleado>;

  /** Crea un nuevo empleado (la contraseña se valida y nunca se devuelve). */
  abstract crear(datos: DatosEmpleadoForm): Observable<Empleado>;

  /** Actualiza un empleado existente (contraseña opcional para conservar la actual). */
  abstract actualizar(idEmpleado: number, datos: DatosEmpleadoForm): Observable<Empleado>;

  /** Elimina un empleado (bloqueado si es el último dueño del sistema). */
  abstract eliminar(idEmpleado: number): Observable<void>;

  /** Asigna un empleado (ADMIN o CHEF) a un restaurante (relación TRABAJA_EN N:1). */
  abstract asignarARestaurante(idEmpleado: number, idRestaurante: number): Observable<Empleado>;

  /** Desasigna un empleado de su restaurante actual. */
  abstract desasignarDeRestaurante(idEmpleado: number): Observable<Empleado>;
}

/** Implementación en memoria con datos de prueba para el Sprint 1. */
export class EmpleadosApiPrueba extends EmpleadosApi {
  private readonly empleados = crearEmpleadosDePrueba();
  private siguienteId = 17;

  override listar(): Observable<Empleado[]> {
    return of(ordenarEmpleados(this.empleados).map(copiarEmpleado));
  }

  override obtener(idEmpleado: number): Observable<Empleado> {
    const encontrado = this.empleados.find((e) => e.idEmpleado === idEmpleado);
    return encontrado
      ? of(copiarEmpleado(encontrado))
      : throwError(() => new ErrorEmpleados('No se encontró el empleado solicitado.'));
  }

  override crear(datos: DatosEmpleadoForm): Observable<Empleado> {
    try {
      const validado = this.validarEmpleado(datos, true);
      const nuevo: Empleado = {
        idEmpleado: this.siguienteId++,
        ...validado,
        idRestaurante: null,
      };
      this.empleados.push(nuevo);
      return of(copiarEmpleado(nuevo));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override actualizar(idEmpleado: number, datos: DatosEmpleadoForm): Observable<Empleado> {
    const empleado = this.empleados.find((e) => e.idEmpleado === idEmpleado);
    if (!empleado) {
      return throwError(() => new ErrorEmpleados('No se encontró el empleado solicitado.'));
    }
    try {
      const validado = this.validarEmpleado(datos, false, idEmpleado);
      if (empleado.rol === 'DUENO' && validado.rol !== 'DUENO') {
        const otrosDuenos = this.empleados.filter(
          (e) => e.idEmpleado !== idEmpleado && e.rol === 'DUENO',
        );
        if (otrosDuenos.length === 0) {
          throw new ErrorEmpleados(
            'Debe permanecer al menos un empleado con rol Dueño en el sistema.',
          );
        }
      }
      empleado.nombre1 = validado.nombre1;
      empleado.nombre2 = validado.nombre2;
      empleado.apellido1 = validado.apellido1;
      empleado.apellido2 = validado.apellido2;
      empleado.fechaNacimiento = validado.fechaNacimiento;
      empleado.residencia = validado.residencia;
      empleado.salario = validado.salario;
      empleado.rol = validado.rol;
      empleado.correo = validado.correo;
      empleado.telefonos = validado.telefonos;
      if (empleado.rol === 'DUENO') {
        empleado.idRestaurante = null;
      }
      return of(copiarEmpleado(empleado));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override eliminar(idEmpleado: number): Observable<void> {
    const indice = this.empleados.findIndex((e) => e.idEmpleado === idEmpleado);
    if (indice < 0) {
      return throwError(() => new ErrorEmpleados('No se encontró el empleado solicitado.'));
    }
    const empleado = this.empleados[indice];
    if (empleado.rol === 'DUENO') {
      const totalDuenos = this.empleados.filter((e) => e.rol === 'DUENO').length;
      if (totalDuenos <= 1) {
        return throwError(
          () => new ErrorEmpleados('No se puede eliminar al único Dueño registrado en el sistema.'),
        );
      }
    }
    this.empleados.splice(indice, 1);
    return of(void 0);
  }

  override asignarARestaurante(idEmpleado: number, idRestaurante: number): Observable<Empleado> {
    const empleado = this.empleados.find((e) => e.idEmpleado === idEmpleado);
    if (!empleado) {
      return throwError(() => new ErrorEmpleados('No se encontró el empleado solicitado.'));
    }
    if (empleado.rol === 'DUENO') {
      return throwError(
        () => new ErrorEmpleados('Un empleado con rol Dueño administra todos los restaurantes y no se asigna a uno solo.'),
      );
    }
    if (!Number.isInteger(idRestaurante) || idRestaurante <= 0) {
      return throwError(() => new ErrorEmpleados('Selecciona un restaurante válido.'));
    }
    empleado.idRestaurante = idRestaurante;
    return of(copiarEmpleado(empleado));
  }

  override desasignarDeRestaurante(idEmpleado: number): Observable<Empleado> {
    const empleado = this.empleados.find((e) => e.idEmpleado === idEmpleado);
    if (!empleado) {
      return throwError(() => new ErrorEmpleados('No se encontró el empleado solicitado.'));
    }
    empleado.idRestaurante = null;
    return of(copiarEmpleado(empleado));
  }

  private validarEmpleado(datos: DatosEmpleadoForm, esCreacion: boolean, idActual?: number) {
    const nombre1 = datos.nombre1.trim();
    const nombre2 = datos.nombre2.trim() || null;
    const apellido1 = datos.apellido1.trim();
    const apellido2 = datos.apellido2.trim();

    if (!nombre1 || !apellido1 || !apellido2) {
      throw new ErrorEmpleados('Completa el primer nombre y ambos apellidos.');
    }

    if (!esMayorDeEdad(datos.fechaNacimiento)) {
      throw new ErrorEmpleados('Ingresa una fecha de nacimiento válida (mayor de 18 años).');
    }

    const residencia = resolverUbicacion(datos.idProvincia, datos.idCanton, datos.idDistrito);
    if (!residencia) {
      throw new ErrorEmpleados('Selecciona una provincia, cantón y distrito válidos.');
    }

    if (
      !Number.isInteger(datos.salario) ||
      datos.salario < SALARIO_MIN ||
      datos.salario > SALARIO_MAX
    ) {
      throw new ErrorEmpleados(
        `El salario debe ser un monto entero entre ₡${SALARIO_MIN} y ₡${SALARIO_MAX.toLocaleString('es-CR')}.`,
      );
    }

    if (datos.rol !== 'DUENO' && datos.rol !== 'ADMIN' && datos.rol !== 'CHEF') {
      throw new ErrorEmpleados('Selecciona un rol válido.');
    }

    const correo = normalizarCorreo(datos.correo);
    if (!esCorreoValido(correo)) {
      throw new ErrorEmpleados('Ingresa un correo electrónico válido.');
    }
    const correoRepetido = this.empleados.some(
      (e) => e.idEmpleado !== idActual && normalizarCorreo(e.correo) === correo,
    );
    if (correoRepetido) {
      throw new ErrorEmpleados(`Ya existe un empleado registrado con el correo «${correo}».`);
    }

    const contrasena = datos.contrasena;
    if (esCreacion) {
      if (contrasena.trim().length < CONTRASENA_MIN_LARGO) {
        throw new ErrorEmpleados(
          `La contraseña debe tener al menos ${CONTRASENA_MIN_LARGO} caracteres.`,
        );
      }
    } else if (contrasena.length > 0 && contrasena.trim().length < CONTRASENA_MIN_LARGO) {
      throw new ErrorEmpleados(
        `Si cambias la contraseña, debe tener al menos ${CONTRASENA_MIN_LARGO} caracteres.`,
      );
    }

    const telefonosLimpios = datos.telefonos.map((t) => t.trim()).filter((t) => t.length > 0);
    if (telefonosLimpios.length === 0) {
      throw new ErrorEmpleados('Registra al menos un número telefónico.');
    }
    const digitosVistos = new Set<string>();
    for (const tel of telefonosLimpios) {
      if (!esTelefonoValido(tel)) {
        throw new ErrorEmpleados(`El teléfono «${tel}» no tiene un formato válido.`);
      }
      const digitos = soloDigitosTelefono(tel);
      if (digitosVistos.has(digitos)) {
        throw new ErrorEmpleados('No repitas el mismo número telefónico.');
      }
      digitosVistos.add(digitos);
    }

    return {
      nombre1,
      nombre2,
      apellido1,
      apellido2,
      fechaNacimiento: datos.fechaNacimiento.trim(),
      residencia,
      salario: datos.salario,
      rol: datos.rol,
      correo,
      telefonos: telefonosLimpios,
    };
  }
}

function copiarEmpleado(e: Empleado): Empleado {
  return {
    ...e,
    residencia: { ...e.residencia },
    telefonos: [...e.telefonos],
  };
}
