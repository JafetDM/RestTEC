import BotonPresion from '../../componentes/BotonPresion';
import { StyleSheet, Text, View } from 'react-native';
import FlechaRegreso from '../../componentes/FlechaRegreso';
import { colores, fuentes } from '../../tema';

/** Barra superior común de la selección de restaurante y mesa. */
export default function BarraCliente({ accion, onAccion, regreso = false, onInicio }: { accion: string; onAccion: () => void; regreso?: boolean; onInicio?: () => void }) {
  return (
    <View style={estilos.barra}>
      {onInicio ? (
        <BotonPresion accessibilityRole="button" accessibilityLabel="Ir al inicio" onPress={onInicio} style={estilos.inicio}>
          <Text style={estilos.marca}>RestTEC</Text>
        </BotonPresion>
      ) : <Text style={estilos.marca}>RestTEC</Text>}
      <BotonPresion accessibilityRole="button" accessibilityLabel={accion} onPress={onAccion} style={estilos.accion}>
        {regreso && <FlechaRegreso color={colores.papel} />}
        <Text style={estilos.textoAccion}>{accion}</Text>
      </BotonPresion>
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colores.verde, paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: colores.amarillo },
  inicio: { minHeight: 44, justifyContent: 'center' },
  marca: { color: colores.amarillo, fontSize: 26, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  accion: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4 },
  textoAccion: { color: colores.papel, fontSize: 15, fontFamily: fuentes.semibold },
});
