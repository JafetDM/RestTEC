import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  RESTAURANTE_REPORTES_PRUEBA,
  crearClientesMasOrdenesPrueba,
  crearPlatosMasGananciaPrueba,
  crearPlatosMasVendidosPrueba,
  crearPlatosMejorFeedbackPrueba,
} from './reportes.datos-prueba';
import {
  ClienteMasOrdenes,
  DatosRestauranteReporte,
  PlatoMasGanancia,
  PlatoMasVendido,
  PlatoMejorFeedback,
} from './reportes.models';
import {
  topClientesMasOrdenes,
  topPlatosMasGanancia,
  topPlatosMasVendidos,
  topPlatosMejorFeedback,
} from './reportes.utils';

/** Error de negocio o carga de reportes con mensaje apto para mostrar al usuario. */
export class ErrorReportes extends Error {
  override readonly name = 'ErrorReportes';
}

/**
 * Puerto de acceso a los reportes gerenciales del restaurante del administrador autenticado.
 * Igual que PedidosApi (D-36) y PlatosApi (D-28): la vista depende de esta abstracción y
 * se registra aquí (no en app.config.ts) para que los datos de prueba queden en el chunk
 * bajo demanda de reportes sin aumentar el paquete inicial (D-35).
 *
 * En el Sprint 2 solo se reemplaza `useFactory` por la implementación HTTP que consulta
 * los endpoints C# .NET (`GET /api/reportes/...`) alimentados por SQL Server y MongoDB.
 */
@Injectable({ providedIn: 'root', useFactory: () => new ReportesApiPrueba() })
export abstract class ReportesApi {
  /** Datos del restaurante del administrador autenticado para encabezados de reportes y PDF. */
  abstract restauranteActual(): Observable<DatosRestauranteReporte>;

  /** Top 10 de los platos más vendidos del restaurante. */
  abstract platosMasVendidos(): Observable<PlatoMasVendido[]>;

  /** Top 10 de los platos que más ganancias generan (precio − costo). */
  abstract platosMasGanancia(): Observable<PlatoMasGanancia[]>;

  /** Top 10 de los platos con mejor feedback (calificación promedio de 1 a 5). */
  abstract platosMejorFeedback(): Observable<PlatoMejorFeedback[]>;

  /** Top 10 de los clientes que más órdenes han generado. */
  abstract clientesMasOrdenes(): Observable<ClienteMasOrdenes[]>;
}

/**
 * Implementación con los datos de prueba de `reportes.datos-prueba.ts` (Sprint 1).
 * Devuelve siempre copias frescas ordenadas y recortadas al Top 10.
 */
export class ReportesApiPrueba extends ReportesApi {
  override restauranteActual(): Observable<DatosRestauranteReporte> {
    return of({ ...RESTAURANTE_REPORTES_PRUEBA });
  }

  override platosMasVendidos(): Observable<PlatoMasVendido[]> {
    return of(topPlatosMasVendidos(crearPlatosMasVendidosPrueba()));
  }

  override platosMasGanancia(): Observable<PlatoMasGanancia[]> {
    return of(topPlatosMasGanancia(crearPlatosMasGananciaPrueba()));
  }

  override platosMejorFeedback(): Observable<PlatoMejorFeedback[]> {
    return of(topPlatosMejorFeedback(crearPlatosMejorFeedbackPrueba()));
  }

  override clientesMasOrdenes(): Observable<ClienteMasOrdenes[]> {
    return of(topClientesMasOrdenes(crearClientesMasOrdenesPrueba()));
  }
}
