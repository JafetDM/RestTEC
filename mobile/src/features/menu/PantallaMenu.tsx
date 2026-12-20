import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colores, fuentes } from '../../tema';
import BarraCliente from '../restaurantes/BarraCliente';
import { formatoPeriodo, type Restaurante, type SeleccionMesa } from '../restaurantes/restaurantes.models';
import { formatoPrecio, totalCarrito, type LineaCarrito, type PlatoMenu } from './menu.models';

interface Props {
  restaurante: Restaurante;
  seleccion: SeleccionMesa;
  menu: PlatoMenu[];
  carrito: LineaCarrito[];
  onAgregar: (idPlato: number) => void;
  onVolver: () => void;
  onVerCarrito: () => void;
}

/** Menú del restaurante y selección de platos para preparar el carrito. */
export default function PantallaMenu({ restaurante, seleccion, menu, carrito, onAgregar, onVolver, onVerCarrito }: Props) {
  const [categoria, setCategoria] = useState<string | null>(null);
  const categorias = Array.from(new Set(menu.flatMap(plato => plato.categorias)));
  const visibles = categoria ? menu.filter(plato => plato.categorias.includes(categoria)) : menu;
  const cantidadTotal = carrito.reduce((total, linea) => total + linea.cantidad, 0);

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente accion="‹ Mesas" onAccion={onVolver} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>Menú del restaurante</Text>
          <Text style={estilos.restaurante}>{restaurante.nombre}</Text>
          <View style={estilos.mesa}>
            <Text style={estilos.mesaTitulo}>Mesa {seleccion.numeroMesa} · {seleccion.comensales} {seleccion.comensales === 1 ? 'comensal' : 'comensales'}</Text>
            <Text style={estilos.descripcion}>{formatoPeriodo(seleccion.periodo)}</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.filtros}>
          {[null, ...categorias].map(opcion => (
            <Pressable key={opcion ?? 'todos'} accessibilityRole="button" accessibilityState={{ selected: categoria === opcion }}
              onPress={() => setCategoria(opcion)} style={[estilos.chip, categoria === opcion && estilos.chipActivo]}>
              <Text style={[estilos.chipTexto, categoria === opcion && estilos.chipTextoActivo]}>{opcion ?? 'Todos'}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={estilos.descripcion}>{visibles.length} {visibles.length === 1 ? 'plato disponible' : 'platos disponibles'}</Text>
        {visibles.length === 0 && <Text style={estilos.descripcion}>Este restaurante no tiene platos disponibles.</Text>}
        {visibles.map(plato => {
          const cantidad = carrito.find(linea => linea.idPlato === plato.idPlato)?.cantidad ?? 0;
          return (
            <View key={plato.idPlato} style={estilos.tarjeta}>
              <View style={estilos.fila}>
                <Text style={estilos.nombre}>{plato.nombre}</Text>
                <Text style={estilos.precio}>{formatoPrecio(plato.precio)}</Text>
              </View>
              <Text style={estilos.categoria}>{plato.categorias.join(' · ')}</Text>
              <Text style={estilos.descripcion}>{plato.descripcion}</Text>
              <Text style={estilos.detalles}>{plato.calorias} kcal · {plato.tiempoPreparacion} min de preparación</Text>
              <View style={estilos.acciones}>
                <Text style={estilos.cantidad}>{cantidad > 0 ? String(cantidad) + ' en el carrito' : ''}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={'Agregar ' + plato.nombre + ' al carrito'}
                  onPress={() => onAgregar(plato.idPlato)} style={estilos.agregar}>
                  <Text style={estilos.agregarTexto}>+ Agregar al carrito</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={estilos.pie}>
        <View style={estilos.resumen} accessibilityLiveRegion="polite">
          <View style={estilos.infoResumen}>
            <Text style={estilos.resumenTitulo}>Tu carrito</Text>
            <Text style={estilos.resumenTexto}>{cantidadTotal} {cantidadTotal === 1 ? 'plato agregado' : 'platos agregados'}</Text>
          </View>
          <Text style={estilos.total}>{formatoPrecio(totalCarrito(menu, carrito))}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onVerCarrito} style={estilos.verCarrito}>
          <Text style={estilos.verCarritoTexto}>Ver carrito →</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 18, gap: 12 },
  encabezado: { gap: 6 },
  titulo: { color: colores.oscuro, fontSize: 32, lineHeight: 37, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  restaurante: { color: colores.verde, fontSize: 21, fontFamily: fuentes.bold },
  mesa: { backgroundColor: colores.papel, borderWidth: 1, borderColor: colores.borde, borderRadius: 10, padding: 12, gap: 4 },
  mesaTitulo: { color: colores.verde, fontSize: 16, fontFamily: fuentes.bold },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  filtros: { gap: 8, paddingVertical: 2 },
  chip: { minHeight: 44, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: colores.papel },
  chipActivo: { backgroundColor: colores.verde, borderColor: colores.verde },
  chipTexto: { color: colores.tinta, fontSize: 14, fontFamily: fuentes.semibold },
  chipTextoActivo: { color: colores.papel },
  tarjeta: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 15, gap: 8 },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  nombre: { flex: 1, color: colores.tinta, fontSize: 20, fontFamily: fuentes.bold },
  precio: { color: colores.verde, fontSize: 20, fontFamily: fuentes.bold },
  categoria: { color: colores.verde, fontSize: 13, fontFamily: fuentes.semibold },
  detalles: { color: colores.suave, fontSize: 13, fontFamily: fuentes.semibold },
  acciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 10 },
  cantidad: { color: colores.verde, fontSize: 14, fontFamily: fuentes.semibold },
  agregar: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, paddingHorizontal: 13, justifyContent: 'center' },
  agregarTexto: { color: colores.oscuro, fontSize: 15, fontFamily: fuentes.bold },
  pie: { backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde, paddingHorizontal: 18, paddingTop: 7, paddingBottom: 10 },
  verCarrito: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  verCarritoTexto: { color: colores.oscuro, fontSize: 17, fontFamily: fuentes.bold },
  resumen: { backgroundColor: colores.verde, padding: 15, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  infoResumen: { flex: 1, gap: 4 },
  resumenTitulo: { color: colores.amarillo, fontSize: 19, fontFamily: fuentes.bold },
  resumenTexto: { color: colores.papel, fontSize: 14, fontFamily: fuentes.regular },
  total: { color: colores.papel, fontSize: 23, fontFamily: fuentes.extrabold },
});
