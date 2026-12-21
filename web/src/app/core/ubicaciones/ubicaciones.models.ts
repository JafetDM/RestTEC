/** Catálogo PROVINCIA del modelo conceptual v3. */
export interface Provincia {
  idProvincia: number;
  nombre: string;
}

/** Catálogo CANTÓN del modelo conceptual v3 (pertenece a una provincia). */
export interface Canton {
  idCanton: number;
  idProvincia: number;
  nombre: string;
}

/** Catálogo DISTRITO del modelo conceptual v3 (pertenece a un cantón). */
export interface Distrito {
  idDistrito: number;
  idCanton: number;
  nombre: string;
}

/** Entidad UBICACIÓN resuelta con los nombres de provincia, cantón y distrito. */
export interface Ubicacion {
  idProvincia: number;
  provincia: string;
  idCanton: number;
  canton: string;
  idDistrito: number;
  distrito: string;
}
