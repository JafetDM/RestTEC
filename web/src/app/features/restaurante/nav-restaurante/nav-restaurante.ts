import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/**
 * Navegación entre las secciones de la Vista Administrador de Restaurante.
 * Vive dentro de features/restaurante para no modificar el encabezado compartido (Shell).
 * Cada sección agrega aquí su enlace.
 */
@Component({
  selector: 'app-nav-restaurante',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="nav-restaurante" aria-label="Secciones del restaurante">
      <a
        routerLink="/restaurante"
        routerLinkActive="activo"
        ariaCurrentWhenActive="page"
        [routerLinkActiveOptions]="{ exact: true }"
        >Pedidos activos</a
      >
      <a routerLink="/restaurante/platos" routerLinkActive="activo" ariaCurrentWhenActive="page"
        >Platos</a
      >
      <a routerLink="/restaurante/menu" routerLinkActive="activo" ariaCurrentWhenActive="page"
        >Menú</a
      >
      <a routerLink="/restaurante/reportes" routerLinkActive="activo" ariaCurrentWhenActive="page"
        >Reportes</a
      >
    </nav>
  `,
  styles: `
    .nav-restaurante {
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
export class NavRestaurante {}
