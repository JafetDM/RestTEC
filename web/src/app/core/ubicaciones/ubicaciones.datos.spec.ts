import {
  CANTONES_CR,
  DISTRITOS_CR,
  PROVINCIAS_CR,
  cantonesDeProvincia,
  distritosDeCanton,
  formatearUbicacion,
  resolverUbicacion,
} from './ubicaciones.datos';

describe('ubicaciones.datos', () => {
  it('incluye las 7 provincias de Costa Rica y cada una tiene cantones y distritos', () => {
    expect(PROVINCIAS_CR).toHaveLength(7);

    for (const provincia of PROVINCIAS_CR) {
      const cantones = cantonesDeProvincia(provincia.idProvincia);
      expect(cantones.length).toBeGreaterThan(0);

      for (const canton of cantones) {
        const distritos = distritosDeCanton(canton.idCanton);
        expect(distritos.length).toBeGreaterThan(0);
      }
    }
  });

  it('mantiene integridad referencial en cantones y distritos', () => {
    const idsProvincias = new Set(PROVINCIAS_CR.map((p) => p.idProvincia));
    const idsCantones = new Set(CANTONES_CR.map((c) => c.idCanton));

    for (const canton of CANTONES_CR) {
      expect(idsProvincias.has(canton.idProvincia)).toBe(true);
    }
    for (const distrito of DISTRITOS_CR) {
      expect(idsCantones.has(distrito.idCanton)).toBe(true);
    }
  });

  it('resuelve y formatea una ubicación válida y rechaza jerarquías inconsistentes', () => {
    const cartago = resolverUbicacion(3, 301, 30101);
    expect(cartago).not.toBeNull();
    expect(formatearUbicacion(cartago!)).toBe('Cartago, Cartago, Oriental');

    // Cantón de Cartago combinado con provincia de San José
    expect(resolverUbicacion(1, 301, 30101)).toBeNull();
    // Distrito de Cartago combinado con cantón de San José
    expect(resolverUbicacion(1, 101, 30101)).toBeNull();
  });
});
