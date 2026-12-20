/** Plato ofrecido por el restaurante seleccionado y su precio de venta en colones. */
export interface PlatoMenu {
  idPlato: number;
  nombre: string;
  descripcion: string;
  categorias: string[];
  calorias: number;
  tiempoPreparacion: number;
  precio: number;
}

/** Una línea del carrito en preparación. */
export interface LineaCarrito {
  idPlato: number;
  cantidad: number;
}

/** Suma la cantidad elegida al plato, conservando una sola línea por identificador. */
export function agregarPlato(carrito: LineaCarrito[], idPlato: number, cantidad = 1): LineaCarrito[] {
  if (!Number.isSafeInteger(cantidad) || cantidad < 1) return carrito;
  const linea = carrito.find(item => item.idPlato === idPlato);
  return linea
    ? carrito.map(item => item.idPlato === idPlato ? { ...item, cantidad: item.cantidad + cantidad } : item)
    : [...carrito, { idPlato, cantidad }];
}

/** Resta una unidad, manteniendo al menos una por línea hasta que se elimine. */
export function disminuirPlato(carrito: LineaCarrito[], idPlato: number): LineaCarrito[] {
  return carrito.map(item => item.idPlato === idPlato && item.cantidad > 1
    ? { ...item, cantidad: item.cantidad - 1 }
    : item);
}

/** Elimina todas las unidades del plato seleccionado. */
export function eliminarPlato(carrito: LineaCarrito[], idPlato: number): LineaCarrito[] {
  return carrito.filter(item => item.idPlato !== idPlato);
}

/** Importe de los platos seleccionados según los precios del menú. */
export function totalCarrito(menu: readonly PlatoMenu[], carrito: readonly LineaCarrito[]): number {
  return menu.reduce((total, plato) => total + plato.precio * (carrito.find(item => item.idPlato === plato.idPlato)?.cantidad ?? 0), 0);
}

const moneda = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 });

export function formatoPrecio(precio: number): string {
  return moneda.format(precio);
}
