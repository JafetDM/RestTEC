import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/**
 * Agrega el token a las peticiones hacia la API y cierra la sesión si la API responde 401
 * (token vencido o inválido). El 401 del propio login se deja pasar para mostrar su mensaje.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const esApi = req.url.startsWith(environment.apiBaseUrl);
  const esLogin = req.url.endsWith('/auth/login');
  const token = esApi && !esLogin ? auth.token() : null;

  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((error: unknown) => {
      if (esApi && !esLogin && error instanceof HttpErrorResponse && error.status === 401) {
        auth.cerrarSesion(router.url);
      }
      return throwError(() => error);
    }),
  );
};
