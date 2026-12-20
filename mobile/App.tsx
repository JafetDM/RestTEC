import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import PantallaLogin from './src/features/login/PantallaLogin';
import PantallaRegistro from './src/features/registro/PantallaRegistro';
import { colores } from './src/tema';
import PantallaPerfil from './src/features/perfil/PantallaPerfil';
import { actualizarCuenta, autenticarClientePrueba, crearCuenta, cuentaInicial, validarUnicidad, type CuentaPrueba } from './src/features/cliente/cuentas.prueba';
import type { CredencialesCliente } from './src/features/login/login.models';
import type { DatosRegistro, ErroresRegistro } from './src/features/registro/registro.models';

/** Punto de entrada y navegación inicial de la aplicación móvil. */
export default function App() {
  const [pantalla, setPantalla] = useState<'login' | 'registro' | 'perfil'>('login');
  const [cuentas, setCuentas] = useState<CuentaPrueba[]>([cuentaInicial]);
  const [cedulaSesion, setCedulaSesion] = useState<string | null>(null);
  const cuentaSesion = cuentas.find(cuenta => cuenta.datos.cedula === cedulaSesion);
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

  async function iniciarSesion(credenciales: CredencialesCliente): Promise<boolean> {
    const cuenta = await autenticarClientePrueba(cuentas, credenciales);
    if (!cuenta) return false;
    setCedulaSesion(cuenta.datos.cedula);
    setPantalla('perfil');
    return true;
  }

  async function registrarCliente(datos: DatosRegistro): Promise<ErroresRegistro> {
    const errores = validarUnicidad(cuentas, datos);
    if (Object.keys(errores).length > 0) return errores;
    const cuenta = await crearCuenta(datos);
    setCuentas(actual => [...actual, cuenta]);
    return {};
  }

  async function guardarPerfil(datos: DatosRegistro): Promise<ErroresRegistro> {
    if (!cuentaSesion) throw new Error('Sesión de prueba no disponible.');
    const errores = validarUnicidad(cuentas, datos, cuentaSesion.datos.cedula);
    if (Object.keys(errores).length > 0) return errores;
    const actualizada = await actualizarCuenta(cuentaSesion, datos);
    setCuentas(actual => actual.map(cuenta => cuenta.datos.cedula === actualizada.datos.cedula ? actualizada : cuenta));
    return {};
  }

  function cerrarSesion() {
    setCedulaSesion(null);
    setPantalla('login');
  }

  function eliminarPerfil() {
    setCuentas(actual => actual.filter(cuenta => cuenta.datos.cedula !== cedulaSesion));
    cerrarSesion();
    Alert.alert('Cuenta eliminada', 'Se eliminó tu cuenta de prueba.');
  }

  if (!fuentesCargadas && !errorFuentes) {
    return <View style={estilos.carga}><ActivityIndicator color={colores.amarillo} size="large" /></View>;
  }

  return (
    <SafeAreaProvider>
      {pantalla === 'perfil' && cuentaSesion
        ? <PantallaPerfil cliente={cuentaSesion.datos} onGuardar={guardarPerfil} onEliminar={eliminarPerfil} onCerrarSesion={cerrarSesion} />
        : pantalla === 'registro'
          ? <PantallaRegistro onVolver={() => setPantalla('login')} onRegistrar={registrarCliente} />
          : <PantallaLogin onRegistro={() => setPantalla('registro')} onIniciarSesion={iniciarSesion} />}
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  carga: { flex: 1, backgroundColor: colores.oscuro, alignItems: 'center', justifyContent: 'center' },
});
