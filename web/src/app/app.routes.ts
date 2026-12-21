import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { autenticadoGuard, invitadoGuard, rolGuard } from './core/auth/auth.guards';
import { AuthService } from './core/auth/auth.service';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión | RestTEC',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [autenticadoGuard],
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'administracion',
        title: 'Administración | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import('./features/administracion/inicio').then((m) => m.InicioAdministracion),
      },
      // Administración: gestión de restaurantes y mesas (US04).
      {
        path: 'administracion/restaurantes/nuevo',
        title: 'Nuevo restaurante | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import(
            './features/administracion/restaurantes/formulario-restaurante/formulario-restaurante'
          ).then((m) => m.FormularioRestaurante),
      },
      {
        path: 'administracion/restaurantes/:idRestaurante/editar',
        title: 'Editar restaurante | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import(
            './features/administracion/restaurantes/formulario-restaurante/formulario-restaurante'
          ).then((m) => m.FormularioRestaurante),
      },
      {
        path: 'administracion/mesas',
        title: 'Mesas | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import('./features/administracion/mesas/vista-mesas/vista-mesas').then(
            (m) => m.VistaMesas,
          ),
      },
      {
        path: 'administracion/restaurantes/:idRestaurante/mesas',
        title: 'Mesas | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import('./features/administracion/mesas/vista-mesas/vista-mesas').then(
            (m) => m.VistaMesas,
          ),
      },
      // Administración: gestión de empleados y asignación (US05).
      {
        path: 'administracion/empleados',
        title: 'Empleados | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import('./features/administracion/empleados/lista-empleados/lista-empleados').then(
            (m) => m.ListaEmpleados,
          ),
      },
      {
        path: 'administracion/empleados/nuevo',
        title: 'Nuevo empleado | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import(
            './features/administracion/empleados/formulario-empleado/formulario-empleado'
          ).then((m) => m.FormularioEmpleado),
      },
      {
        path: 'administracion/empleados/:idEmpleado/editar',
        title: 'Editar empleado | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import(
            './features/administracion/empleados/formulario-empleado/formulario-empleado'
          ).then((m) => m.FormularioEmpleado),
      },
      {
        path: 'administracion/asignacion',
        title: 'Asignación de empleados | RestTEC',
        canActivate: [rolGuard('DUENO')],
        loadComponent: () =>
          import('./features/administracion/empleados/vista-asignacion/vista-asignacion').then(
            (m) => m.VistaAsignacion,
          ),
      },
      {
        path: 'restaurante',
        title: 'Restaurante | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/inicio').then((m) => m.InicioRestaurante),
      },
      {
        path: 'restaurante/pedidos/:idPedido/facturar',
        title: 'Facturar pedido | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/facturacion/seleccion-factura/seleccion-factura').then(
            (m) => m.SeleccionFactura,
          ),
      },
      {
        path: 'restaurante/facturas/:idFactura',
        title: 'Factura | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/facturacion/factura/factura').then((m) => m.FacturaVista),
      },
      {
        path: 'cocina',
        title: 'Cocina | RestTEC',
        canActivate: [rolGuard('CHEF')],
        loadComponent: () => import('./features/cocina/inicio').then((m) => m.InicioCocina),
      },
      // Administrador de restaurante: catálogo de platos (US06).
      {
        path: 'restaurante/platos',
        title: 'Platos | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/platos/lista-platos/lista-platos').then((m) => m.ListaPlatos),
      },
      {
        path: 'restaurante/platos/nuevo',
        title: 'Nuevo plato | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/platos/formulario-plato/formulario-plato').then((m) => m.FormularioPlato),
      },
      {
        path: 'restaurante/platos/:idPlato/editar',
        title: 'Editar plato | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/platos/formulario-plato/formulario-plato').then((m) => m.FormularioPlato),
      },
      {
        path: 'restaurante/menu',
        title: 'Menú | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () => import('./features/restaurante/menu/vista-menu/vista-menu').then((m) => m.VistaMenu),
      },
      // Administrador de restaurante: reportes gerenciales y PDF (US12).
      {
        path: 'restaurante/reportes',
        title: 'Reportes | RestTEC',
        canActivate: [rolGuard('ADMIN')],
        loadComponent: () =>
          import('./features/restaurante/reportes/vista-reportes/vista-reportes').then(
            (m) => m.VistaReportes,
          ),
      },
      {
        path: 'no-autorizado',
        title: 'Acceso no autorizado | RestTEC',
        loadComponent: () =>
          import('./features/no-autorizado/no-autorizado').then((m) => m.NoAutorizado),
      },
      { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).rutaInicio() },
    ],
  },
  { path: '**', redirectTo: '' },
];
