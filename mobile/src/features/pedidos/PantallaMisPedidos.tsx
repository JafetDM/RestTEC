import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import BotonPresion from '../../componentes/BotonPresion';
import { colores, fuentes } from '../../tema';
import { platosSinCalificar, type Feedback } from '../feedback/feedback.models';
import { formatoPrecio } from '../menu/menu.models';
import BarraCliente from '../restaurantes/BarraCliente';
import { formatoPeriodo } from '../restaurantes/restaurantes.models';
import { etiquetaEstado, esPedidoActivo, totalPedido, type PedidoConfirmado } from './pedidos.models';

interface Props {
  pedidos: PedidoConfirmado[];
  feedbacks: Feedback[];
  filtro: FiltroPedidos;
  onFiltro: (filtro: FiltroPedidos) => void;
  onInicio: () => void;
  onRestaurantes: () => void;
  onVerPedido: (idPedido: number) => void;
}

export type FiltroPedidos = 'ACTIVOS' | 'ENTREGADOS';

/** Pedidos del cliente, con acceso al estado actual y al historial de entregas. */
export default function PantallaMisPedidos({ pedidos, feedbacks, filtro, onFiltro, onInicio, onRestaurantes, onVerPedido }: Props) {
  const activos = pedidos.filter(esPedidoActivo);
  const entregados = pedidos.filter(pedido => !esPedidoActivo(pedido));
  const visibles = [...(filtro === 'ACTIVOS' ? activos : entregados)]
    .sort((a, b) => Date.parse(b.fechaHora) - Date.parse(a.fechaHora) || b.idPedido - a.idPedido);
  const opciones: { valor: FiltroPedidos; etiqueta: string; cantidad: number }[] = [
    { valor: 'ACTIVOS', etiqueta: 'Activos', cantidad: activos.length },
    { valor: 'ENTREGADOS', etiqueta: 'Entregados', cantidad: entregados.length },
  ];

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Inicio" onAccion={onInicio} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <Text accessibilityRole="header" style={estilos.titulo}>Mis pedidos</Text>
        <View style={estilos.segmentos}>
          {opciones.map(opcion => (
            <BotonPresion key={opcion.valor} accessibilityRole="button" accessibilityLabel={opcion.etiqueta}
              accessibilityState={{ selected: filtro === opcion.valor }} onPress={() => onFiltro(opcion.valor)}
              colorPulsado={filtro === opcion.valor ? colores.oscuro : colores.borde}
              style={[estilos.segmento, filtro === opcion.valor && estilos.segmentoActivo]}>
              <Text style={[estilos.segmentoTexto, filtro === opcion.valor && estilos.segmentoTextoActivo]}>{opcion.etiqueta} ({opcion.cantidad})</Text>
            </BotonPresion>
          ))}
        </View>
        {visibles.length === 0 ? (
          <View style={estilos.tarjeta}>
            <Text style={estilos.subtitulo}>{filtro === 'ACTIVOS' ? 'No tienes pedidos activos' : 'No tienes pedidos entregados'}</Text>
            <Text style={estilos.descripcion}>{filtro === 'ACTIVOS'
              ? 'Selecciona un restaurante para realizar un pedido.'
              : 'Tus pedidos aparecerán aquí cuando hayan sido entregados.'}</Text>
            {filtro === 'ACTIVOS' && (
              <BotonPresion accessibilityRole="button" onPress={onRestaurantes} colorPulsado={colores.amarilloPulsado} style={estilos.boton}>
                <Text style={estilos.botonTexto}>Ver restaurantes</Text>
              </BotonPresion>
            )}
          </View>
        ) : visibles.map(pedido => {
          const entregado = pedido.estado === 'ENTREGADO';
          const pendientes = entregado ? platosSinCalificar(pedido, feedbacks).length : 0;
          const accion = entregado ? 'Ver detalle' : 'Ver avance';
          return (
            <BotonPresion key={pedido.idPedido} accessibilityRole="button" accessibilityLabel={'Ver pedido ' + pedido.idPedido}
              accessibilityHint={etiquetaEstado(pedido.estado) + '. ' + accion} onPress={() => onVerPedido(pedido.idPedido)}
              colorPulsado={colores.borde} style={estilos.tarjeta}>
              <View style={estilos.fila}>
                <Text style={estilos.subtitulo}>Pedido #{pedido.idPedido}</Text>
                <Text style={estilos.precio}>{formatoPrecio(totalPedido(pedido))}</Text>
              </View>
              <Text style={estilos.restaurante}>{pedido.restaurante}</Text>
              <Text style={estilos.descripcion}>Mesa {pedido.seleccion.numeroMesa} · {pedido.seleccion.comensales} {pedido.seleccion.comensales === 1 ? 'comensal' : 'comensales'}</Text>
              <Text style={estilos.descripcion}>{pedido.seleccion.modalidad === 'RESERVA' ? 'Reserva · ' : ''}{formatoPeriodo(pedido.seleccion.periodo)}</Text>
              <View style={[estilos.fila, estilos.pieTarjeta]}>
                <View style={[estilos.estado, pedido.estado === 'NO_REALIZADO' && estilos.pendiente,
                  pedido.estado === 'EN_PREPARACION' && estilos.preparacion, pedido.estado === 'ENTREGADO' && estilos.entregado]}>
                  <Text style={estilos.estadoTexto}>{etiquetaEstado(pedido.estado)}</Text>
                </View>
                <Text style={estilos.accion}>{accion} →</Text>
              </View>
              {entregado && <Text style={estilos.descripcion}>{pedido.platos.length - pendientes} de {pedido.platos.length} platos calificados</Text>}
            </BotonPresion>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { width: '100%', maxWidth: 620, alignSelf: 'center', padding: 18, gap: 12 },
  titulo: { color: colores.oscuro, fontSize: 32, lineHeight: 37, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  segmentos: { flexDirection: 'row', gap: 4, padding: 3, borderRadius: 9, borderWidth: 1, borderColor: colores.borde, backgroundColor: colores.papel },
  segmento: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderRadius: 6 },
  segmentoActivo: { backgroundColor: colores.verde },
  segmentoTexto: { color: colores.verde, fontSize: 15, fontFamily: fuentes.semibold, textAlign: 'center' },
  segmentoTextoActivo: { color: colores.papel },
  tarjeta: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 16, gap: 9 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  subtitulo: { color: colores.verde, fontSize: 19, fontFamily: fuentes.bold },
  restaurante: { color: colores.tinta, fontSize: 17, fontFamily: fuentes.semibold },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  precio: { color: colores.verde, fontSize: 18, fontFamily: fuentes.bold },
  pieTarjeta: { borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 10 },
  estado: { backgroundColor: '#DCEBE0', borderRadius: 6, padding: 8, flexShrink: 1 },
  pendiente: { backgroundColor: colores.fondo },
  preparacion: { backgroundColor: '#F9E8C3' },
  entregado: { backgroundColor: '#EDF0EE' },
  estadoTexto: { color: colores.oscuro, fontSize: 13, fontFamily: fuentes.semibold },
  accion: { color: colores.verde, fontSize: 14, lineHeight: 20, fontFamily: fuentes.semibold },
  boton: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { color: colores.oscuro, fontSize: 16, fontFamily: fuentes.bold },
});
