import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { PedidoActivo } from './pedidos.models';

/**
 * Puerto de acceso a los pedidos del restaurante del administrador autenticado.
 * Igual que AuthApi (D-15): la vista depende de esta abstracción y no del transporte HTTP,
 * así en el Sprint 2 solo se cambia `useFactory` por la implementación que llama a la API C# .NET.
 * Se registra aquí (y no en app.config.ts) para que los datos de prueba solo se carguen
 * al entrar a la vista del restaurante y no aumenten el paquete inicial (presupuesto de 500 kB, D-13).
 */
@Injectable({ providedIn: 'root', useFactory: () => new PedidosApiPrueba() })
export abstract class PedidosApi {
  /** Pedidos activos del restaurante (con platos sin facturar), en cualquier orden. */
  abstract pedidosActivos(): Observable<PedidoActivo[]>;
}

/**
 * Implementación con datos de prueba en memoria (Sprint 1: vistas con datos de prueba).
 * Las horas se calculan a partir del momento actual para que "hace X min" se vea realista.
 * Los pedidos vienen desordenados a propósito: ordenar es trabajo de la vista.
 */
export class PedidosApiPrueba extends PedidosApi {
  override pedidosActivos(): Observable<PedidoActivo[]> {
    return of(crearPedidosDePrueba(Date.now()));
  }
}

/** Fecha ISO de hace `minutos` minutos respecto a `ahora`. */
function haceMinutos(ahora: number, minutos: number): string {
  return new Date(ahora - minutos * 60_000).toISOString();
}

/** Pedidos activos de prueba del restaurante 1. */
export function crearPedidosDePrueba(ahora: number): PedidoActivo[] {
  return [
    {
      idPedido: 1042,
      fechaHora: haceMinutos(ahora, 25),
      numeroMesa: 3,
      comensales: 2,
      cliente: { cedula: '1-1234-0567', nombre: 'Laura Jiménez Mora' },
      chef: 'Carlos Solano',
      estado: 'EN_PREPARACION',
      platos: [
        {
          idPlato: 4,
          nombre: 'Casado',
          cantidad: 2,
          precio: 4500,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 12,
          nombre: 'Refresco natural',
          cantidad: 2,
          precio: 1200,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 15,
          nombre: 'Tres leches',
          cantidad: 1,
          precio: 2200,
          cantidadFacturada: 0,
          completado: false,
        },
      ],
    },
    {
      idPedido: 1038,
      fechaHora: haceMinutos(ahora, 95),
      numeroMesa: 7,
      comensales: 4,
      cliente: { cedula: '3-0456-0789', nombre: 'Andrés Quesada Rojas' },
      chef: 'María Fernández',
      estado: 'ENTREGADO',
      platos: [
        {
          idPlato: 5,
          nombre: 'Olla de carne',
          cantidad: 2,
          precio: 5200,
          cantidadFacturada: 2,
          completado: true,
        },
        {
          idPlato: 1,
          nombre: 'Arroz con pollo',
          cantidad: 2,
          precio: 4200,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 11,
          nombre: 'Café chorreado',
          cantidad: 4,
          precio: 1000,
          cantidadFacturada: 2,
          completado: true,
        },
      ],
    },
    {
      idPedido: 1045,
      fechaHora: haceMinutos(ahora, 3),
      numeroMesa: 1,
      comensales: 1,
      cliente: { cedula: '2-0789-0123', nombre: 'Sofía Vargas Castro' },
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [
        {
          idPlato: 3,
          nombre: 'Gallo pinto',
          cantidad: 1,
          precio: 3000,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 11,
          nombre: 'Café chorreado',
          cantidad: 1,
          precio: 1000,
          cantidadFacturada: 0,
          completado: false,
        },
      ],
    },
    {
      idPedido: 1040,
      fechaHora: haceMinutos(ahora, 60),
      numeroMesa: 5,
      comensales: 3,
      cliente: { cedula: '1-0987-0654', nombre: 'José Pablo Arias Solís' },
      chef: 'Carlos Solano',
      estado: 'LISTO',
      platos: [
        {
          idPlato: 6,
          nombre: 'Sopa de mondongo',
          cantidad: 1,
          precio: 4800,
          cantidadFacturada: 0,
          completado: true,
        },
        {
          idPlato: 2,
          nombre: 'Sopa de albóndigas',
          cantidad: 2,
          precio: 4600,
          cantidadFacturada: 0,
          completado: true,
        },
      ],
    },
    {
      idPedido: 1044,
      fechaHora: haceMinutos(ahora, 12),
      numeroMesa: 2,
      comensales: 2,
      cliente: { cedula: '4-0321-0987', nombre: 'Valeria Chaves Brenes' },
      chef: 'María Fernández',
      estado: 'EN_PREPARACION',
      platos: [
        {
          idPlato: 4,
          nombre: 'Casado',
          cantidad: 1,
          precio: 4500,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 1,
          nombre: 'Arroz con pollo',
          cantidad: 1,
          precio: 4200,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 13,
          nombre: 'Cerveza nacional',
          cantidad: 2,
          precio: 1800,
          cantidadFacturada: 0,
          completado: true,
        },
      ],
    },
    {
      idPedido: 1041,
      fechaHora: haceMinutos(ahora, 42),
      numeroMesa: 8,
      comensales: 6,
      cliente: { cedula: '1-1567-0234', nombre: 'Daniela Herrera Umaña' },
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [
        {
          idPlato: 3,
          nombre: 'Gallo pinto',
          cantidad: 3,
          precio: 3000,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 4,
          nombre: 'Casado',
          cantidad: 3,
          precio: 4500,
          cantidadFacturada: 0,
          completado: false,
        },
        {
          idPlato: 12,
          nombre: 'Refresco natural',
          cantidad: 6,
          precio: 1200,
          cantidadFacturada: 0,
          completado: false,
        },
      ],
    },
  ];
}
