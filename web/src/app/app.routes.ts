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
