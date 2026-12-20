import { useState, type ReactNode } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { formatearFecha, validarRegistro, type DatosRegistro, type ErroresRegistro } from './registro.models';
import { provincias } from './ubicaciones';

const colores = {
  verde: '#1E4D3B', oscuro: '#143528', amarillo: '#F2B33D', rojo: '#B93A2E',
  fondo: '#E8EEEA', papel: '#FFFFFF', tinta: '#1A2420', suave: '#50605A', borde: '#CBD5CF',
};

interface CampoProps extends TextInputProps {
  etiqueta: string;
  error?: string;
  accion?: ReactNode;
}

function Campo({ etiqueta, error, accion, ...props }: CampoProps) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={[estilos.marcoEntrada, error && estilos.marcoError]}>
        <TextInput
          {...props}
          accessibilityLabel={etiqueta}
          style={estilos.entrada}
          placeholderTextColor={colores.suave}
          selectionColor={colores.verde}
        />
        {accion}
      </View>
      {error && <Text style={estilos.error}>{error}</Text>}
    </View>
  );
}

interface SelectorProps {
  etiqueta: string;
  valor: string;
  opciones: readonly string[];
  onChange: (valor: string) => void;
  habilitado?: boolean;
  error?: string;
  placeholder?: string;
}

function Selector({ etiqueta, valor, opciones, onChange, habilitado = true, error, placeholder = 'Seleccionar' }: SelectorProps) {
  const [abierto, setAbierto] = useState(false);

  function seleccionar(opcion: string) {
    onChange(opcion);
    setAbierto(false);
  }

  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityValue={{ text: valor || placeholder }}
        accessibilityState={{ disabled: !habilitado, expanded: abierto }}
        disabled={!habilitado}
        onPress={() => { Keyboard.dismiss(); setAbierto(true); }}
        style={[estilos.marcoSelector, !habilitado && estilos.deshabilitado, error && estilos.marcoError]}
      >
        <Text style={[estilos.selector, !valor && estilos.placeholder]}>{valor || placeholder}</Text>
        <Text style={estilos.flecha}>▾</Text>
      </Pressable>
      {error && <Text style={estilos.error}>{error}</Text>}
      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <View style={estilos.fondoModal}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Cerrar selección" onPress={() => setAbierto(false)} />
          <View style={estilos.listaModal} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={estilos.tituloModal}>{etiqueta.replace(' *', '')}</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {opciones.map(opcion => (
                <Pressable key={opcion} accessibilityRole="button" accessibilityState={{ selected: opcion === valor }}
                  onPress={() => seleccionar(opcion)} style={[estilos.opcion, opcion === valor && estilos.opcionSeleccionada]}>
                  <Text style={estilos.textoOpcion}>{opcion}</Text>
                  {opcion === valor && <Text style={estilos.flecha}>✓</Text>}
                </Pressable>
              ))}
            </ScrollView>
            <Pressable accessibilityRole="button" style={estilos.enlace} onPress={() => setAbierto(false)}>
              <Text style={estilos.textoEnlace}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={estilos.seccion}>
      <Text style={estilos.tituloSeccion}>{titulo}</Text>
      {children}
    </View>
  );
}

