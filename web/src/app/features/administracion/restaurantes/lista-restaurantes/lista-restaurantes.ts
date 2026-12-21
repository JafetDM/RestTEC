import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PROVINCIAS_CR, formatearUbicacion } from '../../../../core/ubicaciones/ubicaciones.datos';
import { ErrorRestaurantes, RestaurantesApi } from '../restaurantes-api';
import { RestaurantesAvisos } from '../restaurantes-avisos';
import { Restaurante } from '../restaurantes.models';
import {
  capacidadEnMesas,
  mesasOcupadas,
  normalizarTexto,
} from '../restaurantes.utils';

/**
 * Listado de todos los restaurantes existentes (Vista Administración, rol DUENO, US04 AB#67).
 * Permite buscar por nombre/ubicación/gerente/teléfono, filtrar por provincia y eliminar con confirmación.
 */
@Component({
  selector: 'app-lista-restaurantes',
  imports: [RouterLink],
  templateUrl: './lista-restaurantes.html',
  styleUrl: './lista-restaurantes.scss',
})
export class ListaRestaurantes implements OnInit {
  private readonly api = inject(RestaurantesApi);
  private readonly avisos = inject(RestaurantesAvisos);

  protected readonly provincias = PROVINCIAS_CR;
  protected readonly textoUbicacion = formatearUbicacion;
  protected readonly capacidadUsada = capacidadEnMesas;
  protected readonly cantidadOcupadas = mesasOcupadas;

  protected readonly restaurantes = signal<Restaurante[]>([]);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly busqueda = signal('');
  protected readonly provinciaFiltro = signal<number | null>(null);

  protected readonly confirmando = signal<number | null>(null);
  protected readonly eliminando = signal<number | null>(null);
  protected readonly aviso = signal<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  protected readonly hayFiltros = computed(
    () => this.busqueda().trim().length > 0 || this.provinciaFiltro() !== null,
  );

  protected readonly filtrados = computed(() => {
    const termino = normalizarTexto(this.busqueda());
    const idProvincia = this.provinciaFiltro();

    return this.restaurantes().filter((r) => {
      if (idProvincia !== null && r.ubicacion.idProvincia !== idProvincia) {
        return false;
      }
      if (!termino) {
        return true;
      }
      const campos = [
        r.nombre,
        formatearUbicacion(r.ubicacion),
        r.gerente.nombreCompleto,
        r.gerente.correo,
        ...r.telefonos,
      ];
      return campos.some((c) => normalizarTexto(c).includes(termino));
    });
  });

  ngOnInit(): void {
    const pendiente = this.avisos.consumir();
    if (pendiente) {
      this.aviso.set({ tipo: 'exito', texto: pendiente });
    }
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);

    this.api.listar().subscribe({
      next: (lista) => {
        this.restaurantes.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorCarga.set(
          err instanceof ErrorRestaurantes
            ? err.message
            : 'No se pudo cargar el listado de restaurantes. Intenta de nuevo.',
        );
        this.cargando.set(false);
      },
    });
  }

  protected alCambiarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  protected alCambiarProvincia(valor: string): void {
    const numero = Number(valor);
    this.provinciaFiltro.set(valor === '' || Number.isNaN(numero) ? null : numero);
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.provinciaFiltro.set(null);
  }

  protected pedirConfirmacion(restaurante: Restaurante): void {
    this.aviso.set(null);
    this.confirmando.set(restaurante.idRestaurante);
  }

  protected cancelarEliminacion(): void {
    this.confirmando.set(null);
  }

  protected confirmarEliminacion(restaurante: Restaurante): void {
    if (this.eliminando() !== null) {
      return;
    }

    this.eliminando.set(restaurante.idRestaurante);
    this.aviso.set(null);

    this.api.eliminar(restaurante.idRestaurante).subscribe({
      next: () => {
        this.restaurantes.update((lista) =>
          lista.filter((r) => r.idRestaurante !== restaurante.idRestaurante),
        );
        this.confirmando.set(null);
        this.eliminando.set(null);
        this.aviso.set({
          tipo: 'exito',
          texto: `Se eliminó «${restaurante.nombre}».`,
        });
      },
      error: (err) => {
        this.confirmando.set(null);
        this.eliminando.set(null);
        this.aviso.set({
          tipo: 'error',
          texto:
            err instanceof ErrorRestaurantes
              ? err.message
              : 'No se pudo eliminar el restaurante. Intenta de nuevo.',
        });
      },
    });
  }
}
