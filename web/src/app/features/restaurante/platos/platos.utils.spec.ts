import { Plato } from './platos.models';
import { cantidadIngredientes, filtrarPlatos, normalizar, ordenarPlatos } from './platos.utils';

function plato(parcial: Partial<Plato> & Pick<Plato, 'idPlato' | 'nombre'>): Plato {
  return {
    descripcion: '',
    calorias: 100,
    tiempoPreparacion: 10,
    esPredeterminado: false,
    categorias: [{ idCategoria: 1, nombre: 'Desayunos' }],
    ingredientes: [{ idIngrediente: 1, nombre: 'Arroz' }],
    ...parcial,
  };
}

describe('platos.utils', () => {
  const gallo = plato({
    idPlato: 1,
    nombre: 'Gallo pinto',
    esPredeterminado: true,
    ingredientes: [
      { idIngrediente: 1, nombre: 'Arroz' },
      { idIngrediente: 2, nombre: 'Plátano maduro' },
    ],
  });
  const ensalada = plato({
    idPlato: 2,
    nombre: 'Ensalada de palmito',
    descripcion: 'Con aderezo de la casa',
    categorias: [{ idCategoria: 4, nombre: 'Ensaladas' }],
  });
  const almuerzo = plato({ idPlato: 3, nombre: 'Arroz con Pollo', esPredeterminado: true });

  it('cantidadIngredientes = número de ingredientes (atributo derivado)', () => {
    expect(cantidadIngredientes(gallo)).toBe(2);
  });

  it('normalizar quita tildes y mayúsculas', () => {
    expect(normalizar('  Plátano MADURO ')).toBe('platano maduro');
  });

  it('ordena con los predeterminados primero y luego por nombre', () => {
    expect(ordenarPlatos([ensalada, gallo, almuerzo]).map((p) => p.idPlato)).toEqual([3, 1, 2]);
  });

  it.each([
    ['gallo', [1]],
    ['PLATANO', [1]],
    ['aderezo', [2]],
    ['', [1, 2, 3]],
    ['no existe', []],
  ])('busca "%s" en nombre, descripción e ingredientes', (texto, esperados) => {
    expect(filtrarPlatos([gallo, ensalada, almuerzo], texto, null).map((p) => p.idPlato)).toEqual(esperados);
  });

  it('filtra por categoría y combina con la búsqueda', () => {
    expect(filtrarPlatos([gallo, ensalada, almuerzo], '', 4).map((p) => p.idPlato)).toEqual([2]);
    expect(filtrarPlatos([gallo, ensalada, almuerzo], 'gallo', 4)).toEqual([]);
  });
});
