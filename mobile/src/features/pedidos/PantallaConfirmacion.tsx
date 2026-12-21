import BotonPresion from '../../componentes/BotonPresion';
import AvancePlato from './AvancePlato';
import { platosSinCalificar, type Feedback } from '../feedback/feedback.models';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colores, fuentes } from '../../tema';
import BarraCliente from '../restaurantes/BarraCliente';
import { formatoPeriodo, type SeleccionMesa } from '../restaurantes/restaurantes.models';
import { formatoPrecio, totalCarrito, type LineaCarrito, type PlatoMenu } from '../menu/menu.models';
import { etiquetaEstado, totalPedido, type PedidoConfirmado } from './pedidos.models';

interface Props {
  restaurante: string;
  seleccion: SeleccionMesa;
  capacidad: number;
  menu: PlatoMenu[];
  carrito: LineaCarrito[];
  onComensales: (cantidad: number) => void;
  observaciones: string;
  onObservaciones: (texto: string) => void;
  onVolver: () => void;
  onInicio: () => void;
  onConfirmar: () => void;
}

/** Revisión final de la mesa, comensales y platos antes de generar el pedido. */
export default function PantallaConfirmacion({ restaurante, seleccion, capacidad, menu, carrito, onComensales, observaciones, onObservaciones, onVolver, onInicio, onConfirmar }: Props) {
  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Carrito" onAccion={onVolver} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>Confirmar pedido</Text>
          <Text style={estilos.restaurante}>{restaurante}</Text>
        </View>
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Mesa {seleccion.numeroMesa}</Text>
          <Text style={estilos.descripcion}>{seleccion.modalidad === 'AHORA' ? 'Para comer ahora' : 'Reservación'}</Text>
          <Text style={estilos.descripcion}>{formatoPeriodo(seleccion.periodo)}</Text>
          <View style={estilos.comensales}>
            <View style={estilos.informacion}>
              <Text style={estilos.subtitulo}>Comensales</Text>
              <Text style={estilos.descripcion}>Capacidad de la mesa: {capacidad} personas</Text>
            </View>
            <View style={estilos.contador}>
              <BotonPresion accessibilityRole="button" accessibilityLabel="Disminuir comensales" disabled={seleccion.comensales <= 1}
                accessibilityState={{ disabled: seleccion.comensales <= 1 }} onPress={() => onComensales(seleccion.comensales - 1)}
                style={[estilos.paso, seleccion.comensales <= 1 && estilos.pasoDeshabilitado]}>
                <Text style={estilos.pasoTexto}>−</Text>
              </BotonPresion>
              <Text accessibilityLabel={seleccion.comensales + ' comensales'} style={estilos.numero}>{seleccion.comensales}</Text>
              <BotonPresion accessibilityRole="button" accessibilityLabel="Aumentar comensales" disabled={seleccion.comensales >= capacidad}
                accessibilityState={{ disabled: seleccion.comensales >= capacidad }} onPress={() => onComensales(seleccion.comensales + 1)}
                style={[estilos.paso, seleccion.comensales >= capacidad && estilos.pasoDeshabilitado]}>
                <Text style={estilos.pasoTexto}>+</Text>
              </BotonPresion>
            </View>
          </View>
        </View>
        <View style={estilos.tarjeta}>
          <Text accessibilityRole="header" style={estilos.subtitulo}>Resumen del pedido</Text>
          {carrito.map(linea => {
            const plato = menu.find(item => item.idPlato === linea.idPlato);
            if (!plato) return null;
            return (
              <View key={linea.idPlato} style={estilos.filaPlato}>
                <View style={estilos.informacion}>
                  <Text style={estilos.nombre}>{linea.cantidad} × {plato.nombre}</Text>
                  <Text style={estilos.descripcion}>{formatoPrecio(plato.precio)} por unidad</Text>
                </View>
                <Text style={estilos.precio}>{formatoPrecio(linea.cantidad * plato.precio)}</Text>
              </View>
            );
          })}
        </View>
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Observaciones del pedido</Text>
          <Text style={estilos.descripcion}>Opcional. Indica alergias o instrucciones de preparación.</Text>
          <TextInput accessibilityLabel="Observaciones del pedido" multiline value={observaciones}
            onChangeText={onObservaciones} placeholder="Ej. Arroz con pollo sin maíz, por favor." placeholderTextColor={colores.suave}
            style={estilos.campoObservaciones} />
        </View>
      </ScrollView>
      <View style={estilos.pie}>
        <View style={estilos.resumen}>
          <Text style={estilos.resumenTitulo}>Total a pagar</Text>
          <Text style={estilos.total}>{formatoPrecio(totalCarrito(menu, carrito))}</Text>
        </View>
        <BotonPresion accessibilityRole="button" disabled={carrito.length === 0} accessibilityState={{ disabled: carrito.length === 0 }}
          onPress={onConfirmar} colorPulsado={colores.amarilloPulsado} style={[estilos.boton, carrito.length === 0 && estilos.pasoDeshabilitado]}>
          <Text style={estilos.botonTexto}>Confirmar pedido</Text>
        </BotonPresion>
      </View>
    </SafeAreaView>
  );
}

