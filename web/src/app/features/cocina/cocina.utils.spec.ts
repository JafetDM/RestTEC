import { PedidoCocina } from './cocina.models';
import {
  agruparPorChef,
  esActivoEnCocina,
  textoRestante,
  tiempoPlato,
  unidadesPedido,
} from './cocina.utils';
import { CHEF_SESION_PRUEBA, OTRO_CHEF_PRUEBA, crearPedidosCocinaDePrueba } from './datos-prueba';

/** Pedido mínimo para las pruebas. */
function pedido(
  idPedido: number,
  minutosAtras: number,
  chef: PedidoCocina['chef'],
  estado: PedidoCocina['estado'] = 'EN_PREPARACION',
): PedidoCocina {
  return {
    idPedido,
    fechaHora: new Date(Date.UTC(2026, 11, 18, 20, 0) - minutosAtras * 60_000).toISOString(),
    numeroMesa: idPedido % 10,
    comensales: 2,
    chef,
    estado,
    platos: [{ idPlato: 4, nombre: 'Casado', cantidad: 2, tiempoEstimado: 20, completado: false }],
  };
}

const ana = { idEmpleado: 10, nombre: 'Ana Mora' };
const beto = { idEmpleado: 11, nombre: 'Alberto Vargas' };
const yo = { idEmpleado: 3, nombre: 'María Fernández' };

