import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { NavRestaurante } from '../../nav-restaurante/nav-restaurante';
import { ErrorPlatos, PlatosApi } from '../platos-api';
import { AvisosPlatos } from '../platos-avisos';
import { Categoria, Plato } from '../platos.models';
import {
  cantidadIngredientes,
  filtrarPlatos,
  nombresIngredientes,
  ordenarPlatos,
} from '../platos.utils';

/** Mensaje que se muestra después de una acción (éxito o error). */
interface Aviso {
  tipo: 'exito' | 'error';
  texto: string;
}

/**
 * Lista de platos del catálogo (US06, tarea AB#77; crear y editar en AB#78).
 * Muestra los platos con sus categorías, calorías, tiempo e ingredientes.
 * Los 6 platos predeterminados se muestran sin la opción de eliminar.
 * Maneja los estados de carga, error y lista vacía para que nunca llegue una excepción al usuario.
 */
@Component({
  selector: 'app-lista-platos',
  imports: [NavRestaurante, RouterLink],
  templateUrl: './lista-platos.html',
  styleUrl: './lista-platos.scss',
})
export class ListaPlatos {
  private readonly api = inject(PlatosApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly platos = signal<Plato[]>([]);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly busqueda = signal('');
  protected readonly idCategoria = signal<number | null>(null);

  /** Plato con la confirmación de eliminar abierta. */
  protected readonly confirmando = signal<number | null>(null);
  protected readonly eliminando = signal<number | null>(null);
  protected readonly aviso = signal<Aviso | null>(null);

  protected readonly visibles = computed(() =>
    ordenarPlatos(filtrarPlatos(this.platos(), this.busqueda(), this.idCategoria())),
  );
  protected readonly totalPredeterminados = computed(
    () => this.platos().filter((p) => p.esPredeterminado).length,
  );
  protected readonly hayFiltros = computed(
    () => this.busqueda().trim() !== '' || this.idCategoria() !== null,
  );

  protected readonly ingredientes = cantidadIngredientes;
  protected readonly nombresIngredientes = nombresIngredientes;

  constructor() {
    // Mensaje que dejó el formulario al crear o editar un plato.
    const pendiente = inject(AvisosPlatos).tomar();
    if (pendiente) {
      this.aviso.set({ tipo: 'exito', texto: pendiente });
    }
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    forkJoin({ platos: this.api.platos(), categorias: this.api.categorias() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ platos, categorias }) => {
          this.platos.set(platos);
          this.categorias.set(categorias);
          this.cargando.set(false);
        },
        error: () => {
          this.errorCarga.set('No se pudieron cargar los platos. Intenta de nuevo.');
          this.cargando.set(false);
        },
      });
  }

  protected buscar(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
  }

  protected filtrarCategoria(evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value;
    this.idCategoria.set(valor === '' ? null : Number(valor));
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.idCategoria.set(null);
  }

  protected pedirConfirmacion(plato: Plato): void {
    if (plato.esPredeterminado) {
      return;
    }
    this.aviso.set(null);
    this.confirmando.set(plato.idPlato);
  }

  protected cancelar(): void {
    this.confirmando.set(null);
  }

  protected eliminar(plato: Plato): void {
    if (this.eliminando() !== null) {
      return;
    }
    this.eliminando.set(plato.idPlato);
    this.api
      .eliminar(plato.idPlato)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.platos.update((lista) => lista.filter((p) => p.idPlato !== plato.idPlato));
          this.aviso.set({ tipo: 'exito', texto: `Se eliminó «${plato.nombre}».` });
          this.terminarEliminacion();
        },
        error: (err: unknown) => {
          const texto =
            err instanceof ErrorPlatos
              ? err.message
              : `No se pudo eliminar «${plato.nombre}». Intenta de nuevo.`;
          this.aviso.set({ tipo: 'error', texto });
          this.terminarEliminacion();
        },
      });
  }

  private terminarEliminacion(): void {
    this.eliminando.set(null);
    this.confirmando.set(null);
  }
}
