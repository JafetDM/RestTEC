import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { AuthApi } from './auth-api';
import { LoginRequest, LoginResponse, UsuarioSesion } from './auth.models';
import { RUTA_INICIO, esRol } from './rutas-por-rol';

const CLAVE_SESION = 'resttec.sesion';

/**
 * Fachada de autenticación: inicia y cierra sesión y expone el usuario actual.
 * La sesión se guarda en sessionStorage (se borra al cerrar la pestaña).
 * Nunca se guarda la contraseña: solo el token y los datos públicos del empleado.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);

  private readonly sesion = signal<LoginResponse | null>(leerSesionGuardada());

  /** Empleado autenticado, o `null` si no hay sesión. */
  readonly usuario = computed(() => this.sesion()?.usuario ?? null);

  /** Token JWT para las peticiones a la API, o `null` si no hay sesión vigente. */
  token(): string | null {
    return this.estaAutenticado() ? (this.sesion()?.token ?? null) : null;
  }

  /** Hay sesión y el token no ha vencido. Si venció, la limpia. */
  estaAutenticado(): boolean {
    const sesion = this.sesion();
    if (!sesion) {
      return false;
    }
    if (Date.parse(sesion.expira) <= Date.now()) {
      this.limpiar();
      return false;
    }
    return true;
  }

  /** Ruta de inicio del usuario actual (o `/login` si no hay sesión). */
  rutaInicio(): string {
    const usuario = this.usuario();
    return usuario && this.estaAutenticado() ? RUTA_INICIO[usuario.rol] : '/login';
  }

  /** Inicia sesión, guarda la sesión y devuelve el empleado autenticado. */
  login(credenciales: LoginRequest): Observable<UsuarioSesion> {
    const request: LoginRequest = {
      correo: credenciales.correo.trim().toLowerCase(),
      contrasena: credenciales.contrasena,
    };
    return this.api.login(request).pipe(
      tap((respuesta) => {
        if (!esRol(respuesta.usuario?.rol)) {
          throw new Error('La API devolvió un rol desconocido.');
        }
        this.sesion.set(respuesta);
        sessionStorage.setItem(CLAVE_SESION, JSON.stringify(respuesta));
      }),
      map((respuesta) => respuesta.usuario),
    );
  }

  /** Cierra la sesión y vuelve al login. */
  cerrarSesion(returnUrl?: string): void {
    this.limpiar();
    void this.router.navigate(['/login'], returnUrl ? { queryParams: { returnUrl } } : undefined);
  }

  private limpiar(): void {
    this.sesion.set(null);
    sessionStorage.removeItem(CLAVE_SESION);
  }
}

/** Lee la sesión guardada; descarta datos corruptos o con forma inesperada sin lanzar excepciones. */
function leerSesionGuardada(): LoginResponse | null {
  try {
    const texto = sessionStorage.getItem(CLAVE_SESION);
    if (!texto) {
      return null;
    }
    const sesion = JSON.parse(texto) as Partial<LoginResponse>;
    const valida =
      typeof sesion.token === 'string' &&
      typeof sesion.expira === 'string' &&
      !Number.isNaN(Date.parse(sesion.expira)) &&
      esRol(sesion.usuario?.rol);
    if (!valida) {
      sessionStorage.removeItem(CLAVE_SESION);
      return null;
    }
    return sesion as LoginResponse;
  } catch {
    sessionStorage.removeItem(CLAVE_SESION);
    return null;
  }
}