describe('cocina.utils', () => {
  describe('esActivoEnCocina', () => {
    it('considera activos los pedidos que todavía no se han entregado', () => {
      expect(esActivoEnCocina(pedido(1, 0, null, 'NO_REALIZADO'))).toBe(true);
      expect(esActivoEnCocina(pedido(1, 0, yo, 'EN_PREPARACION'))).toBe(true);
      expect(esActivoEnCocina(pedido(1, 0, yo, 'LISTO'))).toBe(true);
      expect(esActivoEnCocina(pedido(1, 0, yo, 'ENTREGADO'))).toBe(false);
    });
  });

  describe('agruparPorChef', () => {
    it('pone primero los sin asignar, luego los míos y luego los otros chefs por nombre', () => {
      const grupos = agruparPorChef(
        [pedido(1, 5, ana), pedido(2, 5, null), pedido(3, 5, yo), pedido(4, 5, beto)],
        yo.idEmpleado,
      );
      expect(grupos.map((g) => g.titulo)).toEqual([
        'Sin asignar',
        'Mis pedidos',
        'Alberto Vargas',
        'Ana Mora',
      ]);
      expect(grupos.map((g) => g.tipo)).toEqual(['SIN_ASIGNAR', 'MIOS', 'OTRO_CHEF', 'OTRO_CHEF']);
    });

    it('ordena cada grupo del primero al último solicitado y desempata por número', () => {
      const grupos = agruparPorChef(
        [pedido(7, 5, null), pedido(5, 30, null), pedido(6, 5, null)],
        yo.idEmpleado,
      );
      expect(grupos[0].pedidos.map((p) => p.idPedido)).toEqual([5, 6, 7]);
    });

    it('siempre muestra los grupos "Sin asignar" y "Mis pedidos", aunque estén vacíos', () => {
      const grupos = agruparPorChef([pedido(1, 5, ana)], yo.idEmpleado);
      expect(grupos.map((g) => [g.titulo, g.pedidos.length])).toEqual([
        ['Sin asignar', 0],
        ['Mis pedidos', 0],
        ['Ana Mora', 1],
      ]);
    });

    it('junta en un solo grupo todos los pedidos de un mismo chef', () => {
      const grupos = agruparPorChef([pedido(1, 5, ana), pedido(2, 9, { ...ana })], yo.idEmpleado);
      expect(grupos).toHaveLength(3);
      expect(grupos[2].pedidos.map((p) => p.idPedido)).toEqual([2, 1]);
    });

    it('deja fuera los pedidos entregados', () => {
      const grupos = agruparPorChef([pedido(1, 5, yo, 'ENTREGADO')], yo.idEmpleado);
      expect(grupos.every((g) => g.pedidos.length === 0)).toBe(true);
    });

    it('sin sesión de chef, ningún pedido cae en "Mis pedidos"', () => {
      const grupos = agruparPorChef([pedido(1, 5, yo)], null);
      expect(grupos[1].pedidos).toEqual([]);
      expect(grupos[2].titulo).toBe('María Fernández');
    });

    it('no modifica el arreglo original', () => {
      const lista = [pedido(2, 1, null), pedido(1, 30, null)];
      agruparPorChef(lista, yo.idEmpleado);
      expect(lista.map((p) => p.idPedido)).toEqual([2, 1]);
    });
  });

  it('unidadesPedido suma las cantidades de todos los platos', () => {
    const p = pedido(1, 0, null);
    p.platos.push({
      idPlato: 11,
      nombre: 'Café',
      cantidad: 3,
      tiempoEstimado: 5,
      completado: false,
    });
    expect(unidadesPedido(p)).toBe(5);
  });

  it('con los datos de prueba, la chef de la sesión ve sus dos pedidos y Carlos el suyo', () => {
    const grupos = agruparPorChef(
      crearPedidosCocinaDePrueba(Date.now()),
      CHEF_SESION_PRUEBA.idEmpleado,
    );
    expect(grupos.map((g) => [g.titulo, g.pedidos.map((p) => p.idPedido)])).toEqual([
      ['Sin asignar', [1041, 1045]],
      ['Mis pedidos', [1043, 1044]],
      [OTRO_CHEF_PRUEBA.nombre, [1042]],
    ]);
  });

  describe('tiempoPlato (AB#89)', () => {
    const inicio = Date.UTC(2026, 11, 19, 18, 0);
    const pedidoBase = (): PedidoCocina => ({
      ...pedido(1, 0, yo),
      fechaHora: new Date(inicio).toISOString(),
    });
    const casado = {
      idPlato: 4,
      nombre: 'Casado',
      cantidad: 1,
      tiempoEstimado: 20,
      completado: false,
    };

    it('la hora estimada de fin es la hora del pedido más el tiempo estimado', () => {
      const t = tiempoPlato(pedidoBase(), casado, inicio);
      expect(t?.horaFin).toBe(new Date(inicio + 20 * 60_000).toISOString());
    });

    it('calcula los minutos restantes y el porcentaje del tiempo que ya pasó', () => {
      expect(tiempoPlato(pedidoBase(), casado, inicio)).toMatchObject({
        minutosRestantes: 20,
        porcentaje: 0,
        vencido: false,
      });
      expect(tiempoPlato(pedidoBase(), casado, inicio + 5 * 60_000)).toMatchObject({
        minutosRestantes: 15,
        porcentaje: 25,
        vencido: false,
      });
      // A los 4 min 30 s todavía faltan 16 min (se redondea hacia arriba).
      expect(tiempoPlato(pedidoBase(), casado, inicio + 270_000)?.minutosRestantes).toBe(16);
    });

    it('al cumplirse el tiempo queda vencido, al 100 % y con minutos negativos después', () => {
      expect(tiempoPlato(pedidoBase(), casado, inicio + 20 * 60_000)).toMatchObject({
        minutosRestantes: 0,
        porcentaje: 100,
        vencido: true,
      });
      expect(tiempoPlato(pedidoBase(), casado, inicio + 27 * 60_000)).toMatchObject({
        minutosRestantes: -7,
        porcentaje: 100,
        vencido: true,
      });
    });

    it('si el reloj del equipo va atrasado respecto al pedido, el porcentaje no baja de 0', () => {
      expect(tiempoPlato(pedidoBase(), casado, inicio - 60_000)?.porcentaje).toBe(0);
    });

    it('un plato sin tiempo estimado se considera cumplido de inmediato', () => {
      expect(tiempoPlato(pedidoBase(), { ...casado, tiempoEstimado: 0 }, inicio)).toMatchObject({
        porcentaje: 100,
        vencido: true,
      });
    });

    it('devuelve null si la fecha del pedido no es válida', () => {
      expect(tiempoPlato({ ...pedidoBase(), fechaHora: 'no es fecha' }, casado, inicio)).toBeNull();
    });
  });

  it('textoRestante describe cuánto falta o hace cuánto se cumplió el tiempo', () => {
    expect(textoRestante(12)).toBe('Faltan 12 min');
    expect(textoRestante(1)).toBe('Falta 1 min');
    expect(textoRestante(0)).toBe('Tiempo cumplido');
    expect(textoRestante(-0)).toBe('Tiempo cumplido');
    expect(textoRestante(-4)).toBe('Tiempo cumplido hace 4 min');
  });
});
