import BotonPresion from '../../componentes/BotonPresion';
import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import Campo from '../../componentes/Campo';
import { colores, fuentes } from '../../tema';
import { validarLogin, type CredencialesCliente, type ErroresLogin } from './login.models';

interface Props {
  onRegistro: () => void;
  onIniciarSesion: (credenciales: CredencialesCliente) => Promise<boolean>;
}

/** Inicio de sesión del cliente con la identidad visual del sitio web. */
export default function PantallaLogin({ onRegistro, onIniciarSesion }: Props) {
  const [credenciales, setCredenciales] = useState<CredencialesCliente>({ correo: '', contrasena: '' });
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [errorAcceso, setErrorAcceso] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  const [cargando, setCargando] = useState(false);
  const envioEnCurso = useRef(false);
  const { width } = useWindowDimensions();
  const dientes = Math.ceil(Math.min(width - 40, 440) / 18);

  function actualizar(campo: keyof CredencialesCliente, valor: string) {
    setCredenciales(actual => ({ ...actual, [campo]: valor }));
    setErrores(actual => ({ ...actual, [campo]: undefined }));
    setErrorAcceso('');
  }

  async function iniciarSesion() {
    if (envioEnCurso.current) return;
    Keyboard.dismiss();
    const erroresFormulario = validarLogin(credenciales);
    setErrores(erroresFormulario);
    setErrorAcceso('');
    if (Object.keys(erroresFormulario).length > 0) return;
    envioEnCurso.current = true;
    setCargando(true);
    try {
      if (!await onIniciarSesion(credenciales)) setErrorAcceso('Correo o contraseña incorrectos.');
    } catch {
      setErrorAcceso('No se pudo iniciar sesión. Intenta nuevamente.');
    } finally {
      envioEnCurso.current = false;
      setCargando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={estilos.cuerpo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={estilos.desplazamiento} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={estilos.marca}>
            <Text accessibilityRole="header" style={estilos.logo}>RestTEC</Text>
            <Text style={estilos.lema}>Elige tu restaurante y haz tu pedido desde el celular.</Text>
          </View>
          <View style={estilos.panel}>
            <View style={estilos.comanda}>
              <View style={estilos.papel}>
                <View style={estilos.encabezado}>
                  <Text accessibilityRole="header" style={estilos.titulo}>Inicia sesión</Text>
                  <Text style={estilos.ayuda}>Usa el correo y la contraseña de tu cuenta.</Text>
                </View>
                {errorAcceso ? <Text accessibilityLiveRegion="polite" style={estilos.errorAcceso}>{errorAcceso}</Text> : null}
                <View style={estilos.campos}>
                  <Campo etiqueta="Correo electrónico" value={credenciales.correo} placeholder="correo@ejemplo.com"
                    autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" editable={!cargando}
                    error={errores.correo} onChangeText={valor => actualizar('correo', valor)} />
                  <Campo etiqueta="Contraseña" value={credenciales.contrasena} placeholder="Ingresa tu contraseña"
                    secureTextEntry={!verContrasena} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" editable={!cargando}
                    error={errores.contrasena} onChangeText={valor => actualizar('contrasena', valor)} onSubmitEditing={iniciarSesion}
                    accion={
                      <BotonPresion accessibilityRole="button" accessibilityLabel={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        accessibilityState={{ expanded: verContrasena }} onPress={() => setVerContrasena(actual => !actual)} style={estilos.accionEntrada}>
                        <Text style={estilos.textoAccion}>{verContrasena ? 'Ocultar' : 'Mostrar'}</Text>
                      </BotonPresion>
                    } />
                </View>
                <BotonPresion accessibilityRole="button" onPress={iniciarSesion} disabled={cargando} accessibilityState={{ disabled: cargando }} style={({ pressed }) => [estilos.boton, pressed && estilos.botonPulsado]}>
                  <Text style={estilos.textoBoton}>{cargando ? 'Iniciando sesión…' : 'Iniciar sesión'}</Text>
                </BotonPresion>
                <View style={estilos.registro}>
                  <Text style={estilos.ayuda}>¿Todavía no tienes cuenta?</Text>
                  <BotonPresion accessibilityRole="button" onPress={onRegistro} disabled={cargando} style={estilos.enlace}>
                    <Text style={estilos.textoEnlace}>Crear una cuenta</Text>
                  </BotonPresion>
                </View>
              </View>
              <View style={estilos.bordeComanda} accessible={false}>
                {Array.from({ length: dientes }, (_, indice) => <View key={indice} style={estilos.diente} />)}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  desplazamiento: { flexGrow: 1 },
  marca: { backgroundColor: colores.verde, paddingHorizontal: 25, paddingTop: 36, paddingBottom: 33, gap: 12 },
  logo: { color: colores.amarillo, fontSize: 57, lineHeight: 61, letterSpacing: -2.3, fontFamily: fuentes.extrabold },
  lema: { color: colores.papel, fontSize: 17, lineHeight: 24, fontFamily: fuentes.regular, maxWidth: 370 },
  panel: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 25, justifyContent: 'center', alignItems: 'center' },
  comanda: { width: '100%', maxWidth: 440, shadowColor: colores.oscuro, shadowOffset: { width: 0, height: 13 }, shadowOpacity: 0.13, shadowRadius: 16 },
  papel: { backgroundColor: colores.papel, borderTopColor: colores.amarillo, borderTopWidth: 6, paddingHorizontal: 22, paddingTop: 24, paddingBottom: 17, gap: 19, elevation: 4 },
  encabezado: { gap: 6, paddingBottom: 17, borderBottomColor: colores.borde, borderBottomWidth: 1, borderStyle: 'dashed' },
  titulo: { fontSize: 29, lineHeight: 35, fontFamily: fuentes.bold, color: colores.tinta },
  ayuda: { color: colores.suave, fontSize: 15, lineHeight: 21, fontFamily: fuentes.regular },
  campos: { gap: 15 },
  accionEntrada: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  textoAccion: { color: colores.verde, fontSize: 14, fontFamily: fuentes.semibold },
  errorAcceso: { color: colores.rojo, backgroundColor: '#FCEDEA', padding: 11, borderRadius: 6, fontFamily: fuentes.regular, lineHeight: 20, fontSize: 14 },
  boton: { minHeight: 52, paddingHorizontal: 12, borderRadius: 8, backgroundColor: colores.verde, justifyContent: 'center', alignItems: 'center' },
  botonPulsado: { backgroundColor: colores.oscuro },
  textoBoton: { color: colores.papel, fontSize: 17, fontFamily: fuentes.bold },
  registro: { alignItems: 'center' },
  enlace: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 },
  textoEnlace: { color: colores.verde, fontSize: 16, fontFamily: fuentes.bold, textDecorationLine: 'underline' },
  bordeComanda: { flexDirection: 'row', overflow: 'hidden', justifyContent: 'center', height: 11 },
  diente: { flexShrink: 0, width: 0, height: 0, borderLeftWidth: 9, borderRightWidth: 9, borderTopWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colores.papel },
});
