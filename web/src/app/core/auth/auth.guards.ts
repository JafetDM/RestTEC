import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from './auth.models';
import { AuthService } from './auth.service';

/** Exige sesión; si no hay, redirige al login recordando la ruta pedida. */
export const autenticadoGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.estaAutenticado()
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Exige uno de los roles indicados; si el rol no coincide, muestra "acceso no autorizado". */
export function rolGuard(...roles: Rol[]): CanActivateFn {
  return () => {
    const rol = inject(AuthService).usuario()?.rol;
    return rol && roles.includes(rol) ? true : inject(Router).createUrlTree(['/no-autorizado']);
  };
}

/** Para el login: si ya hay sesión, manda a la vista de inicio del rol. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estaAutenticado() ? inject(Router).parseUrl(auth.rutaInicio()) : true;
};
