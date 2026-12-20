import { Component } from '@angular/core';
import { PedidosCocina } from './pedidos-cocina/pedidos-cocina';

/**
 * Vista de inicio del rol CHEF.
 * Al iniciar sesión muestra por defecto los pedidos activos del restaurante agrupados por chef (US08).
 */
@Component({
  selector: 'app-cocina-inicio',
  imports: [PedidosCocina],
  templateUrl: './inicio.html',
  styleUrl: '../../core/layout/pagina-inicio.scss',
})
export class InicioCocina {}
