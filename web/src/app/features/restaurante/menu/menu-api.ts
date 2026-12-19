import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PlatosApi } from '../platos/platos-api';
import { Plato } from '../platos/platos.models';
import { MontosMenu, OpcionMenu } from './menu.models';

/** Error de negocio con un mensaje que se puede mostrar tal cual al usuario. */
export class ErrorMenu extends Error {
  override readonly name = 'ErrorMenu';
}

/** Monto máximo aceptado para costo y precio, en colones. */
export const MONTO_MAXIMO = 1_000_000;

/**
 * Puerto de acceso al menú del restaurante del administrador autenticado (US06, relación OFRECE).
 * Mismo patrón que PlatosApi y PedidosApi: en el Sprint 2 solo se cambia `useFactory` por la
 * implementación que llama a la API C# .NET, que tomará el restaurante del token.
 */
@Injectable({ providedIn: 'root', useFactory: () => new MenuApiPrueba(inject(PlatosApi)) })
export abstract class MenuApi {
  /** Opciones del menú del restaurante, en cualquier orden. */
  abstract menu(): Observable<OpcionMenu[]>;

  /** Platos del catálogo que todavía no están en el menú. */
  abstract platosDisponibles(): Observable<Plato[]>;

  /** Agrega un plato al menú. Falla con ErrorMenu si ya está o si los montos no son válidos. */
  abstract agregar(idPlato: number, montos: MontosMenu): Observable<OpcionMenu>;

  /** Cambia el costo y el precio de un plato del menú. */
  abstract actualizar(idPlato: number, montos: MontosMenu): Observable<OpcionMenu>;

  /** Quita un plato del menú. Falla con ErrorMenu si es predeterminado (D-31). */
  abstract quitar(idPlato: number): Observable<void>;
}

/**
 * Implementación con datos de prueba en memoria (Sprint 1).
 * El catálogo de platos se toma de PlatosApi, así los platos creados en el formulario
 * aparecen como disponibles. Repite las reglas del negocio para no depender solo de la vista.
 */
export class MenuApiPrueba extends MenuApi {
  /** Costo y precio por plato (OFRECE). Empieza con los 6 predeterminados y dos platos propios. */
  private montos = new Map<number, MontosMenu>([
    [1, { costo: 1800, precio: 4200 }], // Arroz con Pollo
    [2, { costo: 1600, precio: 3800 }], // Sopa de albóndigas
    [3, { costo: 1200, precio: 3200 }], // Gallo pinto
    [4, { costo: 2200, precio: 4800 }], // Casado
    [5, { costo: 2600, precio: 5200 }], // Olla de carne
    [6, { costo: 2300, precio: 4900 }], // Sopa de Mondongo
    [8, { costo: 1900, precio: 4500 }], // Chifrijo
    [10, { costo: 300, precio: 1200 }], // Café chorreado
  ]);

  constructor(private readonly platos: PlatosApi) {
    super();
  }

  override menu(): Observable<OpcionMenu[]> {
    return this.platos.platos().pipe(
      map((catalogo) => {
        // Los predeterminados siempre forman parte del menú (D-31).
        for (const plato of catalogo.filter((p) => p.esPredeterminado && !this.montos.has(p.idPlato))) {
          this.montos.set(plato.idPlato, { costo: 0, precio: 0 });
        }
        return catalogo.filter((p) => this.montos.has(p.idPlato)).map((p) => this.opcion(p));
      }),
    );
  }

  override platosDisponibles(): Observable<Plato[]> {
    return this.platos.platos().pipe(map((catalogo) => catalogo.filter((p) => !this.montos.has(p.idPlato))));
  }

  override agregar(idPlato: number, montos: MontosMenu): Observable<OpcionMenu> {
    return this.conPlato(idPlato, (plato) => {
      if (this.montos.has(idPlato)) {
        throw new ErrorMenu(`«${plato.nombre}» ya está en el menú.`);
      }
      this.montos.set(idPlato, validar(montos));
      return this.opcion(plato);
    });
  }

  override actualizar(idPlato: number, montos: MontosMenu): Observable<OpcionMenu> {
    return this.conPlato(idPlato, (plato) => {
      if (!this.montos.has(idPlato)) {
        throw new ErrorMenu(`«${plato.nombre}» no está en el menú.`);
      }
      this.montos.set(idPlato, validar(montos));
      return this.opcion(plato);
    });
  }

  override quitar(idPlato: number): Observable<void> {
    return this.conPlato(idPlato, (plato) => {
      if (plato.esPredeterminado) {
        throw new ErrorMenu(`«${plato.nombre}» es un plato predeterminado y no se puede quitar del menú.`);
      }
      if (!this.montos.delete(idPlato)) {
        throw new ErrorMenu(`«${plato.nombre}» no está en el menú.`);
      }
    });
  }

  /** Busca el plato en el catálogo y ejecuta la operación; convierte las excepciones en errores del Observable. */
  private conPlato<T>(idPlato: number, operacion: (plato: Plato) => T): Observable<T> {
    return this.platos.platos().pipe(
      map((catalogo) => {
        const plato = catalogo.find((p) => p.idPlato === idPlato);
        if (!plato) {
          throw new ErrorMenu('Ese plato ya no existe. Actualiza la página.');
        }
        return operacion(plato);
      }),
    );
  }

  private opcion(plato: Plato): OpcionMenu {
    const montos = this.montos.get(plato.idPlato) ?? { costo: 0, precio: 0 };
    return {
      idPlato: plato.idPlato,
      nombre: plato.nombre,
      esPredeterminado: plato.esPredeterminado,
      categorias: plato.categorias.map((c) => ({ ...c })),
      ...montos,
    };
  }
}

function validar(montos: MontosMenu): MontosMenu {
  const valido = (n: number, minimo: number) => Number.isInteger(n) && n >= minimo && n <= MONTO_MAXIMO;
  if (!valido(montos.costo, 0) || !valido(montos.precio, 1)) {
    throw new ErrorMenu('El costo y el precio deben ser montos enteros válidos en colones.');
  }
  return { costo: montos.costo, precio: montos.precio };
}

