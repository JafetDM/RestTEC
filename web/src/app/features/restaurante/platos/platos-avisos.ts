import { Injectable, signal } from '@angular/core';

/**
 * Pasa un mensaje de confirmación del formulario a la lista de platos
 * (p. ej. "Se creó «Chifrijo».") después de navegar.
 * El mensaje se lee una sola vez.
 */
@Injectable({ providedIn: 'root' })
export class AvisosPlatos {
  private readonly pendiente = signal<string | null>(null);

  publicar(texto: string): void {
    this.pendiente.set(texto);
  }

  /** Devuelve el aviso pendiente (si hay) y lo borra. */
  tomar(): string | null {
    const texto = this.pendiente();
    this.pendiente.set(null);
    return texto;
  }
}
