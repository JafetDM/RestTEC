import type { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colores, fuentes } from '../tema';

interface CampoProps extends TextInputProps {
  etiqueta: string;
  error?: string;
  accion?: ReactNode;
}

/** Campo de formulario reutilizable con etiqueta, mensaje de error y acción opcional. */
export default function Campo({ etiqueta, error, accion, ...props }: CampoProps) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={[estilos.marco, props.editable === false && estilos.deshabilitado, error && estilos.marcoError]}>
        <TextInput {...props} accessibilityLabel={etiqueta} style={estilos.entrada}
          placeholderTextColor={colores.suave} selectionColor={colores.verde} />
        {accion}
      </View>
      {error && <Text accessibilityLiveRegion="polite" style={estilos.error}>{error}</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { flex: 1, minWidth: 0, gap: 6 },
  etiqueta: { color: colores.tinta, fontSize: 14, fontFamily: fuentes.semibold },
  marco: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, backgroundColor: colores.papel },
  entrada: { flex: 1, minHeight: 48, paddingHorizontal: 11, paddingVertical: 9, color: colores.tinta, fontFamily: fuentes.regular, fontSize: 16 },
  deshabilitado: { backgroundColor: '#F1F4F2' },
  marcoError: { borderColor: colores.rojo },
  error: { color: colores.rojo, fontSize: 12, lineHeight: 17, fontFamily: fuentes.regular },
});
