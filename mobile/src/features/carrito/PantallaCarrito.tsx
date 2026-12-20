import BotonPresion from '../../componentes/BotonPresion';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colores, fuentes } from '../../tema';
import BarraCliente from '../restaurantes/BarraCliente';
import { formatoPeriodo, type Restaurante, type SeleccionMesa } from '../restaurantes/restaurantes.models';
import { formatoPrecio, totalCarrito, type LineaCarrito, type PlatoMenu } from '../menu/menu.models';

interface Props {
  restaurante: Restaurante;
  seleccion: SeleccionMesa;
  menu: PlatoMenu[];
  carrito: LineaCarrito[];
  onAgregar: (idPlato: number) => void;
  onDisminuir: (idPlato: number) => void;
  onEliminar: (idPlato: number) => void;
  onVolver: () => void;
  onInicio: () => void;
  onContinuar: () => void;
}

/** Permite revisar y editar el carrito del restaurante antes de confirmar un pedido. */
export default function PantallaCarrito({ restaurante, seleccion, menu, carrito, onAgregar, onDisminuir, onEliminar, onVolver, onInicio, onContinuar }: Props) {
  const cantidadTotal = carrito.reduce((total, linea) => total + linea.cantidad, 0);

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Menú" onAccion={onVolver} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>Tu carrito</Text>
          <Text style={estilos.restaurante}>{restaurante.nombre}</Text>
          <View style={estilos.tarjeta}>
            <Text style={estilos.mesaTitulo}>Mesa {seleccion.numeroMesa} · {seleccion.comensales} {seleccion.comensales === 1 ? 'comensal' : 'comensales'}</Text>
            <Text style={estilos.descripcion}>{formatoPeriodo(seleccion.periodo)}</Text>
          </View>
        </View>
        {carrito.length === 0 ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.nombre}>Tu carrito está vacío</Text>
            <Text style={estilos.descripcion}>Agrega platos desde el menú del restaurante.</Text>
            <BotonPresion accessibilityRole="button" onPress={onVolver} colorPulsado={colores.amarilloPulsado} style={estilos.botonMenu}>
              <Text style={estilos.botonMenuTexto}>Explorar menú</Text>
            </BotonPresion>
          </View>
        ) : (
          <>
            <Text style={estilos.descripcion}>{cantidadTotal} {cantidadTotal === 1 ? 'plato' : 'platos'} en tu carrito</Text>
            {carrito.map(linea => {
              const plato = menu.find(item => item.idPlato === linea.idPlato);
              if (!plato) return null;
              return (
                <View key={linea.idPlato} style={estilos.tarjeta}>
                  <View style={estilos.fila}>
                    <View style={estilos.informacion}>
                      <Text style={estilos.nombre}>{plato.nombre}</Text>
                      <Text style={estilos.descripcion}>{formatoPrecio(plato.precio)} por unidad</Text>
                    </View>
                    <Text style={estilos.precio}>{formatoPrecio(plato.precio * linea.cantidad)}</Text>
                  </View>
                  <View style={estilos.acciones}>
                    <View style={estilos.contador}>
                      <BotonPresion accessibilityRole="button" accessibilityLabel={'Disminuir cantidad de ' + plato.nombre}
                        accessibilityState={{ disabled: linea.cantidad <= 1 }} disabled={linea.cantidad <= 1}
                        onPress={() => onDisminuir(linea.idPlato)} style={[estilos.paso, linea.cantidad <= 1 && estilos.pasoDeshabilitado]}>
                        <Text style={estilos.pasoTexto}>−</Text>
                      </BotonPresion>
                      <Text accessibilityLabel={linea.cantidad + ' unidades de ' + plato.nombre} style={estilos.numero}>{linea.cantidad}</Text>
                      <BotonPresion accessibilityRole="button" accessibilityLabel={'Aumentar cantidad de ' + plato.nombre}
                        onPress={() => onAgregar(linea.idPlato)} style={estilos.paso}>
                        <Text style={estilos.pasoTexto}>+</Text>
                      </BotonPresion>
                    </View>
                    <BotonPresion accessibilityRole="button" accessibilityLabel={'Eliminar ' + plato.nombre}
                      onPress={() => onEliminar(linea.idPlato)} style={estilos.eliminar}>
                      <Text style={estilos.eliminarTexto}>Eliminar</Text>
                    </BotonPresion>
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
      <View style={estilos.pie}>
        <View style={estilos.resumen} accessibilityLiveRegion="polite">
          <View style={estilos.informacion}>
            <Text style={estilos.resumenTitulo}>Total a pagar</Text>
            <Text style={estilos.resumenTexto}>{cantidadTotal} {cantidadTotal === 1 ? 'plato' : 'platos'}</Text>
          </View>
          <Text style={estilos.total}>{formatoPrecio(totalCarrito(menu, carrito))}</Text>
        </View>
        <BotonPresion accessibilityRole="button" disabled={carrito.length === 0} accessibilityState={{ disabled: carrito.length === 0 }}
          onPress={onContinuar} colorPulsado={colores.amarilloPulsado} style={[estilos.botonMenu, carrito.length === 0 && estilos.pasoDeshabilitado]}>
          <Text style={estilos.botonMenuTexto}>Revisar pedido →</Text>
        </BotonPresion>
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
  tarjeta: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 15, gap: 8 },
  mesaTitulo: { color: colores.verde, fontSize: 16, fontFamily: fuentes.bold },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  informacion: { flex: 1, minWidth: 0, gap: 4 },
  nombre: { color: colores.tinta, fontSize: 20, fontFamily: fuentes.bold },
  precio: { color: colores.verde, fontSize: 20, fontFamily: fuentes.bold },
  acciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 10 },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paso: { backgroundColor: colores.fondo, width: 44, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pasoDeshabilitado: { opacity: 0.4 },
  pasoTexto: { color: colores.verde, fontSize: 24, fontFamily: fuentes.bold },
  numero: { color: colores.oscuro, minWidth: 24, textAlign: 'center', fontSize: 19, fontFamily: fuentes.bold },
  eliminar: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  eliminarTexto: { color: colores.rojo, fontSize: 15, fontFamily: fuentes.semibold },
  botonMenu: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  botonMenuTexto: { color: colores.oscuro, fontSize: 16, fontFamily: fuentes.bold },
  pie: { backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde, paddingHorizontal: 18, paddingTop: 7, paddingBottom: 10 },
  resumen: { backgroundColor: colores.verde, borderRadius: 10, padding: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  resumenTitulo: { color: colores.amarillo, fontSize: 19, fontFamily: fuentes.bold },
  resumenTexto: { color: colores.papel, fontSize: 14, fontFamily: fuentes.regular },
  total: { color: colores.papel, fontSize: 23, fontFamily: fuentes.extrabold },
});
