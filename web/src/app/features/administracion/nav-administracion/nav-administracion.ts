import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/**
 * Navegación entre las secciones de la Vista Administración (rol DUENO).
 * Mismo patrón que NavRestaurante: vive dentro de features/administracion para no tocar Shell.
 * Las pestañas de Mesas (Incremento 4) y Empleados (US05) se agregan aquí conforme existen sus rutas.
 */
@Component({
  selector: 'app-nav-administracion',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="nav-administracion" aria-label="Secciones de administración">
      <a
        routerLink="/administracion"
        routerLinkActive="activo"
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="{ exact: true }"
        >Restaurantes</a
      >
      <a routerLink="/administracion/mesas" routerLinkActive="activo" ariaCurrentWhenActive="page"
        >Mesas</a
      >
      <a
        routerLink="/administracion/empleados"
        routerLinkActive="activo"
        ariaCurrentWhenActive="page"
        >Empleados</a
      >
      <a
        routerLink="/administracion/asignacion"
        routerLinkActive="activo"
        ariaCurrentWhenActive="page"
        >Asignación</a
      >
    </nav>
  `,
  styles: `
    .nav-administracion {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.5rem;
      margin-bottom: 2rem;
      border-bottom: 1px solid #c9d3ce;
    }

    a {
      padding: 0.5rem 0;
      margin-bottom: -1px;
      border-bottom: 3px solid transparent;
      color: var(--rt-tinta-suave);
      font-weight: 600;
      text-decoration: none;
    }

    a:hover {
      color: var(--rt-tinta);
    }

    a.activo {
      border-bottom-color: var(--rt-maduro);
      color: var(--rt-tinta);
    }
  `,
})
export class NavAdministracion {}
