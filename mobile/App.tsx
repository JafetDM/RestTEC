import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

/** Punto de entrada de la aplicación móvil. */
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>RestTEC</Text>
      <Text>Aplicación móvil</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    fontSize: 32,
    fontWeight: 'bold',
  },
});
