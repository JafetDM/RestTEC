import BotonPresion from '../../componentes/BotonPresion';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colores, fuentes } from '../../tema';
import BarraCliente from './BarraCliente';
import { contarMesasDisponibles, type Restaurante } from './restaurantes.models';

interface Props {
  restaurantes: readonly Restaurante[];
  ahora: number;
  onSeleccionar: (idRestaurante: number) => void;
  onInicio: () => void;
}

/** Lista de restaurantes en los que el cliente puede realizar su pedido. */
export default function PantallaRestaurantes({ restaurantes, ahora, onSeleccionar, onInicio }: Props) {
  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente regreso accion="Inicio" onAccion={onInicio} onInicio={onInicio} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>Restaurantes</Text>
          <Text style={estilos.descripcion}>Selecciona el restaurante donde deseas realizar tu pedido.</Text>
        </View>
        {restaurantes.length === 0 && <View style={estilos.tarjeta}><Text style={estilos.descripcion}>No hay restaurantes disponibles.</Text></View>}
        {restaurantes.map(restaurante => {
          const libres = contarMesasDisponibles(restaurante, ahora);
          return (
            <BotonPresion key={restaurante.idRestaurante} accessibilityRole="button" accessibilityLabel={restaurante.nombre}
              accessibilityHint={`${libres} mesas disponibles ahora. Ver mesas y horarios.`} onPress={() => onSeleccionar(restaurante.idRestaurante)}
              style={({ pressed }) => [estilos.tarjeta, pressed && estilos.pulsada]}>
              <View style={estilos.fila}>
                <View style={estilos.informacion}>
                  <Text style={estilos.nombre}>{restaurante.nombre}</Text>
                  <Text style={estilos.ubicacion}>{restaurante.ubicacion}</Text>
                </View>
                <Text style={estilos.flecha}>›</Text>
              </View>
              <View style={estilos.linea} />
              <View style={estilos.fila}>
                <View style={estilos.informacion}>
                  <Text style={estilos.capacidad}>Capacidad: {restaurante.capacidad} personas</Text>
                  <Text style={[estilos.disponibilidad, libres === 0 && estilos.sinDisponibilidad]}>{libres === 0 ? 'Sin mesas libres ahora' : `${libres} ${libres === 1 ? 'mesa disponible' : 'mesas disponibles'} ahora`}</Text>
                </View>
                <Text style={estilos.enlace}>Ver mesas</Text>
              </View>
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
  contenido: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 24, gap: 14 },
  encabezado: { paddingHorizontal: 2, marginBottom: 7, gap: 7 },
  titulo: { color: colores.oscuro, fontSize: 32, lineHeight: 37, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  descripcion: { color: colores.suave, fontSize: 15, lineHeight: 21, fontFamily: fuentes.regular },
  tarjeta: { backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 13, borderTopColor: colores.amarillo, borderTopWidth: 4, padding: 16, gap: 13 },
  pulsada: { backgroundColor: '#F6F8F6' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  informacion: { flex: 1, minWidth: 0, gap: 6 },
  nombre: { fontSize: 21, lineHeight: 26, color: colores.verde, fontFamily: fuentes.bold },
  ubicacion: { fontSize: 14, lineHeight: 19, color: colores.suave, fontFamily: fuentes.regular },
  linea: { height: 1, backgroundColor: colores.borde },
  capacidad: { fontSize: 14, color: colores.tinta, fontFamily: fuentes.regular },
  disponibilidad: { fontSize: 14, lineHeight: 19, color: colores.verde, fontFamily: fuentes.semibold },
  sinDisponibilidad: { color: colores.rojo },
  enlace: { fontSize: 14, color: colores.verde, fontFamily: fuentes.bold },
  flecha: { fontSize: 32, color: colores.verde, fontFamily: fuentes.bold },
});