/** Comprobante local del pedido generado correctamente. */
export function PantallaPedidoConfirmado({ pedido, ahora, onFinalizar, onInicio, desdeMisPedidos = false, feedbacks = [], onFeedback, onVerEstado }: { pedido: PedidoConfirmado; ahora: number; onFinalizar: () => void; onInicio: () => void; desdeMisPedidos?: boolean; feedbacks?: Feedback[]; onFeedback?: () => void; onVerEstado?: () => void }) {
  const total = totalPedido(pedido);
  const pendientesFeedback = platosSinCalificar(pedido, feedbacks).length;
  const mostrarFeedback = desdeMisPedidos && pedido.estado === 'ENTREGADO' && Boolean(onFeedback);
  const mostrarEstado = !desdeMisPedidos && Boolean(onVerEstado);
  const mostrarSecundario = mostrarFeedback || mostrarEstado;
  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion={desdeMisPedidos ? "Mis pedidos" : "Restaurantes"} onAccion={onFinalizar} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <View style={estilos.tarjeta}>
          {!desdeMisPedidos && <View style={estilos.exito}><Text style={estilos.check}>✓</Text></View>}
          <Text accessibilityRole="header" style={[estilos.titulo, estilos.centrado]}>{desdeMisPedidos ? 'Detalle del pedido' : '¡Pedido confirmado!'}</Text>
          {!desdeMisPedidos && <Text style={[estilos.descripcion, estilos.centrado]}>Pedido de prueba registrado correctamente.</Text>}
          <Text style={[estilos.subtitulo, estilos.centrado]}>Pedido #{pedido.idPedido}</Text>
          <View style={estilos.filaPlato}>
            <Text style={estilos.estado}>{etiquetaEstado(pedido.estado)}</Text>
          </View>
          <Text style={estilos.restaurante}>{pedido.restaurante}</Text>
          <Text style={estilos.nombre}>Mesa {pedido.seleccion.numeroMesa} · {pedido.seleccion.comensales} {pedido.seleccion.comensales === 1 ? 'comensal' : 'comensales'}</Text>
          <Text style={estilos.descripcion}>{formatoPeriodo(pedido.seleccion.periodo)}</Text>
          {desdeMisPedidos ? (
            <>
              <Text accessibilityRole="header" style={estilos.tituloAvance}>Avance por plato</Text>
              <Text style={estilos.descripcion}>El avance se estima según el tiempo. El chef confirma cuándo está listo cada plato.</Text>
              {pedido.platos.map(plato => <AvancePlato key={plato.idPlato} pedido={pedido} plato={plato} ahora={ahora} />)}
            </>
          ) : pedido.platos.map(plato => (
            <View key={plato.idPlato} style={estilos.filaPlato}>
              <Text style={[estilos.nombre, estilos.informacion]}>{plato.cantidad} × {plato.nombre}</Text>
              <Text style={estilos.precio}>{formatoPrecio(plato.cantidad * plato.precio)}</Text>
            </View>
          ))}
          {Boolean(pedido.observaciones) && (
            <View style={estilos.observacionesComprobante}>
              <Text style={estilos.subtitulo}>Observaciones</Text>
              <Text style={estilos.descripcion}>{pedido.observaciones}</Text>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={estilos.pie}>
        <View style={estilos.resumen}>
          <Text style={estilos.resumenTitulo}>Total a pagar</Text>
          <Text style={estilos.total}>{formatoPrecio(total)}</Text>
        </View>
        {mostrarEstado && (
          <BotonPresion accessibilityRole="button" onPress={onVerEstado} colorPulsado={colores.amarilloPulsado} style={estilos.boton}>
            <Text style={estilos.botonTexto}>Ver estado del pedido</Text>
          </BotonPresion>
        )}
        {mostrarFeedback && (
          <BotonPresion accessibilityRole="button" onPress={onFeedback} colorPulsado={colores.amarilloPulsado} style={estilos.boton}>
            <Text style={estilos.botonTexto}>{pendientesFeedback > 0 ? 'Calificar platos' : 'Ver calificaciones'}</Text>
          </BotonPresion>
        )}
        <BotonPresion accessibilityRole="button" onPress={onFinalizar}
          colorPulsado={mostrarSecundario ? colores.borde : colores.amarilloPulsado}
          style={[estilos.boton, mostrarSecundario && estilos.botonSecundario]}>
          <Text style={[estilos.botonTexto, mostrarSecundario && estilos.textoSecundario]}>{desdeMisPedidos ? 'Volver a mis pedidos' : 'Volver a restaurantes'}</Text>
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
  subtitulo: { color: colores.verde, fontSize: 19, fontFamily: fuentes.bold },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  nombre: { color: colores.tinta, fontSize: 16, fontFamily: fuentes.semibold },
  informacion: { flex: 1, minWidth: 0, gap: 4 },
  comensales: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 12 },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paso: { backgroundColor: colores.fondo, width: 44, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pasoDeshabilitado: { opacity: 0.4 },
  pasoTexto: { color: colores.verde, fontSize: 24, fontFamily: fuentes.bold },
  numero: { color: colores.oscuro, minWidth: 24, textAlign: 'center', fontSize: 19, fontFamily: fuentes.bold },
  tituloAvance: { color: colores.verde, fontSize: 19, fontFamily: fuentes.bold, borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 12, marginTop: 4 },
  filaPlato: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colores.borde },
  precio: { color: colores.verde, fontSize: 17, fontFamily: fuentes.bold },
  exito: { backgroundColor: colores.fondo, borderRadius: 36, width: 72, height: 72, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  check: { color: colores.verde, fontSize: 36, fontFamily: fuentes.bold },
  campoObservaciones: { minHeight: 100, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, padding: 12, textAlignVertical: 'top', color: colores.tinta, fontSize: 15, fontFamily: fuentes.regular },
  observacionesComprobante: { borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 12, gap: 6 },
  centrado: { textAlign: 'center' },
  estado: { color: colores.verde, fontSize: 15, fontFamily: fuentes.semibold, backgroundColor: colores.fondo, borderRadius: 6, padding: 8, marginBottom: 8 },
  pie: { backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde, paddingHorizontal: 18, paddingTop: 7, paddingBottom: 10 },
  resumen: { backgroundColor: colores.verde, borderRadius: 10, padding: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  resumenTitulo: { color: colores.amarillo, fontSize: 19, fontFamily: fuentes.bold, flex: 1 },
  total: { color: colores.papel, fontSize: 23, fontFamily: fuentes.extrabold },
  boton: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  botonSecundario: { backgroundColor: colores.papel, borderWidth: 1, borderColor: colores.borde },
  textoSecundario: { color: colores.verde },
  botonTexto: { color: colores.oscuro, fontSize: 17, fontFamily: fuentes.bold },
});
