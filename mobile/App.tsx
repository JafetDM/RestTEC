import { SafeAreaProvider } from 'react-native-safe-area-context';
import PantallaRegistro from './src/features/registro/PantallaRegistro';

/** Punto de entrada de la aplicación móvil. */
export default function App() {
  return (
    <SafeAreaProvider>
      <PantallaRegistro />
    </SafeAreaProvider>
  );
}
