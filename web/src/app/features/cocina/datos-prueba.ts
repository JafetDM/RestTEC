import { crearPedidosDePrueba } from '../restaurante/pedidos/datos-prueba';
import { ChefPedido, PedidoCocina } from './cocina.models';

/**
 * Datos de prueba de la Vista Chef (US08, AB#90).
 * Sprint 1: la vista se muestra con estos datos. En el Sprint 2 los reemplaza la API.
 *
 * Los pedidos se arman a partir de los del administrador del restaurante 1
 * (`restaurante/pedidos/datos-prueba.ts`): son los mismos que todavía no se han entregado,
 * con las mismas horas, mesas, chefs y platos. Así las dos vistas cuentan siempre la misma historia (D-58).
 * La tabla de la sección US08 de docu/DOCU.md explica qué caso muestra cada pedido.
 */

/** Chef de prueba que inicia sesión (`chef@resttec.test`, empleado 3 del restaurante 1). */
export const CHEF_SESION_PRUEBA: ChefPedido = { idEmpleado: 3, nombre: 'María Fernández' };

/** Otro chef del mismo restaurante. */
export const OTRO_CHEF_PRUEBA: ChefPedido = { idEmpleado: 4, nombre: 'Carlos Solano' };

/** Chefs del restaurante 1. Solo ellos pueden tomar pedidos en los datos de prueba. */
export const CHEFS_PRUEBA: readonly ChefPedido[] = [CHEF_SESION_PRUEBA, OTRO_CHEF_PRUEBA];

/**
 * Tiempo estimado de preparación (minutos) de cada plato del menú de prueba.
 * En el Sprint 2 lo calcula la API al generar el pedido, según los ingredientes del plato
 * y los pedidos que ya tiene el chef. Aquí se usa el tiempo base del plato.
 */
export const TIEMPO_ESTIMADO_PRUEBA: Readonly<Record<number, number>> = {
  1: 25, // Arroz con pollo
  2: 30, // Sopa de albóndigas
  3: 15, // Gallo pinto
  4: 20, // Casado
  5: 45, // Olla de carne
  6: 40, // Sopa de mondongo
  11: 5, // Café chorreado
  12: 5, // Refresco natural
  13: 2, // Cerveza nacional
  15: 5, // Tres leches
};

/** Chef de prueba a partir del nombre que guarda la vista del administrador. */
function chefPorNombre(nombre: string | null): ChefPedido | null {
  if (nombre === null) {
    return null;
  }
  const chef = CHEFS_PRUEBA.find((c) => c.nombre === nombre);
  if (!chef) {
    throw new Error(`El chef de prueba "${nombre}" no está en CHEFS_PRUEBA.`);
  }
  return { ...chef };
}

/** Tiempo estimado de un plato; falla al cargar los datos si alguien agrega un plato sin tiempo. */
function tiempoEstimado(idPlato: number): number {
  const minutos = TIEMPO_ESTIMADO_PRUEBA[idPlato];
  if (minutos === undefined) {
    throw new Error(`El plato ${idPlato} no tiene tiempo estimado en TIEMPO_ESTIMADO_PRUEBA.`);
  }
  return minutos;
}

/**
 * Pedidos de prueba de la cocina, con horas relativas a `ahora` para que los tiempos
 * se vean realistas. Devuelve objetos nuevos en cada llamada.
 */
export function crearPedidosCocinaDePrueba(ahora: number): PedidoCocina[] {
  return crearPedidosDePrueba(ahora)
    .filter((pedido) => pedido.estado !== 'ENTREGADO')
    .map((pedido) => ({
      idPedido: pedido.idPedido,
      fechaHora: pedido.fechaHora,
      numeroMesa: pedido.numeroMesa,
      comensales: pedido.comensales,
      chef: chefPorNombre(pedido.chef),
      estado: pedido.estado,
      platos: pedido.platos.map((plato) => ({
        idPlato: plato.idPlato,
        nombre: plato.nombre,
        cantidad: plato.cantidad,
        tiempoEstimado: tiempoEstimado(plato.idPlato),
        completado: plato.completado,
      })),
    }));
}
