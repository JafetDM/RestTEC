import { Ubicacion } from '../../../core/ubicaciones/ubicaciones.models';

/** Resumen de un empleado con rol ADMIN que puede gerenciar un restaurante (relación GERENCIA 1:1). */
export interface GerenteResumen {
  idEmpleado: number;
  nombreCompleto: string;
  correo: string;
}

/** Entidad débil MESA perteneciente a un RESTAURANTE. */
export interface Mesa {
  /** Llave parcial única dentro de su restaurante. */
  numero: number;
  capacidad: number;
  /** Atributo derivado: true cuando la mesa tiene un pedido activo. */
  ocupado: boolean;
}

/** Entidad RESTAURANTE con su ubicación, gerente, teléfonos multivaluados y mesas. */
export interface Restaurante {
  idRestaurante: number;
  nombre: string;
  ubicacion: Ubicacion;
  capacidad: number;
  gerente: GerenteResumen;
  telefonos: string[];
  mesas: Mesa[];
}

/** Datos enviados al crear o actualizar un restaurante. */
export interface DatosRestauranteForm {
  nombre: string;
  idProvincia: number;
  idCanton: number;
  idDistrito: number;
  capacidad: number;
  idGerente: number;
  telefonos: string[];
}

/** Datos enviados al crear o actualizar una mesa dentro de un restaurante. */
export interface DatosMesaForm {
  numero: number;
  capacidad: number;
}
