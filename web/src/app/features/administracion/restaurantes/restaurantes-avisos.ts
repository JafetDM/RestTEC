import { Injectable } from '@angular/core';

/**
 * Canal de un solo uso para mostrar un aviso en la lista de restaurantes
 * al regresar desde el formulario de creación o edición (mismo patrón que PlatosAvisos).
 */
@Injectable({ providedIn: 'root' })
export class RestaurantesAvisos {
  private pendiente: string | null = null;

  /** Guarda un aviso para mostrarlo la próxima vez que se abra la lista. */
  publicar(mensaje: string): void {
    this.pendiente = mensaje;
  }

  /** Devuelve y limpia el aviso pendiente, o `null` si no hay ninguno. */
  consumir(): string | null {
    const mensaje = this.pendiente;
    this.pendiente = null;
    return mensaje;
  }
}
