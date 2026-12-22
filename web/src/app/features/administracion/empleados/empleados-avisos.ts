import { Injectable } from '@angular/core';

/**
 * Canal de un solo uso para mostrar un aviso en la lista de empleados
 * al volver desde el formulario de creación o edición.
 */
@Injectable({ providedIn: 'root' })
export class EmpleadosAvisos {
  private pendiente: string | null = null;

  publicar(mensaje: string): void {
    this.pendiente = mensaje;
  }

  consumir(): string | null {
    const mensaje = this.pendiente;
    this.pendiente = null;
    return mensaje;
  }
}
