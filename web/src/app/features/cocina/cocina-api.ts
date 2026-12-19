import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { PedidoCocina } from './cocina.models';
import { esActivoEnCocina } from './cocina.utils';
import { crearPedidosCocinaDePrueba } from './datos-prueba';

/**
 * Puerto de acceso a los pedidos de la cocina del restaurante del chef autenticado.
 * Mismo patrón que PedidosApi (D-36): la vista depende de esta abstracción y en el Sprint 2
 * solo se cambia `useFactory` por la implementación que llama a la API C# .NET.
 * El restaurante no se envía desde la web: lo determina la sesión (en el Sprint 2, el token).
 */
@Injectable({ providedIn: 'root', useFactory: () => new CocinaApiPrueba() })
export abstract class CocinaApi {
  /** Pedidos activos (sin entregar) del restaurante, asignados o no, en cualquier orden. */
  abstract pedidosActivos(): Observable<PedidoCocina[]>;
}

/**
 * Implementación con los datos de prueba de `datos-prueba.ts`.
 * Guarda el estado mientras la página esté abierta; al recargar vuelve al estado inicial.
 */
export class CocinaApiPrueba extends CocinaApi {
  private readonly pedidos = crearPedidosCocinaDePrueba(Date.now());

  override pedidosActivos(): Observable<PedidoCocina[]> {
    return of(this.pedidos.filter(esActivoEnCocina).map(copiar));
  }
}

/** Copia profunda para que la vista nunca modifique el estado interno por accidente. */
function copiar(pedido: PedidoCocina): PedidoCocina {
  return {
    ...pedido,
    chef: pedido.chef ? { ...pedido.chef } : null,
    platos: pedido.platos.map((plato) => ({ ...plato })),
  };
}
