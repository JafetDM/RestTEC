import { firstValueFrom } from 'rxjs';
import { ErrorPlatos, PlatosApiPrueba } from './platos-api';
import { DatosPlato } from './platos.models';

describe('PlatosApiPrueba', () => {
  let api: PlatosApiPrueba;

  beforeEach(() => (api = new PlatosApiPrueba()));

  it('incluye los 6 platos predeterminados del enunciado', async () => {
    const predeterminados = (await firstValueFrom(api.platos()))
      .filter((p) => p.esPredeterminado)
      .map((p) => p.nombre);
    expect(predeterminados.sort()).toEqual(
      ['Arroz con Pollo', 'Casado', 'Gallo pinto', 'Olla de carne', 'Sopa de Mondongo', 'Sopa de albóndigas'].sort(),
    );
  });

  it('todo plato tiene al menos una categoría y un ingrediente (participación total)', async () => {
    for (const plato of await firstValueFrom(api.platos())) {
      expect(plato.categorias.length, plato.nombre).toBeGreaterThan(0);
      expect(plato.ingredientes.length, plato.nombre).toBeGreaterThan(0);
    }
  });

  it('ofrece las 11 categorías por defecto', async () => {
    const nombres = (await firstValueFrom(api.categorias())).map((c) => c.nombre);
    expect(nombres).toEqual([
      'Desayunos', 'Almuerzos', 'Cenas', 'Ensaladas', 'Postres', 'Café',
      'Cerveza', 'Vino', 'Licor', 'Panadería', 'Aperitivos',
    ]);
  });

  it('elimina un plato que no es predeterminado', async () => {
    await firstValueFrom(api.eliminar(7));
    const ids = (await firstValueFrom(api.platos())).map((p) => p.idPlato);
    expect(ids).not.toContain(7);
  });

  it('rechaza eliminar un plato predeterminado y no lo borra', async () => {
    await expect(firstValueFrom(api.eliminar(1))).rejects.toThrow(ErrorPlatos);
    await expect(firstValueFrom(api.eliminar(1))).rejects.toThrow('no se puede eliminar');
    expect((await firstValueFrom(api.platos())).some((p) => p.idPlato === 1)).toBe(true);
  });

  it('rechaza eliminar un plato que no existe', async () => {
    await expect(firstValueFrom(api.eliminar(999))).rejects.toThrow(ErrorPlatos);
  });

  it('devuelve copias: modificar el resultado no altera el catálogo', async () => {
    const [primero] = await firstValueFrom(api.platos());
    primero.nombre = 'Cambiado';
    primero.categorias.length = 0;
    const [otraVez] = await firstValueFrom(api.platos());
    expect(otraVez.nombre).not.toBe('Cambiado');
    expect(otraVez.categorias.length).toBeGreaterThan(0);
  });

  describe('crear y actualizar', () => {
    const datos = (cambios: Partial<DatosPlato> = {}): DatosPlato => ({
      nombre: 'Arroz con camarones',
      descripcion: 'Arroz con camarones y papas tostadas.',
      calorias: 650,
      tiempoPreparacion: 25,
      idsCategorias: [2],
      idsIngredientes: [1, 4],
      ...cambios,
    });

    it('crea un plato no predeterminado con un id nuevo', async () => {
      const plato = await firstValueFrom(api.crear(datos({ nombre: '  Arroz con camarones  ' })));
      expect(plato.idPlato).toBe(11);
      expect(plato.nombre).toBe('Arroz con camarones');
      expect(plato.esPredeterminado).toBe(false);
      expect(plato.categorias.map((c) => c.nombre)).toEqual(['Almuerzos']);
      expect(plato.ingredientes.map((i) => i.nombre)).toEqual(['Arroz', 'Papas tostadas']);
      expect((await firstValueFrom(api.platos())).length).toBe(11);
    });

    it.each([
      ['nombre repetido (sin importar tildes ni mayúsculas)', { nombre: 'CAFE CHORREADO' }, 'Ya existe un plato'],
      ['sin categorías', { idsCategorias: [] }, 'al menos una categoría'],
      ['categoría inexistente', { idsCategorias: [99] }, 'al menos una categoría'],
      ['sin ingredientes', { idsIngredientes: [] }, 'al menos un ingrediente'],
      ['calorías con decimales', { calorias: 10.5 }, 'calorías'],
      ['tiempo en cero', { tiempoPreparacion: 0 }, 'tiempo'],
      ['nombre vacío', { nombre: '   ' }, 'obligatorios'],
    ])('rechaza crear con %s', async (_caso, cambios, mensaje) => {
      await expect(firstValueFrom(api.crear(datos(cambios)))).rejects.toThrow(mensaje);
      expect((await firstValueFrom(api.platos())).length).toBe(10);
    });

    it('actualiza un plato y conserva su id', async () => {
      const plato = await firstValueFrom(api.actualizar(8, datos({ nombre: 'Chifrijo especial' })));
      expect(plato.idPlato).toBe(8);
      expect((await firstValueFrom(api.plato(8))).nombre).toBe('Chifrijo especial');
    });

    it('al actualizar puede conservar su propio nombre', async () => {
      await expect(firstValueFrom(api.actualizar(8, datos({ nombre: 'Chifrijo' })))).resolves.toBeDefined();
    });

    it('un predeterminado se puede editar, pero no cambiar de nombre', async () => {
      const editado = await firstValueFrom(api.actualizar(3, datos({ nombre: 'Gallo pinto', calorias: 700 })));
      expect(editado.calorias).toBe(700);
      expect(editado.esPredeterminado).toBe(true);
      await expect(firstValueFrom(api.actualizar(3, datos({ nombre: 'Pinto' })))).rejects.toThrow(
        'no se puede cambiar',
      );
    });

    it('rechaza actualizar un plato que no existe', async () => {
      await expect(firstValueFrom(api.actualizar(999, datos()))).rejects.toThrow(ErrorPlatos);
    });
  });
});
