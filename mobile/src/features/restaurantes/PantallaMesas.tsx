import BotonPresion from '../../componentes/BotonPresion';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colores, fuentes } from '../../tema';
import BarraCliente from './BarraCliente';
import { capacidadSuficiente, diaPeriodo, formatoPeriodo, horasPeriodo, periodoActual, periodoFuturo, type ModalidadMesa, type Restaurante, type SeleccionMesa } from './restaurantes.models';

interface Props {
  restaurante: Restaurante;
  ahora: number;
  comensales: number;
  seleccion: SeleccionMesa | null;
  onComensales: (cantidad: number) => void;
  onSeleccionar: (seleccion: SeleccionMesa | null) => void;
  onVolver: () => void;
  onInicio: () => void;
  onContinuar: () => void;
}

/** Selección de una mesa disponible ahora o para un horario futuro de prueba. */
export default function PantallaMesas({ restaurante, ahora, comensales, seleccion, onComensales, onSeleccionar, onVolver, onInicio, onContinuar }: Props) {
  const [modalidad, setModalidad] = useState<ModalidadMesa>(seleccion?.modalidad ?? 'AHORA');
  const [dia, setDia] = useState(seleccion?.modalidad === 'RESERVA' ? diaPeriodo(seleccion.periodo) : '');
  const [inicio, setInicio] = useState(seleccion?.modalidad === 'RESERVA' ? seleccion.periodo.desde : '');
  const futuros = restaurante.horariosReserva.filter(periodo => Date.parse(periodo.desde) > ahora);
  const dias = Array.from(new Set(futuros.map(diaPeriodo)));
  const diaActual = dias.includes(dia) ? dia : dias[0];
  const horarios = futuros.filter(periodo => diaPeriodo(periodo) === diaActual);
  const horario = horarios.find(periodo => periodo.desde === inicio) ?? horarios[0];
  const maxComensales = Math.max(1, ...restaurante.mesas.map(mesa => mesa.capacidad));
  const disponibles = restaurante.mesas.flatMap(mesa => {
    const periodo = modalidad === 'AHORA' ? periodoActual(mesa, ahora) : periodoFuturo(mesa, horario, ahora);
    return periodo ? [{ mesa, periodo }] : [];
  });
  const aptas = disponibles.filter(({ mesa }) => capacidadSuficiente(mesa, comensales));
  const mesasOrdenadas = [...aptas, ...disponibles.filter(({ mesa }) => !capacidadSuficiente(mesa, comensales))];
  const elegida = aptas.find(({ mesa, periodo }) => seleccion?.idRestaurante === restaurante.idRestaurante && seleccion.numeroMesa === mesa.numeroMesa
    && seleccion.modalidad === modalidad && seleccion.periodo.desde === periodo.desde && seleccion.periodo.hasta === periodo.hasta);
  const seleccionVigente = Boolean(elegida);

  useEffect(() => {
    if (seleccion && !seleccionVigente) onSeleccionar(null);
  }, [seleccion, seleccionVigente, onSeleccionar]);

  function cambiarModalidad(nueva: ModalidadMesa) {
    if (nueva === modalidad) return;
    setModalidad(nueva);
    onSeleccionar(null);
  }

  function cambiarDia(nuevo: string) {
    setDia(nuevo);
    setInicio('');
    onSeleccionar(null);
  }

  function cambiarComensales(nueva: number) {
    onComensales(nueva);
    if (elegida && capacidadSuficiente(elegida.mesa, nueva)) {
      onSeleccionar({ idRestaurante: restaurante.idRestaurante, numeroMesa: elegida.mesa.numeroMesa, comensales: nueva, modalidad, periodo: elegida.periodo });
    } else {
      onSeleccionar(null);
    }
  }

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Restaurantes" onAccion={onVolver} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>Elige tu mesa</Text>
          <Text style={estilos.restaurante}>{restaurante.nombre}</Text>
          <Text style={estilos.descripcion}>{restaurante.ubicacion}</Text>
        </View>
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>¿Cuándo deseas ir?</Text>
          <View style={estilos.segmentos}>
            {(['AHORA', 'RESERVA'] as const).map(opcion => (
              <BotonPresion key={opcion} accessibilityRole="button" accessibilityState={{ selected: modalidad === opcion }}
                onPress={() => cambiarModalidad(opcion)} style={[estilos.segmento, modalidad === opcion && estilos.segmentoActivo]}>
                <Text style={[estilos.chipTexto, modalidad === opcion && estilos.chipTextoActivo]}>{opcion === 'AHORA' ? 'Ahora' : 'Reservar'}</Text>
              </BotonPresion>
            ))}
          </View>
          {modalidad === 'RESERVA' && (
            <View style={estilos.horarios}>
              <Text style={estilos.etiqueta}>Fecha</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.chips}>
                {dias.map(opcion => (
                  <BotonPresion key={opcion} accessibilityRole="button" accessibilityState={{ selected: opcion === diaActual }} onPress={() => cambiarDia(opcion)}
                    style={[estilos.chip, opcion === diaActual && estilos.chipActivo]}>
                    <Text style={[estilos.chipTexto, opcion === diaActual && estilos.chipTextoActivo]}>{opcion}</Text>
                  </BotonPresion>
                ))}
              </ScrollView>
              <Text style={estilos.etiqueta}>Horario disponible</Text>
              <View style={estilos.chipsHorarios}>
                {horarios.map(opcion => (
                  <BotonPresion key={opcion.desde} accessibilityRole="button" accessibilityState={{ selected: opcion.desde === horario?.desde }} onPress={() => { setInicio(opcion.desde); onSeleccionar(null); }}
                    style={[estilos.chip, opcion.desde === horario?.desde && estilos.chipActivo]}>
                    <Text style={[estilos.chipTexto, opcion.desde === horario?.desde && estilos.chipTextoActivo]}>{horasPeriodo(opcion)}</Text>
                  </BotonPresion>
                ))}
              </View>
              {horarios.length === 0 && <Text style={estilos.descripcion}>No hay horarios de reserva de prueba disponibles.</Text>}
            </View>
          )}
          <View style={estilos.grupoComensales}>
            <View style={estilos.informacion}>
              <Text style={estilos.subtitulo}>Comensales</Text>
              <Text style={estilos.descripcion}>Personas que ocuparán la mesa.</Text>
            </View>
            <View style={estilos.contador}>
              <BotonPresion accessibilityRole="button" accessibilityLabel="Disminuir comensales" disabled={comensales <= 1} onPress={() => cambiarComensales(comensales - 1)} style={[estilos.paso, comensales <= 1 && estilos.pasoDeshabilitado]}>
                <Text style={estilos.pasoTexto}>−</Text>
              </BotonPresion>
              <Text accessibilityLabel={`${comensales} comensales`} style={estilos.numero}>{comensales}</Text>
              <BotonPresion accessibilityRole="button" accessibilityLabel="Aumentar comensales" disabled={comensales >= maxComensales} onPress={() => cambiarComensales(comensales + 1)} style={[estilos.paso, comensales >= maxComensales && estilos.pasoDeshabilitado]}>
                <Text style={estilos.pasoTexto}>+</Text>
              </BotonPresion>
            </View>
          </View>
        </View>

        <View style={estilos.encabezadoMesas}>
          <Text accessibilityRole="header" style={estilos.subtitulo}>Mesas disponibles</Text>
          <Text style={estilos.descripcion}>{disponibles.length} {disponibles.length === 1 ? 'mesa libre' : 'mesas libres'} · {aptas.length} para tu grupo</Text>
        </View>
        {disponibles.length === 0 && (
          <View style={estilos.tarjeta}>
            <Text style={estilos.subtitulo}>No hay mesas disponibles</Text>
            <Text style={estilos.descripcion}>{modalidad === 'AHORA' ? 'Selecciona un horario de reserva u otro restaurante.' : 'Selecciona otro horario u otro restaurante.'}</Text>
          </View>
        )}
        {disponibles.length > 0 && aptas.length === 0 && <Text style={estilos.aviso}>Ninguna mesa tiene capacidad para {comensales} comensales.</Text>}
        {mesasOrdenadas.map(({ mesa, periodo }) => {
          const habilitada = capacidadSuficiente(mesa, comensales);
          const seleccionada = elegida?.mesa.numeroMesa === mesa.numeroMesa;
          return (
            <BotonPresion key={mesa.numeroMesa} accessibilityRole="button" accessibilityLabel={`Mesa ${mesa.numeroMesa}`}
              accessibilityHint={`${mesa.capacidad} personas, ${formatoPeriodo(periodo)}${habilitada ? '' : ', capacidad insuficiente'}`}
              accessibilityState={{ disabled: !habilitada, selected: seleccionada }} disabled={!habilitada}
              onPress={() => onSeleccionar({ idRestaurante: restaurante.idRestaurante, numeroMesa: mesa.numeroMesa, comensales, modalidad, periodo })}
              style={[estilos.tarjetaMesa, seleccionada && estilos.mesaSeleccionada, !habilitada && estilos.mesaDeshabilitada]}>
              <View style={estilos.filaMesa}>
                <View style={estilos.informacion}>
                  <Text style={estilos.mesaTitulo}>Mesa {mesa.numeroMesa}</Text>
                  <Text style={estilos.descripcion}>Capacidad: {mesa.capacidad} personas</Text>
                </View>
                <Text style={[estilos.estado, !habilitada && estilos.sinCapacidad]}>{seleccionada ? '✓ Seleccionada' : habilitada ? 'Disponible' : 'Capacidad insuficiente'}</Text>
              </View>
              <Text style={estilos.periodo}>{formatoPeriodo(periodo)}</Text>
            </BotonPresion>
          );
        })}
      </ScrollView>
      {elegida && (
        <View style={estilos.pieSeleccion}>
          <View style={estilos.resumen} accessible accessibilityLabel={`Mesa ${elegida.mesa.numeroMesa} seleccionada, ${comensales} comensales, ${formatoPeriodo(elegida.periodo)}`}>
            <Text style={estilos.resumenTitulo}>Mesa {elegida.mesa.numeroMesa} seleccionada</Text>
            <Text style={estilos.resumenTexto}>{comensales} {comensales === 1 ? 'comensal' : 'comensales'} · {formatoPeriodo(elegida.periodo)}</Text>
          </View>
          <BotonPresion accessibilityRole="button" onPress={onContinuar} colorPulsado={colores.amarilloPulsado} style={estilos.continuar}>
            <Text style={estilos.continuarTexto}>Continuar al menú →</Text>
          </BotonPresion>
        </View>
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 24, paddingBottom: 30, gap: 13 },
  encabezado: { gap: 5, paddingHorizontal: 2, marginBottom: 4 },
  titulo: { color: colores.oscuro, fontSize: 32, lineHeight: 37, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  restaurante: { color: colores.verde, fontSize: 21, fontFamily: fuentes.bold, lineHeight: 26 },
  descripcion: { color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  tarjeta: { backgroundColor: colores.papel, borderWidth: 1, borderColor: colores.borde, borderRadius: 13, padding: 16, gap: 13 },
  subtitulo: { color: colores.verde, fontSize: 19, lineHeight: 24, fontFamily: fuentes.bold },
  segmentos: { flexDirection: 'row', backgroundColor: colores.fondo, borderRadius: 8, padding: 3, gap: 4 },
  segmento: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 6 },
  segmentoActivo: { backgroundColor: colores.verde },
  horarios: { gap: 8 },
  etiqueta: { color: colores.tinta, fontSize: 14, fontFamily: fuentes.semibold },
  chips: { gap: 8, paddingVertical: 3 },
  chipsHorarios: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 13, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colores.borde, borderRadius: 8 },
  chipActivo: { backgroundColor: colores.verde, borderColor: colores.verde },
  chipTexto: { color: colores.tinta, fontSize: 14, fontFamily: fuentes.semibold },
  chipTextoActivo: { color: colores.papel },
  grupoComensales: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: colores.borde },
  informacion: { flex: 1, minWidth: 0, gap: 5 },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  paso: { backgroundColor: colores.fondo, width: 44, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pasoDeshabilitado: { opacity: 0.4 },
  pasoTexto: { color: colores.verde, fontSize: 24, fontFamily: fuentes.bold },
  numero: { color: colores.oscuro, minWidth: 20, textAlign: 'center', fontSize: 19, fontFamily: fuentes.bold },
  encabezadoMesas: { paddingHorizontal: 2, marginTop: 7, gap: 4 },
  aviso: { color: colores.rojo, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  tarjetaMesa: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 10, padding: 15, gap: 10 },
  mesaSeleccionada: { borderColor: colores.verde, borderWidth: 2, backgroundColor: '#F7FAF8' },
  mesaDeshabilitada: { backgroundColor: '#F1F4F2' },
  filaMesa: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mesaTitulo: { color: colores.tinta, fontSize: 19, fontFamily: fuentes.bold },
  estado: { color: colores.verde, fontSize: 13, fontFamily: fuentes.semibold, flexShrink: 1 },
  sinCapacidad: { color: colores.suave },
  periodo: { borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 9, color: colores.suave, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
  pieSeleccion: { backgroundColor: colores.fondo, paddingHorizontal: 18, paddingTop: 7, paddingBottom: 10, borderTopWidth: 1, borderTopColor: colores.borde },
  continuar: { backgroundColor: colores.amarillo, borderRadius: 8, minHeight: 44, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  continuarTexto: { color: colores.oscuro, fontSize: 17, fontFamily: fuentes.bold },
  resumen: { backgroundColor: colores.verde, borderRadius: 10, padding: 15, gap: 4 },
  resumenTitulo: { color: colores.amarillo, fontSize: 19, fontFamily: fuentes.bold },
  resumenTexto: { color: colores.papel, fontSize: 14, lineHeight: 20, fontFamily: fuentes.regular },
});
