import { Observable, of } from 'rxjs';
import { AuthApi } from '../core/auth/auth-api';
import { LoginRequest, LoginResponse, Rol } from '../core/auth/auth.models';

/** Crea una respuesta de login válida para el rol indicado (token vigente por 1 hora). */
export function respuestaLogin(rol: Rol, expira = new Date(Date.now() + 3_600_000)): LoginResponse {
  return {
    token: `token-${rol}`,
    expira: expira.toISOString(),
    usuario: {
      idEmpleado: 1,
      nombre: `Empleado ${rol}`,
      correo: `${rol.toLowerCase()}@resttec.test`,
      rol,
      idRestaurante: rol === 'DUENO' ? null : 1,
    },
  };
}

/** AuthApi de pruebas: registra las peticiones y devuelve lo que se configure en `respuesta`. */
export class AuthApiFalsa extends AuthApi {
  peticiones: LoginRequest[] = [];
  respuesta: () => Observable<LoginResponse> = () => of(respuestaLogin('DUENO'));

  override login(request: LoginRequest): Observable<LoginResponse> {
    this.peticiones.push(request);
    return this.respuesta();
  }
}
