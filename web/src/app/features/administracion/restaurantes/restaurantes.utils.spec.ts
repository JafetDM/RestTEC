import {
  capacidadEnMesas,
  esTelefonoValido,
  mesasOcupadas,
  normalizarTexto,
  ordenarMesas,
  soloDigitosTelefono,
} from './restaurantes.utils';

describe('restaurantes.utils', () => {
  it('normaliza textos quitando tildes, espacios y mayúsculas', () => {
    expect(normalizarTexto('  RestTEC San José  ')).toBe('resttec san jose');
    expect(normalizarTexto('Paraíso')).toBe('paraiso');
  });

  it('valida formatos de teléfono y extrae dígitos', () => {
    expect(esTelefonoValido('2551-0000')).toBe(true);
    expect(esTelefonoValido('+506 8812 3456')).toBe(true);
    expect(esTelefonoValido('1234')).toBe(false);
    expect(esTelefonoValido('2551-abcd')).toBe(false);
    expect(soloDigitosTelefono('2551-0000')).toBe('25510000');
  });

  it('calcula capacidad en mesas, ocupadas y ordena mesas por número sin mutar', () => {
    const mesas = [
      { numero: 5, capacidad: 6, ocupado: true },
      { numero: 1, capacidad: 2, ocupado: false },
      { numero: 3, capacidad: 4, ocupado: true },
    ];

    expect(capacidadEnMesas(mesas)).toBe(12);
    expect(mesasOcupadas(mesas)).toBe(2);
    expect(ordenarMesas(mesas).map((m) => m.numero)).toEqual([1, 3, 5]);
    expect(mesas.map((m) => m.numero)).toEqual([5, 1, 3]);
  });
});
