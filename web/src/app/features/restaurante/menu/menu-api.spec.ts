import { firstValueFrom } from 'rxjs';
import { PlatosApiPrueba } from '../platos/platos-api';
import { ErrorMenu, MenuApiPrueba } from './menu-api';

describe('MenuApiPrueba', () => {
  let platos: PlatosApiPrueba;
  let api: MenuApiPrueba;

  beforeEach(() => {
    platos = new PlatosApiPrueba();
    api = new MenuApiPrueba(platos);
  });

  const ids = async () =>
    (await firstValueFrom(api.menu())).map((o) => o.idPlato).sort((a, b) => a - b);
  const disponibles = async () =>
    (await firstValueFrom(api.platosDisponibles())).map((p) => p.idPlato);

  it('el menú incluye los 6 predeterminados y los platos propios con su costo y precio', async () => {
    expect(await ids()).toEqual([1, 2, 3, 4, 5, 6, 8, 10]);
    const casado = (await firstValueFrom(api.menu())).find((o) => o.idPlato === 4)!;
    expect(casado).toMatchObject({
      nombre: 'Casado',
      esPredeterminado: true,
      costo: 2200,
      precio: 4800,
    });
  });

  it('los disponibles son los platos del catálogo que no están en el menú', async () => {
    expect(await disponibles()).toEqual([7, 9]);
  });

  it('un plato creado en el catálogo aparece como disponible', async () => {
    const nuevo = await firstValueFrom(
      platos.crear({
        nombre: 'Arroz con camarones',
        descripcion: 'Arroz con camarones.',
        calorias: 600,
        tiempoPreparacion: 20,
        idsCategorias: [2],
        idsIngredientes: [1],
      }),
    );
    expect(await disponibles()).toContain(nuevo.idPlato);
  });

  it('agrega un plato al menú y deja de estar disponible', async () => {
    const opcion = await firstValueFrom(api.agregar(7, { costo: 900, precio: 2500 }));
    expect(opcion).toMatchObject({
      idPlato: 7,
      nombre: 'Ensalada de palmito',
      costo: 900,
      precio: 2500,
    });
    expect(await ids()).toContain(7);
    expect(await disponibles()).not.toContain(7);
  });

  it('rechaza agregar un plato que ya está en el menú', async () => {
    await expect(firstValueFrom(api.agregar(8, { costo: 1, precio: 2 }))).rejects.toThrow(
      'ya está en el menú',
    );
  });

  it.each([
    [{ costo: -1, precio: 100 }],
    [{ costo: 100, precio: 0 }],
    [{ costo: 10.5, precio: 100 }],
    [{ costo: 100, precio: 1_000_001 }],
  ])('rechaza montos inválidos %o', async (montos) => {
    await expect(firstValueFrom(api.agregar(7, montos))).rejects.toThrow(ErrorMenu);
    expect(await ids()).not.toContain(7);
  });

  it('permite vender por debajo del costo (la vista lo marca, no lo bloquea)', async () => {
    await expect(
      firstValueFrom(api.agregar(7, { costo: 3000, precio: 2500 })),
    ).resolves.toBeDefined();
  });

  it('actualiza el costo y el precio, también de un predeterminado', async () => {
    const opcion = await firstValueFrom(api.actualizar(3, { costo: 1300, precio: 3500 }));
    expect(opcion).toMatchObject({ idPlato: 3, costo: 1300, precio: 3500 });
  });

  it('rechaza actualizar un plato que no está en el menú', async () => {
    await expect(firstValueFrom(api.actualizar(7, { costo: 1, precio: 2 }))).rejects.toThrow(
      'no está en el menú',
    );
  });

  it('quita un plato propio y vuelve a estar disponible', async () => {
    await firstValueFrom(api.quitar(8));
    expect(await ids()).not.toContain(8);
    expect(await disponibles()).toContain(8);
  });

  it('quita un predeterminado del menú sin eliminarlo del catálogo, y se puede volver a agregar (D-31)', async () => {
    await firstValueFrom(api.quitar(1));
    expect(await ids()).not.toContain(1);
    expect(await disponibles()).toContain(1);
    const catalogo = await firstValueFrom(platos.platos());
    expect(catalogo.find((p) => p.idPlato === 1)).toMatchObject({
      nombre: 'Arroz con Pollo',
      esPredeterminado: true,
    });

    await firstValueFrom(api.agregar(1, { costo: 1900, precio: 4300 }));
    expect(await ids()).toContain(1);
  });

  it('un predeterminado quitado no vuelve solo al menú', async () => {
    await firstValueFrom(api.quitar(2));
    await firstValueFrom(api.menu());
    expect(await ids()).not.toContain(2);
  });

  it('si un plato se elimina del catálogo, desaparece del menú', async () => {
    await firstValueFrom(platos.eliminar(8));
    expect(await ids()).not.toContain(8);
    await expect(firstValueFrom(api.actualizar(8, { costo: 1, precio: 2 }))).rejects.toThrow(
      'ya no existe',
    );
  });
});
