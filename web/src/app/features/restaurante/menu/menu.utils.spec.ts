import { OpcionMenu } from './menu.models';
import { formatoColones, ganancia, ordenarMenu } from './menu.utils';

describe('menu.utils', () => {
  it('formatea colones sin decimales', () => {
    const texto = formatoColones(4200);
    expect(texto).toContain('₡');
    expect(texto.replace(/\D/g, '')).toBe('4200');
  });

  it('ganancia = precio − costo (puede ser negativa)', () => {
    expect(ganancia({ costo: 1800, precio: 4200 })).toBe(2400);
    expect(ganancia({ costo: 3000, precio: 2500 })).toBe(-500);
  });

  it('ordena con los predeterminados primero y luego por nombre', () => {
    const opcion = (idPlato: number, nombre: string, esPredeterminado: boolean): OpcionMenu => ({
      idPlato,
      nombre,
      esPredeterminado,
      categorias: [],
      costo: 0,
      precio: 1,
    });
    const ordenadas = ordenarMenu([
      opcion(1, 'Chifrijo', false),
      opcion(2, 'Casado', true),
      opcion(3, 'Arroz', false),
    ]);
    expect(ordenadas.map((o) => o.idPlato)).toEqual([2, 3, 1]);
  });
});
