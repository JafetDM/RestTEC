import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { resolverUbicacion } from '../../../core/ubicaciones/ubicaciones.datos';
import { GERENTES_PRUEBA, crearRestaurantesDePrueba } from './restaurantes.datos-prueba';
import {
  DatosMesaForm,
  DatosRestauranteForm,
  GerenteResumen,
  Mesa,
  Restaurante,
} from './restaurantes.models';
import {
  CAPACIDAD_MESA_MAX,
  CAPACIDAD_MESA_MIN,
  CAPACIDAD_RESTAURANTE_MAX,
  CAPACIDAD_RESTAURANTE_MIN,
  NUMERO_MESA_MAX,
  NUMERO_MESA_MIN,
  capacidadEnMesas,
  esTelefonoValido,
  mesasOcupadas,
  normalizarTexto,
  ordenarMesas,
  ordenarRestaurantes,
  soloDigitosTelefono,
} from './restaurantes.utils';

/** Error de negocio con un mensaje apto para mostrar al usuario en las vistas de Administración. */
export class ErrorRestaurantes extends Error {
  override readonly name = 'ErrorRestaurantes';
}

/**
 * Puerto de acceso a restaurantes y mesas para el rol DUENO (Vista Administración, US04).
 * Mismo patrón desacoplado que PlatosApi (D-28), PedidosApi (D-36) y ReportesApi (D-45):
 * en el Sprint 2 solo se reemplaza `useFactory` por la implementación HTTP contra la API C# .NET.
 */
@Injectable({ providedIn: 'root', useFactory: () => new RestaurantesApiPrueba() })
export abstract class RestaurantesApi {
  /** Lista todos los restaurantes existentes. */
  abstract listar(): Observable<Restaurante[]>;

  /** Obtiene un restaurante por su id. Falla con ErrorRestaurantes si no existe. */
  abstract obtener(idRestaurante: number): Observable<Restaurante>;

  /**
   * Gerentes (rol ADMIN) disponibles para asignar a un restaurante (relación GERENCIA 1:1).
   * Si se indica `idRestauranteActual`, incluye también al gerente que ya tiene ese restaurante.
   */
  abstract gerentesDisponibles(idRestauranteActual?: number): Observable<GerenteResumen[]>;

  /** Crea un restaurante nuevo. */
  abstract crear(datos: DatosRestauranteForm): Observable<Restaurante>;

  /** Actualiza un restaurante existente. */
  abstract actualizar(idRestaurante: number, datos: DatosRestauranteForm): Observable<Restaurante>;

  /** Elimina un restaurante (bloqueado si tiene mesas ocupadas con pedidos activos). */
  abstract eliminar(idRestaurante: number): Observable<void>;

  /** Lista las mesas de un restaurante seleccionado, ordenadas por número. */
  abstract mesas(idRestaurante: number): Observable<Mesa[]>;

  /** Crea una mesa dentro del restaurante indicado. */
  abstract crearMesa(idRestaurante: number, datos: DatosMesaForm): Observable<Mesa>;

  /** Actualiza número o capacidad de una mesa existente dentro del restaurante. */
  abstract actualizarMesa(
    idRestaurante: number,
    numeroActual: number,
    datos: DatosMesaForm,
  ): Observable<Mesa>;

  /** Elimina una mesa de un restaurante (bloqueado si está ocupada). */
  abstract eliminarMesa(idRestaurante: number, numero: number): Observable<void>;
}

/**
 * Implementación en memoria con datos de prueba para el Sprint 1.
 * Conserva los cambios mientras la pestaña esté abierta; al recargar vuelve al estado inicial.
 */
export class RestaurantesApiPrueba extends RestaurantesApi {
  private readonly restaurantes = crearRestaurantesDePrueba();
  private readonly gerentes = GERENTES_PRUEBA.map((g) => ({ ...g }));
  private siguienteId = 5;

  override listar(): Observable<Restaurante[]> {
    return of(ordenarRestaurantes(this.restaurantes).map(copiarRestaurante));
  }

  override obtener(idRestaurante: number): Observable<Restaurante> {
    const encontrado = this.restaurantes.find((r) => r.idRestaurante === idRestaurante);
    return encontrado
      ? of(copiarRestaurante(encontrado))
      : throwError(() => new ErrorRestaurantes('No se encontró el restaurante solicitado.'));
  }

  override gerentesDisponibles(idRestauranteActual?: number): Observable<GerenteResumen[]> {
    const idsAsignados = new Set(
      this.restaurantes
        .filter((r) => r.idRestaurante !== idRestauranteActual)
        .map((r) => r.gerente.idEmpleado),
    );
    const disponibles = this.gerentes
      .filter((g) => !idsAsignados.has(g.idEmpleado))
      .map((g) => ({ ...g }));
    return of(disponibles);
  }

