import { Component } from '@angular/core';
import { NavRestaurante } from './nav-restaurante/nav-restaurante';
import { ListaPedidos } from './pedidos/lista-pedidos/lista-pedidos';

/**
 * Vista de inicio del rol ADMIN (Administrador de Restaurante).
 * Al iniciar sesión muestra por defecto los pedidos activos del restaurante (US07).
 */
@Component({
  selector: 'app-restaurante-inicio',
  imports: [NavRestaurante, ListaPedidos],
  templateUrl: './inicio.html',
  styleUrl: '../../core/layout/pagina-inicio.scss',
})
export class InicioRestaurante {}
