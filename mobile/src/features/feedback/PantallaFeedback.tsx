import { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import BotonPresion from '../../componentes/BotonPresion';
import { colores, fuentes } from '../../tema';
import BarraCliente from '../restaurantes/BarraCliente';
import type { PedidoConfirmado } from '../pedidos/pedidos.models';
import { platosSinCalificar, type DatosFeedback, type Feedback } from './feedback.models';

interface Props {
  pedido: PedidoConfirmado;
  feedbacks: Feedback[];
  onGuardar: (datos: DatosFeedback) => string | null;
  onVolver: () => void;
  onInicio: () => void;
}

const valoraciones = ['Muy mala', 'Mala', 'Regular', 'Buena', 'Excelente'];
const fechaFeedback = new Intl.DateTimeFormat('es-CR', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Costa_Rica',
});

/** Permite registrar y consultar la calificación de platos recibidos en el pedido. */
export default function PantallaFeedback({ pedido, feedbacks, onGuardar, onVolver, onInicio }: Props) {
  const [seleccion, setSeleccion] = useState<number[]>([]);
  const [calificacion, setCalificacion] = useState(0);
  const [comentario, setComentario] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const disponibles = platosSinCalificar(pedido, feedbacks);
  const puedeEnviar = seleccion.length > 0 && calificacion > 0 && comentario.trim().length > 0;

  function alternarPlato(idPlato: number) {
    setSeleccion(actual => actual.includes(idPlato) ? actual.filter(id => id !== idPlato) : [...actual, idPlato]);
    setError('');
    setMensaje('');
  }

  function guardar() {
    Keyboard.dismiss();
    const resultado = onGuardar({ idsPlato: seleccion, calificacion, comentario });
    if (resultado) {
      setError(resultado);
      return;
    }
    setSeleccion([]);
    setCalificacion(0);
    setComentario('');
    setError('');
    setMensaje('¡Gracias por tu calificación!');
  }

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Pedido" onAccion={onVolver} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>Califica tus platos</Text>
          <Text style={estilos.restaurante}>{pedido.restaurante}</Text>
          <Text style={estilos.descripcion}>Pedido #{pedido.idPedido} · Entregado</Text>
        </View>
        {mensaje !== '' && (
          <View style={estilos.tarjeta}>
            <Text accessibilityLiveRegion="polite" style={estilos.exito}>{mensaje}</Text>
          </View>
        )}
        {disponibles.length > 0 ? (
          <>
            <View style={estilos.tarjeta}>
              <Text style={estilos.subtitulo}>Selecciona los platos</Text>
              <Text style={estilos.descripcion}>Puedes dar la misma calificación a varios platos.</Text>
              {disponibles.map(plato => {
                const seleccionado = seleccion.includes(plato.idPlato);
                return (
                  <BotonPresion key={plato.idPlato} accessibilityRole="checkbox" accessibilityLabel={plato.nombre}
                    accessibilityState={{ checked: seleccionado }} onPress={() => alternarPlato(plato.idPlato)}
                    colorPulsado={colores.borde} style={[estilos.plato, seleccionado && estilos.platoSeleccionado]}>
                    <Text style={estilos.nombrePlato}>{plato.cantidad} × {plato.nombre}</Text>
                    <View style={[estilos.casilla, seleccionado && estilos.casillaMarcada]}>
                      {seleccionado && <Text style={estilos.check}>✓</Text>}
                    </View>
                  </BotonPresion>
                );
              })}
            </View>
            <View style={estilos.tarjeta}>
              <Text style={estilos.subtitulo}>¿Cómo estuvo la comida?</Text>
              <View style={estilos.estrellas}>
                {valoraciones.map((valoracion, indice) => {
                  const valor = indice + 1;
                  return (
                    <BotonPresion key={valor} accessibilityRole="button" accessibilityLabel={valor + (valor === 1 ? ' estrella' : ' estrellas')}
                      accessibilityState={{ selected: calificacion === valor }} accessibilityHint={valoracion}
                      onPress={() => { setCalificacion(valor); setError(''); setMensaje(''); }}
                      colorPulsado={colores.fondo} style={estilos.estrellaBoton}>
                      <Text style={[estilos.estrella, valor <= calificacion && estilos.estrellaActiva]}>{valor <= calificacion ? '★' : '☆'}</Text>
                    </BotonPresion>
                  );
                })}
              </View>
              <Text style={estilos.valoracion} accessibilityLiveRegion="polite">{calificacion === 0 ? 'Selecciona de 1 a 5 estrellas' : valoraciones[calificacion - 1] + ' · ' + calificacion + '/5'}</Text>
            </View>
            <View style={estilos.tarjeta}>
              <Text style={estilos.subtitulo}>Comentario</Text>
              <TextInput accessibilityLabel="Comentario" multiline value={comentario}
                onChangeText={texto => { setComentario(texto); setError(''); setMensaje(''); }}
                placeholder="Cuéntanos cómo estuvieron los platos seleccionados." placeholderTextColor={colores.suave}
                style={estilos.comentario} />
              {error !== '' && <Text accessibilityLiveRegion="polite" style={estilos.error}>{error}</Text>}
            </View>
          </>
        ) : (
          <View style={estilos.tarjeta}>
            <Text style={estilos.subtitulo}>Todos los platos están calificados</Text>
          </View>
        )}
        {feedbacks.length > 0 && (
          <>
            <Text accessibilityRole="header" style={estilos.subtitulo}>Tus calificaciones</Text>
            {feedbacks.map(feedback => (
              <View key={feedback.idFeedback} style={estilos.tarjeta}>
                <View style={estilos.fila}>
                  <Text style={estilos.estrellasGuardadas} accessibilityLabel={feedback.calificacion + ' de 5 estrellas'}>{'★'.repeat(feedback.calificacion)}{'☆'.repeat(5 - feedback.calificacion)}</Text>
                  <Text style={estilos.nota}>{feedback.calificacion}/5</Text>
                </View>
                <Text style={estilos.nombrePlato}>{pedido.platos.filter(plato => feedback.idsPlato.includes(plato.idPlato)).map(plato => plato.nombre).join(' · ')}</Text>
                <Text style={estilos.descripcion}>{feedback.comentario}</Text>
                <Text style={estilos.fecha}>{fechaFeedback.format(new Date(feedback.fechaHora))}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
      <View style={estilos.pie}>
        <BotonPresion accessibilityRole="button" onPress={disponibles.length > 0 ? guardar : onVolver}
          disabled={disponibles.length > 0 && !puedeEnviar} accessibilityState={{ disabled: disponibles.length > 0 && !puedeEnviar }}
          colorPulsado={colores.amarilloPulsado} style={[estilos.boton, disponibles.length > 0 && !puedeEnviar && estilos.deshabilitado]}>
          <Text style={estilos.botonTexto}>{disponibles.length > 0 ? 'Guardar calificación' : 'Volver al pedido'}</Text>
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
  restaurante: { color: colores.verde, fontSize: 20, fontFamily: fuentes.bold },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  tarjeta: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 15, gap: 10 },
  subtitulo: { color: colores.verde, fontSize: 19, fontFamily: fuentes.bold },
  plato: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colores.borde, borderRadius: 8, minHeight: 48, padding: 12, gap: 10 },
  platoSeleccionado: { borderColor: colores.verde, backgroundColor: colores.fondo },
  nombrePlato: { color: colores.tinta, fontSize: 16, fontFamily: fuentes.semibold, flexShrink: 1 },
  casilla: { width: 24, height: 24, borderRadius: 5, borderWidth: 1.5, borderColor: colores.borde, alignItems: 'center', justifyContent: 'center' },
  casillaMarcada: { backgroundColor: colores.verde, borderColor: colores.verde },
  check: { color: colores.papel, fontSize: 16, fontWeight: '600' },
  estrellas: { alignSelf: 'center', width: '100%', maxWidth: 300, flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  estrellaBoton: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  estrella: { color: colores.suave, fontSize: 33, lineHeight: 43 },
  estrellaActiva: { color: '#B67B13' },
  valoracion: { color: colores.verde, fontSize: 15, fontFamily: fuentes.semibold, textAlign: 'center' },
  comentario: { minHeight: 105, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, padding: 12, textAlignVertical: 'top', color: colores.tinta, fontSize: 15, fontFamily: fuentes.regular },
  exito: { color: colores.verde, fontSize: 17, fontFamily: fuentes.bold },
  error: { color: colores.rojo, fontSize: 14, fontFamily: fuentes.semibold },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  estrellasGuardadas: { color: '#B67B13', fontSize: 24, lineHeight: 32 },
  nota: { color: colores.verde, fontSize: 18, fontFamily: fuentes.bold },
  fecha: { color: colores.suave, fontSize: 12, fontFamily: fuentes.regular },
  pie: { backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde, paddingHorizontal: 18, paddingTop: 7, paddingBottom: 10 },
  boton: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { color: colores.oscuro, fontSize: 17, fontFamily: fuentes.bold },
  deshabilitado: { opacity: 0.45 },
});
