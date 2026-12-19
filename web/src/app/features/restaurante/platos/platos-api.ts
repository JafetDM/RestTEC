import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  CATEGORIAS_POR_DEFECTO,
  INGREDIENTES_PRUEBA,
  crearPlatosDePrueba,
} from './platos.datos-prueba';
import { Categoria, DatosPlato, Ingrediente, Plato } from './platos.models';
import { normalizar } from './platos.utils';

/** Error de negocio con un mensaje que se puede mostrar tal cual al usuario. */
export class ErrorPlatos extends Error {
  override readonly name = 'ErrorPlatos';
}

/**
 * Puerto de acceso al catálogo de platos del restaurante (US06).
 * Igual que AuthApi y PedidosApi: la vista depende de esta abstracción y no del transporte HTTP,
 * así en el Sprint 2 solo se cambia `useFactory` por la implementación que llama a la API C# .NET.
 * Se registra aquí (y no en app.config.ts) para que los datos de prueba solo se carguen
 * al entrar a la vista de platos y no aumenten el paquete inicial (D-13).
 */
@Injectable({ providedIn: 'root', useFactory: () => new PlatosApiPrueba() })
export abstract class PlatosApi {
  /** Todos los platos del catálogo, en cualquier orden. */
  abstract platos(): Observable<Plato[]>;

  /** Un plato. Falla con ErrorPlatos si no existe. */
  abstract plato(idPlato: number): Observable<Plato>;

  /** Categorías disponibles para clasificar platos. */
  abstract categorias(): Observable<Categoria[]>;

  /** Ingredientes disponibles para armar platos. */
  abstract ingredientes(): Observable<Ingrediente[]>;

  /** Crea un plato (nunca predeterminado). Falla con ErrorPlatos si los datos no son válidos. */
  abstract crear(datos: DatosPlato): Observable<Plato>;

  /**
   * Actualiza un plato. Falla con ErrorPlatos si no existe o si los datos no son válidos.
   * El nombre de un plato predeterminado no se puede cambiar (D-29).
   */
  abstract actualizar(idPlato: number, datos: DatosPlato): Observable<Plato>;

  /** Elimina un plato. Falla con ErrorPlatos si no existe o si es predeterminado. */
  abstract eliminar(idPlato: number): Observable<void>;
}

/**
 * Implementación con datos de prueba en memoria (Sprint 1: vistas con datos de prueba).
 * Guarda el estado mientras la página esté abierta.
 * Repite las reglas del negocio (predeterminados, nombre único, al menos una categoría y un
 * ingrediente) para que la vista no dependa solo de sus validaciones; la API C# .NET deberá
 * validarlas también.
 */
export class PlatosApiPrueba extends PlatosApi {
  private catalogo = crearPlatosDePrueba();
  private ultimoId = Math.max(...this.catalogo.map((p) => p.idPlato));

  override platos(): Observable<Plato[]> {
    return of(this.catalogo.map(copiar));
  }

  override plato(idPlato: number): Observable<Plato> {
    const plato = this.catalogo.find((p) => p.idPlato === idPlato);
    return plato ? of(copiar(plato)) : throwError(() => noExiste());
  }

  override categorias(): Observable<Categoria[]> {
    return of(CATEGORIAS_POR_DEFECTO.map((c) => ({ ...c })));
  }

  override ingredientes(): Observable<Ingrediente[]> {
    return of(INGREDIENTES_PRUEBA.map((i) => ({ ...i })));
  }

  override crear(datos: DatosPlato): Observable<Plato> {
    try {
      const plato: Plato = { idPlato: ++this.ultimoId, esPredeterminado: false, ...this.validar(datos, null) };
      this.catalogo = [...this.catalogo, plato];
      return of(copiar(plato));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override actualizar(idPlato: number, datos: DatosPlato): Observable<Plato> {
    const actual = this.catalogo.find((p) => p.idPlato === idPlato);
    if (!actual) {
      return throwError(() => noExiste());
    }
    try {
      const valido = this.validar(datos, idPlato);
      if (actual.esPredeterminado && valido.nombre !== actual.nombre) {
        throw new ErrorPlatos(`El nombre de «${actual.nombre}» no se puede cambiar porque es un plato predeterminado.`);
      }
      const plato: Plato = { ...actual, ...valido };
      this.catalogo = this.catalogo.map((p) => (p.idPlato === idPlato ? plato : p));
      return of(copiar(plato));
    } catch (error) {
      return throwError(() => error);
    }
  }

  override eliminar(idPlato: number): Observable<void> {
    const plato = this.catalogo.find((p) => p.idPlato === idPlato);
    if (!plato) {
      return throwError(() => noExiste());
    }
    if (plato.esPredeterminado) {
      return throwError(
        () => new ErrorPlatos(`«${plato.nombre}» es un plato predeterminado y no se puede eliminar.`),
      );
    }
    this.catalogo = this.catalogo.filter((p) => p.idPlato !== idPlato);
    return of(undefined);
  }

  /** Valida los datos y los convierte en los campos del plato. Lanza ErrorPlatos si algo falla. */
  private validar(datos: DatosPlato, idActual: number | null): Omit<Plato, 'idPlato' | 'esPredeterminado'> {
    const nombre = datos.nombre.trim();
    const descripcion = datos.descripcion.trim();
    if (!nombre || !descripcion) {
      throw new ErrorPlatos('El nombre y la descripción son obligatorios.');
    }
    if (!esEnteroEntre(datos.calorias, 0, 5000) || !esEnteroEntre(datos.tiempoPreparacion, 1, 240)) {
      throw new ErrorPlatos('Revisa las calorías y el tiempo de preparación.');
    }
    const repetido = this.catalogo.find(
      (p) => p.idPlato !== idActual && normalizar(p.nombre) === normalizar(nombre),
    );
    if (repetido) {
      throw new ErrorPlatos(`Ya existe un plato llamado «${repetido.nombre}».`);
    }
    const categorias = CATEGORIAS_POR_DEFECTO.filter((c) => datos.idsCategorias.includes(c.idCategoria));
    const ingredientes = INGREDIENTES_PRUEBA.filter((i) => datos.idsIngredientes.includes(i.idIngrediente));
    if (categorias.length === 0 || categorias.length !== new Set(datos.idsCategorias).size) {
      throw new ErrorPlatos('Elige al menos una categoría válida.');
    }
    if (ingredientes.length === 0 || ingredientes.length !== new Set(datos.idsIngredientes).size) {
      throw new ErrorPlatos('Elige al menos un ingrediente válido.');
    }
    return {
      nombre,
      descripcion,
      calorias: datos.calorias,
      tiempoPreparacion: datos.tiempoPreparacion,
      categorias: categorias.map((c) => ({ ...c })),
      ingredientes: ingredientes.map((i) => ({ ...i })),
    };
  }
}

function noExiste(): ErrorPlatos {
  return new ErrorPlatos('Ese plato ya no existe. Actualiza la lista.');
}

function esEnteroEntre(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

function copiar(plato: Plato): Plato {
  return {
    ...plato,
    categorias: plato.categorias.map((c) => ({ ...c })),
    ingredientes: plato.ingredientes.map((i) => ({ ...i })),
  };
}
