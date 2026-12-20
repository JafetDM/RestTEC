import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ChefPedido, PedidoCocina } from './cocina.models';
import { esActivoEnCocina } from './cocina.utils';
import { CHEFS_PRUEBA, crearPedidosCocinaDePrueba } from './datos-prueba';

/**
 * Error de negocio de la cocina (por ejemplo, un pedido que ya tomó otro chef).
 * Su mensaje está pensado para mostrarse tal cual al usuario.
 */
export class ErrorCocina extends Error {
  override readonly name = 'ErrorCocina';
}

/**
 * Puerto de acceso a los pedidos de la cocina del restaurante del chef autenticado.
 * Mismo patrón que PedidosApi (D-36): la vista depende de esta abstracción y en el Sprint 2
 * solo se cambia `useFactory` por la implementación que llama a la API C# .NET.
 * El restaurante y el chef no se envían desde la web: los determina la sesión (en el Sprint 2, el token).
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => {
    const auth = inject(AuthService);
    return new CocinaApiPrueba(() => auth.usuario()?.idEmpleado ?? null);
  },
})
export abstract class CocinaApi {
  /** Pedidos activos (sin entregar) del restaurante, asignados o no, en cualquier orden. */
  abstract pedidosActivos(): Observable<PedidoCocina[]>;

  /**
   * El chef de la sesión toma un pedido sin asignar (relación PREPARA) y empieza a prepararlo.
   * Devuelve el pedido ya asignado. Falla con ErrorCocina si el pedido no existe,
   * ya se entregó o ya lo tomó otro chef.
   */
  abstract tomarPedido(idPedido: number): Observable<PedidoCocina>;

  /**
   * El chef confirma que un plato de uno de sus pedidos está listo (INCLUYE.Completado).
   * Cuando todos los platos del pedido están listos, el pedido pasa a "Listo".
   * Devuelve el pedido actualizado. Falla con ErrorCocina si el pedido no es del chef
   * o el plato ya estaba listo.
   */
  abstract completarPlato(idPedido: number, idPlato: number): Observable<PedidoCocina>;
}

/**
 * Implementación con los datos de prueba de `datos-prueba.ts`.
 * Guarda el estado mientras la página esté abierta; al recargar vuelve al estado inicial.
 */
export class CocinaApiPrueba extends CocinaApi {
  private readonly pedidos = crearPedidosCocinaDePrueba(Date.now());

  /** @param idChefSesion devuelve el empleado de la sesión (o `null` si no hay sesión). */
  constructor(private readonly idChefSesion: () => number | null = () => null) {
    super();
  }

  override pedidosActivos(): Observable<PedidoCocina[]> {
    return defer(() => of(this.pedidos.filter(esActivoEnCocina).map(copiar)));
  }

  override tomarPedido(idPedido: number): Observable<PedidoCocina> {
    return defer(() => {
      const chef = this.chefDeLaSesion();
      const pedido = this.pedidos.find((p) => p.idPedido === idPedido);
      if (!pedido || !esActivoEnCocina(pedido)) {
        throw new ErrorCocina(`El pedido #${idPedido} ya no está activo.`);
      }
      if (pedido.chef !== null) {
        throw new ErrorCocina(
          pedido.chef.idEmpleado === chef.idEmpleado
            ? `El pedido #${idPedido} ya es tuyo.`
            : `${pedido.chef.nombre} ya tomó el pedido #${idPedido}.`,
        );
      }
      pedido.chef = chef;
      pedido.estado = 'EN_PREPARACION';
      return of(copiar(pedido));
    });
  }

  override completarPlato(idPedido: number, idPlato: number): Observable<PedidoCocina> {
    return defer(() => {
      const chef = this.chefDeLaSesion();
      const pedido = this.pedidos.find((p) => p.idPedido === idPedido);
      if (!pedido || !esActivoEnCocina(pedido)) {
        throw new ErrorCocina(`El pedido #${idPedido} ya no está activo.`);
      }
      if (pedido.chef?.idEmpleado !== chef.idEmpleado) {
        throw new ErrorCocina(`El pedido #${idPedido} no está asignado a ti.`);
      }
      const plato = pedido.platos.find((p) => p.idPlato === idPlato);
      if (!plato) {
        throw new ErrorCocina(`Ese plato no está en el pedido #${idPedido}.`);
      }
      if (plato.completado) {
        throw new ErrorCocina(`${plato.nombre} ya estaba marcado como listo.`);
      }
      plato.completado = true;
      if (pedido.platos.every((p) => p.completado)) {
        pedido.estado = 'LISTO';
      }
      return of(copiar(pedido));
    });
  }

  /** Chef que tiene la sesión abierta. En el Sprint 2 la API lo saca del token. */
  private chefDeLaSesion(): ChefPedido {
    const id = this.idChefSesion();
    const chef = CHEFS_PRUEBA.find((c) => c.idEmpleado === id);
    if (!chef) {
      throw new ErrorCocina('Tu sesión no corresponde a un chef de este restaurante.');
    }
    return { ...chef };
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