  override crear(datos: DatosRestauranteForm): Observable<Restaurante> {
    try {
      const validado = this.validarRestaurante(datos);
      const nuevo: Restaurante = {
        idRestaurante: this.siguienteId++,
        ...validado,
        mesas: [],
      };
      this.restaurantes.push(nuevo);
      return of(copiarRestaurante(nuevo));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override actualizar(idRestaurante: number, datos: DatosRestauranteForm): Observable<Restaurante> {
    const restaurante = this.restaurantes.find((r) => r.idRestaurante === idRestaurante);
    if (!restaurante) {
      return throwError(() => new ErrorRestaurantes('No se encontró el restaurante solicitado.'));
    }
    try {
      const validado = this.validarRestaurante(datos, idRestaurante);
      const usadaEnMesas = capacidadEnMesas(restaurante.mesas);
      if (validado.capacidad < usadaEnMesas) {
        throw new ErrorRestaurantes(
          `La capacidad del restaurante (${validado.capacidad}) no puede ser menor a la suma de sus mesas (${usadaEnMesas}).`,
        );
      }
      restaurante.nombre = validado.nombre;
      restaurante.ubicacion = validado.ubicacion;
      restaurante.capacidad = validado.capacidad;
      restaurante.gerente = validado.gerente;
      restaurante.telefonos = validado.telefonos;
      return of(copiarRestaurante(restaurante));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override eliminar(idRestaurante: number): Observable<void> {
    const indice = this.restaurantes.findIndex((r) => r.idRestaurante === idRestaurante);
    if (indice < 0) {
      return throwError(() => new ErrorRestaurantes('No se encontró el restaurante solicitado.'));
    }
    const restaurante = this.restaurantes[indice];
    const ocupadas = mesasOcupadas(restaurante.mesas);
    if (ocupadas > 0) {
      return throwError(
        () =>
          new ErrorRestaurantes(
            `No se puede eliminar «${restaurante.nombre}» porque tiene ${ocupadas} ${
              ocupadas === 1 ? 'mesa ocupada' : 'mesas ocupadas'
            } con pedidos activos.`,
          ),
      );
    }
    this.restaurantes.splice(indice, 1);
    return of(void 0);
  }

  override mesas(idRestaurante: number): Observable<Mesa[]> {
    const restaurante = this.restaurantes.find((r) => r.idRestaurante === idRestaurante);
    if (!restaurante) {
      return throwError(() => new ErrorRestaurantes('No se encontró el restaurante seleccionado.'));
    }
    return of(ordenarMesas(restaurante.mesas).map((m) => ({ ...m })));
  }

  override crearMesa(idRestaurante: number, datos: DatosMesaForm): Observable<Mesa> {
    const restaurante = this.restaurantes.find((r) => r.idRestaurante === idRestaurante);
    if (!restaurante) {
      return throwError(() => new ErrorRestaurantes('No se encontró el restaurante seleccionado.'));
    }
    try {
      this.validarMesa(restaurante, datos);
      const nueva: Mesa = {
        numero: datos.numero,
        capacidad: datos.capacidad,
        ocupado: false,
      };
      restaurante.mesas.push(nueva);
      return of({ ...nueva });
    } catch (error) {
      return throwError(() => error);
    }
  }

  override actualizarMesa(
    idRestaurante: number,
    numeroActual: number,
    datos: DatosMesaForm,
  ): Observable<Mesa> {
    const restaurante = this.restaurantes.find((r) => r.idRestaurante === idRestaurante);
    if (!restaurante) {
      return throwError(() => new ErrorRestaurantes('No se encontró el restaurante seleccionado.'));
    }
    const mesa = restaurante.mesas.find((m) => m.numero === numeroActual);
    if (!mesa) {
      return throwError(() => new ErrorRestaurantes(`No existe la mesa #${numeroActual} en este restaurante.`));
    }
    try {
      this.validarMesa(restaurante, datos, numeroActual);
      mesa.numero = datos.numero;
      mesa.capacidad = datos.capacidad;
      return of({ ...mesa });
    } catch (error) {
      return throwError(() => error);
    }
  }

  override eliminarMesa(idRestaurante: number, numero: number): Observable<void> {
    const restaurante = this.restaurantes.find((r) => r.idRestaurante === idRestaurante);
    if (!restaurante) {
      return throwError(() => new ErrorRestaurantes('No se encontró el restaurante seleccionado.'));
    }
    const indice = restaurante.mesas.findIndex((m) => m.numero === numero);
    if (indice < 0) {
      return throwError(() => new ErrorRestaurantes(`No existe la mesa #${numero} en este restaurante.`));
    }
    if (restaurante.mesas[indice].ocupado) {
      return throwError(
        () =>
          new ErrorRestaurantes(
            `No se puede eliminar la mesa #${numero} porque tiene un pedido activo.`,
          ),
      );
    }
    restaurante.mesas.splice(indice, 1);
    return of(void 0);
  }

  private validarRestaurante(datos: DatosRestauranteForm, idActual?: number) {
    const nombre = datos.nombre.trim();
    if (!nombre) {
      throw new ErrorRestaurantes('Escribe el nombre del restaurante.');
    }

    const clave = normalizarTexto(nombre);
    const duplicado = this.restaurantes.some(
      (r) => r.idRestaurante !== idActual && normalizarTexto(r.nombre) === clave,
    );
    if (duplicado) {
      throw new ErrorRestaurantes(`Ya existe un restaurante llamado «${nombre}».`);
    }

    const ubicacion = resolverUbicacion(datos.idProvincia, datos.idCanton, datos.idDistrito);
    if (!ubicacion) {
      throw new ErrorRestaurantes('Selecciona una provincia, cantón y distrito válidos.');
    }

    if (
      !Number.isInteger(datos.capacidad) ||
      datos.capacidad < CAPACIDAD_RESTAURANTE_MIN ||
      datos.capacidad > CAPACIDAD_RESTAURANTE_MAX
    ) {
      throw new ErrorRestaurantes(
        `La capacidad debe ser un número entero entre ${CAPACIDAD_RESTAURANTE_MIN} y ${CAPACIDAD_RESTAURANTE_MAX}.`,
      );
    }

    const gerente = this.gerentes.find((g) => g.idEmpleado === datos.idGerente);
    if (!gerente) {
      throw new ErrorRestaurantes('Selecciona un gerente válido.');
    }
    const gerenteOcupado = this.restaurantes.some(
      (r) => r.idRestaurante !== idActual && r.gerente.idEmpleado === gerente.idEmpleado,
    );
    if (gerenteOcupado) {
      throw new ErrorRestaurantes(
        `${gerente.nombreCompleto} ya es gerente de otro restaurante.`,
      );
    }

    const telefonosLimpios = datos.telefonos.map((t) => t.trim()).filter((t) => t.length > 0);
    if (telefonosLimpios.length === 0) {
      throw new ErrorRestaurantes('Registra al menos un número telefónico.');
    }
    const digitosVistos = new Set<string>();
    for (const tel of telefonosLimpios) {
      if (!esTelefonoValido(tel)) {
        throw new ErrorRestaurantes(`El teléfono «${tel}» no tiene un formato válido.`);
      }
      const digitos = soloDigitosTelefono(tel);
      if (digitosVistos.has(digitos)) {
        throw new ErrorRestaurantes('No repitas el mismo número telefónico.');
      }
      digitosVistos.add(digitos);
    }

    return {
      nombre,
      ubicacion,
      capacidad: datos.capacidad,
      gerente: { ...gerente },
      telefonos: telefonosLimpios,
    };
  }

  private validarMesa(restaurante: Restaurante, datos: DatosMesaForm, numeroActual?: number): void {
    if (
      !Number.isInteger(datos.numero) ||
      datos.numero < NUMERO_MESA_MIN ||
      datos.numero > NUMERO_MESA_MAX
    ) {
      throw new ErrorRestaurantes(
        `El número de mesa debe ser un entero entre ${NUMERO_MESA_MIN} y ${NUMERO_MESA_MAX}.`,
      );
    }

    if (
      !Number.isInteger(datos.capacidad) ||
      datos.capacidad < CAPACIDAD_MESA_MIN ||
      datos.capacidad > CAPACIDAD_MESA_MAX
    ) {
      throw new ErrorRestaurantes(
        `La capacidad de la mesa debe ser un entero entre ${CAPACIDAD_MESA_MIN} y ${CAPACIDAD_MESA_MAX}.`,
      );
    }

    const numeroRepetido = restaurante.mesas.some(
      (m) => m.numero !== numeroActual && m.numero === datos.numero,
    );
    if (numeroRepetido) {
      throw new ErrorRestaurantes(`Ya existe la mesa #${datos.numero} en este restaurante.`);
    }

    const capacidadOtrasMesas = restaurante.mesas
      .filter((m) => m.numero !== numeroActual)
      .reduce((suma, m) => suma + m.capacidad, 0);
    const nuevaSuma = capacidadOtrasMesas + datos.capacidad;
    if (nuevaSuma > restaurante.capacidad) {
      const disponible = Math.max(0, restaurante.capacidad - capacidadOtrasMesas);
      throw new ErrorRestaurantes(
        `Se supera la capacidad del restaurante (${restaurante.capacidad} personas). Capacidad disponible para esta mesa: ${disponible}.`,
      );
    }
  }
}

function copiarRestaurante(r: Restaurante): Restaurante {
  return {
    ...r,
    ubicacion: { ...r.ubicacion },
    gerente: { ...r.gerente },
    telefonos: [...r.telefonos],
    mesas: ordenarMesas(r.mesas).map((m) => ({ ...m })),
  };
}
