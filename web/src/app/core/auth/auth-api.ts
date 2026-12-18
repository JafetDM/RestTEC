import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse } from './auth.models';

/**
 * Puerto de acceso a la API de autenticación.
 * Las vistas y servicios dependen de esta abstracción, no del transporte HTTP,
 * para poder sustituirla en pruebas o mientras la API C# .NET no exista.
 */
export abstract class AuthApi {
  abstract login(request: LoginRequest): Observable<LoginResponse>;
}

/** Implementación real: llama a la API C# .NET. */
@Injectable()
export class HttpAuthApi extends AuthApi {
  private readonly http = inject(HttpClient);

  override login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, request);
  }
}
