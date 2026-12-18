import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { NOMBRE_ROL } from '../auth/rutas-por-rol';

/** Marco común de las vistas con sesión: encabezado con el usuario, su rol y cierre de sesión. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly auth = inject(AuthService);

  protected readonly usuario = this.auth.usuario;
  protected readonly nombreRol = computed(() => {
    const usuario = this.usuario();
    return usuario ? NOMBRE_ROL[usuario.rol] : '';
  });
  protected readonly inicio = computed(() => this.auth.rutaInicio());

  protected cerrarSesion(): void {
    this.auth.cerrarSesion();
  }
}
