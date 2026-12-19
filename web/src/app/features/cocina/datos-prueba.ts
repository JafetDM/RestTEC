import { ChefPedido, PedidoCocina, PlatoCocina } from './cocina.models';

/**
 * Datos de prueba de la Vista Chef (US08).
 * Sprint 1: la vista se muestra con estos datos. En el Sprint 2 los reemplaza la API.
 *
 * Son los mismos pedidos sin entregar que ve el administrador del restaurante 1
 * (números, mesas, chefs y platos), para que las dos vistas cuenten la misma historia.
 */

/** Chef de prueba que inicia sesión (`chef@resttec.test`, empleado 3 del restaurante 1). */
export const CHEF_SESION_PRUEBA: ChefPedido = { idEmpleado: 3, nombre: 'María Fernández' };

/** Otro chef del mismo restaurante. */
export const OTRO_CHEF_PRUEBA: ChefPedido = { idEmpleado: 4, nombre: 'Carlos Solano' };

/** Chefs del restaurante 1. Solo ellos pueden tomar pedidos en los datos de prueba. */
export const CHEFS_PRUEBA: readonly ChefPedido[] = [CHEF_SESION_PRUEBA, OTRO_CHEF_PRUEBA];

/**
 * Nombre y tiempo de preparación base (minutos) de cada plato del menú de prueba.
 * Los ids coinciden con los del menú de la vista del restaurante.
 */
const PLATOS_COCINA: Readonly<Record<number, { nombre: string; tiempo: number }>> = {
  1: { nombre: 'Arroz con pollo', tiempo: 25 },
  2: { nombre: 'Sopa de albóndigas', tiempo: 30 },
  3: { nombre: 'Gallo pinto', tiempo: 15 },
  4: { nombre: 'Casado', tiempo: 20 },
  5: { nombre: 'Olla de carne', tiempo: 45 },
  6: { nombre: 'Sopa de mondongo', tiempo: 40 },
  11: { nombre: 'Café chorreado', tiempo: 5 },
  12: { nombre: 'Refresco natural', tiempo: 5 },
  13: { nombre: 'Cerveza nacional', tiempo: 2 },
  15: { nombre: 'Tres leches', tiempo: 5 },
};

/** Arma un plato del pedido con su nombre y tiempo estimado. */
function plato(idPlato: number, cantidad: number, completado: boolean): PlatoCocina {
  const base = PLATOS_COCINA[idPlato];
  return { idPlato, nombre: base.nombre, cantidad, tiempoEstimado: base.tiempo, completado };
}

/** Fecha ISO de hace `minutos` minutos. */
function haceMinutos(ahora: number, minutos: number): string {
  return new Date(ahora - minutos * 60_000).toISOString();
}

/**
 * Pedidos de prueba de la cocina, con horas relativas a `ahora` para que el tiempo
 * transcurrido se vea realista. Devuelve objetos nuevos en cada llamada.
 */
export function crearPedidosCocinaDePrueba(ahora: number): PedidoCocina[] {
  return [
    {
      idPedido: 1042,
      fechaHora: haceMinutos(ahora, 25),
      numeroMesa: 3,
      comensales: 2,
      chef: { ...OTRO_CHEF_PRUEBA },
      estado: 'EN_PREPARACION',
      platos: [plato(4, 2, true), plato(12, 2, true), plato(15, 1, false)],
    },
    {
      idPedido: 1045,
      fechaHora: haceMinutos(ahora, 3),
      numeroMesa: 1,
      comensales: 1,
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [plato(3, 1, false), plato(11, 1, false)],
    },
    {
      idPedido: 1044,
      fechaHora: haceMinutos(ahora, 12),
      numeroMesa: 2,
      comensales: 2,
      chef: { ...CHEF_SESION_PRUEBA },
      estado: 'EN_PREPARACION',
      platos: [plato(4, 1, false), plato(1, 1, false), plato(13, 2, true)],
    },
    {
      idPedido: 1043,
      fechaHora: haceMinutos(ahora, 18),
      numeroMesa: 4,
      comensales: 2,
      chef: { ...CHEF_SESION_PRUEBA },
      estado: 'LISTO',
      platos: [plato(2, 1, true), plato(3, 1, true), plato(11, 2, true)],
    },
    {
      idPedido: 1041,
      fechaHora: haceMinutos(ahora, 42),
      numeroMesa: 8,
      comensales: 6,
      chef: null,
      estado: 'NO_REALIZADO',
      platos: [plato(3, 3, false), plato(4, 3, false), plato(12, 6, false)],
    },
  ];
}
