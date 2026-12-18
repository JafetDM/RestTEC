/**
 * Contrato de autenticación web entre Angular y la API C# .NET.
 * Provisional hasta que exista la API: registrado en docu/DOCU.md (D-15).
 */

/** Códigos de rol de empleado que acepta la web (D-08). */
export type Rol = 'DUENO' | 'ADMIN' | 'CHEF';

/** Cuerpo de `POST {apiBaseUrl}/auth/login`. */
export interface LoginRequest {
  correo: string;
  contrasena: string;
}

/** Empleado autenticado tal como lo devuelve la API (sin contraseña ni hash). */
export interface UsuarioSesion {
  idEmpleado: number;
  nombre: string;
  correo: string;
  rol: Rol;
  /** Restaurante del empleado; `null` para el rol DUENO. */
  idRestaurante: number | null;
}

/** Respuesta exitosa de `POST {apiBaseUrl}/auth/login`. */
export interface LoginResponse {
  token: string;
  /** Fecha ISO 8601 en que vence el token. */
  expira: string;
  usuario: UsuarioSesion;
}
