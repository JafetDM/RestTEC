import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import BotonPresion from '../../componentes/BotonPresion';
import { colores, fuentes } from '../../tema';
import { formatoPrecio } from '../menu/menu.models';
import BarraCliente from '../restaurantes/BarraCliente';
import { formatoPeriodo } from '../restaurantes/restaurantes.models';
import type { PedidoConfirmado } from './pedidos.models';

interface Props {
  pedidos: PedidoConfirmado[];
  onInicio: () => void;
  onRestaurantes: () => void;
  onVerPedido: (idPedido: number) => void;
}

/** Acceso a los pedidos de prueba confirmados por el cliente autenticado. */
export default function PantallaMisPedidos({ pedidos, onInicio, onRestaurantes, onVerPedido }: Props) {
  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Inicio" onAccion={onInicio} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <Text accessibilityRole="header" style={estilos.titulo}>Mis pedidos</Text>
        {pedidos.length === 0 ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.subtitulo}>Todavía no tienes pedidos</Text>
            <Text style={estilos.descripcion}>Selecciona un restaurante para realizar tu primer pedido.</Text>
            <BotonPresion accessibilityRole="button" onPress={onRestaurantes} colorPulsado={colores.amarilloPulsado} style={estilos.boton}>
              <Text style={estilos.botonTexto}>Ver restaurantes</Text>
            </BotonPresion>
          </View>
        ) : [...pedidos].reverse().map(pedido => (
          <BotonPresion key={pedido.idPedido} accessibilityRole="button" accessibilityLabel={'Ver pedido ' + pedido.idPedido}
            onPress={() => onVerPedido(pedido.idPedido)} colorPulsado={colores.borde} style={estilos.tarjeta}>
            <View style={estilos.fila}>
              <Text style={estilos.subtitulo}>Pedido #{pedido.idPedido}</Text>
              <Text style={estilos.precio}>{formatoPrecio(pedido.platos.reduce((suma, plato) => suma + plato.precio * plato.cantidad, 0))}</Text>
            </View>
            <Text style={estilos.restaurante}>{pedido.restaurante}</Text>
            <Text style={estilos.descripcion}>Mesa {pedido.seleccion.numeroMesa} · {formatoPeriodo(pedido.seleccion.periodo)}</Text>
            <View style={estilos.fila}>
              <Text style={estilos.estado}>Pendiente de preparación</Text>
              <Text accessible={false} style={estilos.flecha}>→</Text>
            </View>
          </BotonPresion>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 18, gap: 12 },
  titulo: { color: colores.oscuro, fontSize: 32, lineHeight: 37, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  tarjeta: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 16, gap: 9 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  subtitulo: { color: colores.verde, fontSize: 19, fontFamily: fuentes.bold },
  restaurante: { color: colores.tinta, fontSize: 17, fontFamily: fuentes.semibold },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  precio: { color: colores.verde, fontSize: 18, fontFamily: fuentes.bold },
  estado: { color: colores.verde, backgroundColor: colores.fondo, borderRadius: 6, padding: 8, fontSize: 13, fontFamily: fuentes.semibold },
  flecha: { color: colores.verde, fontSize: 20, lineHeight: 24, fontWeight: '600' },
  boton: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { color: colores.oscuro, fontSize: 16, fontFamily: fuentes.bold },
});
