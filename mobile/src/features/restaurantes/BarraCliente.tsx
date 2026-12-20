import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colores, fuentes } from '../../tema';

/** Barra superior común de la selección de restaurante y mesa. */
export default function BarraCliente({ accion, onAccion }: { accion: string; onAccion: () => void }) {
  return (
    <View style={estilos.barra}>
      <Text style={estilos.marca}>RestTEC</Text>
      <Pressable accessibilityRole="button" onPress={onAccion} style={estilos.accion}>
        <Text style={estilos.textoAccion}>{accion}</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colores.verde, paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: colores.amarillo },
  marca: { color: colores.amarillo, fontSize: 26, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  accion: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  textoAccion: { color: colores.papel, fontSize: 15, fontFamily: fuentes.semibold },
});
