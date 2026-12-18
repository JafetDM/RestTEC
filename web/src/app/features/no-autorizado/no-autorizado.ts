import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

/** Se muestra cuando un empleado intenta abrir una vista que no corresponde a su rol. */
@Component({
  selector: 'app-no-autorizado',
  imports: [RouterLink],
  templateUrl: './no-autorizado.html',
  styleUrl: '../../core/layout/pagina-inicio.scss',
})
export class NoAutorizado {
  private readonly auth = inject(AuthService);
  protected readonly inicio = computed(() => this.auth.rutaInicio());
}
