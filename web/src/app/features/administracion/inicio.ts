import { Component } from '@angular/core';
import { NavAdministracion } from './nav-administracion/nav-administracion';
import { ListaRestaurantes } from './restaurantes/lista-restaurantes/lista-restaurantes';

/**
 * Vista de inicio del rol DUENO (Vista Administración).
 * Al iniciar sesión muestra por defecto el listado de restaurantes existentes (US04).
 */
@Component({
  selector: 'app-administracion-inicio',
  imports: [NavAdministracion, ListaRestaurantes],
  templateUrl: './inicio.html',
  styleUrl: '../../core/layout/pagina-inicio.scss',
})
export class InicioAdministracion {}
