import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import PantallaLogin from './src/features/login/PantallaLogin';
import PantallaRegistro from './src/features/registro/PantallaRegistro';
import { colores } from './src/tema';

/** Punto de entrada y navegación inicial de la aplicación móvil. */
export default function App() {
  const [pantalla, setPantalla] = useState<'login' | 'registro'>('login');
  const [fuentesCargadas, errorFuentes] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  });

  useEffect(() => {
    if (pantalla !== 'registro') return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      setPantalla('login');
      return true;
    });
    return () => suscripcion.remove();
  }, [pantalla]);

  if (!fuentesCargadas && !errorFuentes) {
    return <View style={estilos.carga}><ActivityIndicator color={colores.amarillo} size="large" /></View>;
  }

  return (
    <SafeAreaProvider>
      {pantalla === 'login'
        ? <PantallaLogin onRegistro={() => setPantalla('registro')} />
        : <PantallaRegistro onVolver={() => setPantalla('login')} />}
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  carga: { flex: 1, backgroundColor: colores.oscuro, alignItems: 'center', justifyContent: 'center' },
});
