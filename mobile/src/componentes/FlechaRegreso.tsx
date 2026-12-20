import { Text, StyleSheet } from 'react-native';

/** Flecha con la tipografía del sistema para conservar la forma completa del símbolo. */
export default function FlechaRegreso({ color }: { color: string }) {
  return <Text accessible={false} importantForAccessibility="no" style={[estilos.flecha, { color }]}>←</Text>;
}

const estilos = StyleSheet.create({
  flecha: { fontSize: 20, lineHeight: 24, fontWeight: '600' },
});