/** Formulario de registro del cliente para el Sprint 1, con datos de ubicación de prueba. */
export default function PantallaRegistro() {
  const [datos, setDatos] = useState<DatosRegistro>({
    cedula: '', nombre1: '', nombre2: '', apellido1: '', apellido2: '', fechaNacimiento: '',
    provincia: '', canton: '', distrito: '', telefonos: [''], correo: '', contrasena: '', confirmarContrasena: '',
  });
  const [errores, setErrores] = useState<ErroresRegistro>({});
  const [verContrasena, setVerContrasena] = useState(false);
  const { width } = useWindowDimensions();

  const cantones = provincias.find(item => item.nombre === datos.provincia)?.cantones ?? [];
  const distritos = cantones.find(item => item.nombre === datos.canton)?.distritos ?? [];
  const disposicionNombres = width >= 380 ? estilos.fila : estilos.columna;

  function actualizar<K extends keyof DatosRegistro>(campo: K, valor: DatosRegistro[K]) {
    setDatos(actual => ({ ...actual, [campo]: valor }));
    setErrores(actual => ({ ...actual, [campo]: undefined }));
  }

  function seleccionarProvincia(provincia: string) {
    setDatos(actual => ({ ...actual, provincia, canton: '', distrito: '' }));
    setErrores(actual => ({ ...actual, provincia: undefined, canton: undefined, distrito: undefined }));
  }

  function seleccionarCanton(canton: string) {
    setDatos(actual => ({ ...actual, canton, distrito: '' }));
    setErrores(actual => ({ ...actual, canton: undefined, distrito: undefined }));
  }

  function registrar() {
    Keyboard.dismiss();
    const nuevosErrores = validarRegistro(datos);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      Alert.alert('Revisa tus datos', 'Completa los campos indicados antes de continuar.');
      return;
    }
    Alert.alert('Registro de prueba completado', 'Los datos son válidos. La cuenta se podrá crear al conectar la aplicación con el servidor.');
  }

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={estilos.barra}>
        <Text style={estilos.marca}>RestTEC</Text>
      </View>
      <KeyboardAvoidingView style={estilos.cuerpo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={estilos.desplazamiento}
          contentContainerStyle={estilos.contenido}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={estilos.encabezado}>
            <Text accessibilityRole="header" style={estilos.titulo}>Crea tu cuenta</Text>
            <Text style={estilos.descripcion}>Completa tus datos para hacer pedidos en RestTEC.</Text>
            <Text style={estilos.obligatorios}>* Campos obligatorios</Text>
          </View>

          <Seccion titulo="Datos personales">
            <Campo etiqueta="Cédula *" placeholder="Número de identificación" value={datos.cedula}
              onChangeText={valor => actualizar('cedula', valor.replace(/\D/g, ''))} keyboardType="number-pad" error={errores.cedula} />
            <View style={disposicionNombres}>
              <Campo etiqueta="Primer nombre *" placeholder="Nombre" value={datos.nombre1}
                onChangeText={valor => actualizar('nombre1', valor)} autoCapitalize="words" error={errores.nombre1} />
              <Campo etiqueta="Segundo nombre" placeholder="Opcional" value={datos.nombre2}
                onChangeText={valor => actualizar('nombre2', valor)} autoCapitalize="words" />
            </View>
            <View style={disposicionNombres}>
              <Campo etiqueta="Primer apellido *" placeholder="Apellido" value={datos.apellido1}
                onChangeText={valor => actualizar('apellido1', valor)} autoCapitalize="words" error={errores.apellido1} />
              <Campo etiqueta="Segundo apellido" placeholder="Opcional" value={datos.apellido2}
                onChangeText={valor => actualizar('apellido2', valor)} autoCapitalize="words" />
            </View>
            <Campo etiqueta="Fecha de nacimiento *" placeholder="DD/MM/AAAA" value={datos.fechaNacimiento}
              onChangeText={valor => actualizar('fechaNacimiento', formatearFecha(valor))} keyboardType="number-pad" maxLength={10} error={errores.fechaNacimiento} />
          </Seccion>

          <Seccion titulo="Ubicación">
            <Selector etiqueta="Provincia *" valor={datos.provincia} opciones={provincias.map(item => item.nombre)}
              onChange={seleccionarProvincia} error={errores.provincia} placeholder="Selecciona una provincia" />
            <Selector etiqueta="Cantón *" valor={datos.canton} opciones={cantones.map(item => item.nombre)}
              onChange={seleccionarCanton} habilitado={Boolean(datos.provincia)} error={errores.canton}
              placeholder={datos.provincia ? 'Selecciona un cantón' : 'Selecciona primero la provincia'} />
            <Selector etiqueta="Distrito *" valor={datos.distrito} opciones={distritos} onChange={valor => actualizar('distrito', valor)}
              habilitado={Boolean(datos.canton)} error={errores.distrito}
              placeholder={datos.canton ? 'Selecciona un distrito' : 'Selecciona primero el cantón'} />
          </Seccion>

          <Seccion titulo="Contacto">
            <Text style={estilos.ayuda}>Registra al menos un número de teléfono.</Text>
            {datos.telefonos.map((telefono, indice) => (
              <Campo key={indice} etiqueta={`Teléfono ${indice + 1}${indice === 0 ? ' *' : ''}`} value={telefono}
                placeholder="8888 8888" keyboardType="phone-pad" onChangeText={valor => actualizar('telefonos', datos.telefonos.map((item, i) => i === indice ? valor : item))}
                accion={datos.telefonos.length > 1 && (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar teléfono ${indice + 1}`} style={estilos.accionEntrada}
                    onPress={() => actualizar('telefonos', datos.telefonos.filter((_, i) => i !== indice))}>
                    <Text style={estilos.quitar}>Quitar</Text>
                  </Pressable>
                )} />
            ))}
            {errores.telefonos && <Text style={estilos.error}>{errores.telefonos}</Text>}
            <Pressable accessibilityRole="button" style={estilos.enlace} onPress={() => actualizar('telefonos', [...datos.telefonos, ''])}>
              <Text style={estilos.textoEnlace}>+ Agregar otro teléfono</Text>
            </Pressable>
            <Campo etiqueta="Correo electrónico *" placeholder="correo@ejemplo.com" value={datos.correo} autoCapitalize="none"
              autoCorrect={false} keyboardType="email-address" autoComplete="email" onChangeText={valor => actualizar('correo', valor)} error={errores.correo} />
          </Seccion>

          <Seccion titulo="Acceso">
            <Campo etiqueta="Contraseña *" placeholder="Ingresa tu contraseña" value={datos.contrasena} secureTextEntry={!verContrasena}
              autoCapitalize="none" autoCorrect={false} autoComplete="new-password" error={errores.contrasena} onChangeText={valor => actualizar('contrasena', valor)}
              accion={<Pressable accessibilityRole="button" accessibilityLabel={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} style={estilos.accionEntrada}
                onPress={() => setVerContrasena(actual => !actual)}><Text style={estilos.textoEnlace}>{verContrasena ? 'Ocultar' : 'Mostrar'}</Text></Pressable>} />
            <Campo etiqueta="Confirmar contraseña *" placeholder="Repite tu contraseña" value={datos.confirmarContrasena}
              secureTextEntry={!verContrasena} autoCapitalize="none" autoCorrect={false} onChangeText={valor => actualizar('confirmarContrasena', valor)} error={errores.confirmarContrasena} />
          </Seccion>

          <Pressable accessibilityRole="button" style={({ pressed }) => [estilos.boton, pressed && estilos.botonPulsado]} onPress={registrar}>
            <Text style={estilos.textoBoton}>Crear cuenta</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  barra: { backgroundColor: colores.verde, paddingHorizontal: 24, paddingVertical: 13, borderBottomWidth: 3, borderBottomColor: colores.amarillo },
  marca: { color: colores.amarillo, fontSize: 26, fontWeight: '800', letterSpacing: -1 },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  desplazamiento: { flex: 1 },
  contenido: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 24, paddingBottom: 32, gap: 14 },
  encabezado: { paddingHorizontal: 2, marginBottom: 3, gap: 7 },
  titulo: { fontSize: 32, lineHeight: 37, fontWeight: '800', letterSpacing: -1.1, color: colores.oscuro },
  descripcion: { color: colores.suave, fontSize: 15, lineHeight: 21 },
  obligatorios: { fontSize: 12, color: colores.suave },
  seccion: { backgroundColor: colores.papel, borderWidth: 1, borderColor: colores.borde, borderRadius: 13, padding: 16, gap: 14 },
  tituloSeccion: { color: colores.verde, fontWeight: '700', fontSize: 19, paddingBottom: 10, borderBottomColor: colores.borde, borderBottomWidth: 1 },
  campo: { flex: 1, minWidth: 0, gap: 6 },
  etiqueta: { color: colores.tinta, fontSize: 13, fontWeight: '600' },
  marcoEntrada: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, backgroundColor: colores.papel },
  marcoSelector: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 11, gap: 8, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, backgroundColor: colores.papel },
  entrada: { flex: 1, minHeight: 48, paddingHorizontal: 11, paddingVertical: 9, color: colores.tinta, fontSize: 15 },
  selector: { flex: 1, color: colores.tinta, fontSize: 15, paddingVertical: 10 },
  placeholder: { color: colores.suave },
  flecha: { color: colores.verde, fontSize: 18, fontWeight: '700' },
  fondoModal: { flex: 1, backgroundColor: '#14352888', justifyContent: 'center', padding: 24 },
  listaModal: { maxHeight: '75%', backgroundColor: colores.papel, borderRadius: 14, padding: 18, gap: 10 },
  tituloModal: { color: colores.oscuro, fontWeight: '700', fontSize: 22 },
  opcion: { minHeight: 48, gap: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', borderRadius: 8 },
  opcionSeleccionada: { backgroundColor: colores.fondo },
  textoOpcion: { flex: 1, color: colores.tinta, fontSize: 16 },
  deshabilitado: { backgroundColor: '#F1F4F2' },
  marcoError: { borderColor: colores.rojo },
  error: { color: colores.rojo, fontSize: 12, lineHeight: 17 },
  fila: { flexDirection: 'row', gap: 10 },
  columna: { gap: 14 },
  ayuda: { fontSize: 13, lineHeight: 19, color: colores.suave },
  accionEntrada: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  enlace: { minHeight: 38, justifyContent: 'center', alignSelf: 'flex-start' },
  textoEnlace: { color: colores.verde, fontSize: 14, fontWeight: '700' },
  quitar: { color: colores.rojo, fontSize: 13, fontWeight: '600' },
  boton: { minHeight: 54, borderRadius: 10, backgroundColor: colores.verde, justifyContent: 'center', alignItems: 'center', marginTop: 3 },
  botonPulsado: { backgroundColor: colores.oscuro },
  textoBoton: { color: colores.papel, fontSize: 17, fontWeight: '700' },
});
