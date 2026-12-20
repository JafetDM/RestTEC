import FlechaRegreso from '../../componentes/FlechaRegreso';
import BotonPresion from '../../componentes/BotonPresion';
import { useRef, useState, type ReactNode } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView,
  StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { extraerDatosCliente, formatearFecha, validarRegistro, type DatosCliente, type DatosRegistro, type ErroresRegistro } from '../registro/registro.models';
import { provincias } from '../registro/ubicaciones';

import Campo from '../../componentes/Campo';
import { colores, fuentes } from '../../tema';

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
      <BotonPresion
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
      </BotonPresion>
      {error && <Text style={estilos.error}>{error}</Text>}
      <Modal visible={abierto} transparent animationType="fade" onRequestClose={() => setAbierto(false)}>
        <View style={estilos.fondoModal}>
          <BotonPresion style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Cerrar selección" onPress={() => setAbierto(false)} />
          <View style={estilos.listaModal} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={estilos.tituloModal}>{etiqueta.replace(' *', '')}</Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {opciones.map(opcion => (
                <BotonPresion key={opcion} accessibilityRole="button" accessibilityState={{ selected: opcion === valor }}
                  onPress={() => seleccionar(opcion)} style={[estilos.opcion, opcion === valor && estilos.opcionSeleccionada]}>
                  <Text style={estilos.textoOpcion}>{opcion}</Text>
                  {opcion === valor && <Text style={estilos.flecha}>✓</Text>}
                </BotonPresion>
              ))}
            </ScrollView>
            <BotonPresion accessibilityRole="button" style={estilos.enlace} onPress={() => setAbierto(false)}>
              <Text style={estilos.textoEnlace}>Cancelar</Text>
            </BotonPresion>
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

interface PropsComunes {
  onGuardar: (datos: DatosRegistro) => Promise<ErroresRegistro>;
  onSalir: () => void;
}

type PropsFormulario = PropsComunes & (
  { modo: 'registro' } | { modo: 'perfil'; cliente: DatosCliente; onEliminar: () => void; onVolver: () => void }
);

/** Formulario compartido por el alta y la actualización de los datos del cliente. */
export default function FormularioCliente(props: PropsFormulario) {
  const esPerfil = props.modo === 'perfil';
  const [datos, setDatos] = useState<DatosRegistro>(() => props.modo === 'perfil'
    ? { ...props.cliente, telefonos: [...props.cliente.telefonos], contrasena: '', confirmarContrasena: '' }
    : {
      cedula: '', nombre1: '', nombre2: '', apellido1: '', apellido2: '', fechaNacimiento: '',
      provincia: '', canton: '', distrito: '', telefonos: [''], correo: '', contrasena: '', confirmarContrasena: '',
    });
  const [guardando, setGuardando] = useState(false);
  const envioEnCurso = useRef(false);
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

  async function guardar() {
    if (envioEnCurso.current) return;
    Keyboard.dismiss();
    const nuevosErrores = validarRegistro(datos, !esPerfil);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      Alert.alert('Revisa tus datos', 'Completa los campos indicados antes de continuar.');
      return;
    }
    envioEnCurso.current = true;
    setGuardando(true);
    try {
      const erroresGuardado = await props.onGuardar(datos);
      setErrores(erroresGuardado);
      if (Object.keys(erroresGuardado).length > 0) {
        Alert.alert('Revisa tus datos', 'Hay datos que requieren corrección.');
        return;
      }
      setDatos({ ...extraerDatosCliente(datos), contrasena: '', confirmarContrasena: '' });
      setVerContrasena(false);
      if (esPerfil) {
        Alert.alert('Cambios guardados', 'Tu perfil de prueba se actualizó correctamente.');
      } else {
        Alert.alert('Registro de prueba completado', 'Ya puedes iniciar sesión con tu nueva cuenta de prueba.', [
          { text: 'Ir al inicio de sesión', onPress: props.onSalir },
        ], { cancelable: false });
      }
    } catch {
      Alert.alert('No se pudo guardar', 'Intenta nuevamente.');
    } finally {
      envioEnCurso.current = false;
      setGuardando(false);
    }
  }

  function confirmarEliminacion() {
    if (props.modo !== 'perfil' || envioEnCurso.current) return;
    Keyboard.dismiss();
    Alert.alert('¿Eliminar tu cuenta?', 'Se eliminará tu cuenta de prueba y se cerrará la sesión.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: props.onEliminar },
    ]);
  }

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={estilos.barra}>
        {props.modo === 'perfil' ? (
          <BotonPresion accessibilityRole="button" accessibilityLabel="Ir al inicio" disabled={guardando} onPress={props.onVolver} style={estilos.volver}>
            <Text style={estilos.marca}>RestTEC</Text>
          </BotonPresion>
        ) : <Text style={estilos.marca}>RestTEC</Text>}
        <BotonPresion accessibilityRole="button" accessibilityLabel={esPerfil ? 'Cerrar sesión' : 'Volver al inicio de sesión'} onPress={props.onSalir} disabled={guardando} style={estilos.volver}>
          {!esPerfil && <FlechaRegreso color={colores.papel} />}
          <Text style={estilos.textoVolver}>{esPerfil ? 'Cerrar sesión' : 'Volver'}</Text>
        </BotonPresion>
      </View>
      <KeyboardAvoidingView style={estilos.cuerpo} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={estilos.desplazamiento}
          contentContainerStyle={estilos.contenido}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={estilos.encabezado}>
            {props.modo === 'perfil' && (
              <BotonPresion accessibilityRole="button" accessibilityLabel="Inicio" disabled={guardando} onPress={props.onVolver} style={[estilos.enlace, estilos.regreso]}>
                <FlechaRegreso color={colores.verde} />
                <Text style={estilos.textoEnlace}>Inicio</Text>
              </BotonPresion>
            )}
            <Text accessibilityRole="header" style={estilos.titulo}>{esPerfil ? 'Mi perfil' : 'Crea tu cuenta'}</Text>
            <Text style={estilos.descripcion}>{esPerfil ? 'Consulta y actualiza los datos de tu cuenta.' : 'Completa tus datos para hacer pedidos en RestTEC.'}</Text>
            <Text style={estilos.obligatorios}>* Campos obligatorios</Text>
          </View>

          <Seccion titulo="Datos personales">
            <Campo etiqueta={esPerfil ? 'Cédula' : 'Cédula *'} placeholder="Número de identificación" value={datos.cedula} editable={!esPerfil}
              onChangeText={valor => actualizar('cedula', valor.replace(/\D/g, ''))} keyboardType="number-pad" error={errores.cedula} />
            {esPerfil && <Text style={estilos.ayuda}>La cédula identifica tu cuenta.</Text>}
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
                  <BotonPresion accessibilityRole="button" accessibilityLabel={`Eliminar teléfono ${indice + 1}`} style={estilos.accionEntrada}
                    onPress={() => actualizar('telefonos', datos.telefonos.filter((_, i) => i !== indice))}>
                    <Text style={estilos.quitar}>Quitar</Text>
                  </BotonPresion>
                )} />
            ))}
            {errores.telefonos && <Text style={estilos.error}>{errores.telefonos}</Text>}
            <BotonPresion accessibilityRole="button" style={estilos.enlace} onPress={() => actualizar('telefonos', [...datos.telefonos, ''])}>
              <Text style={estilos.textoEnlace}>+ Agregar otro teléfono</Text>
            </BotonPresion>
            <Campo etiqueta="Correo electrónico *" placeholder="correo@ejemplo.com" value={datos.correo} autoCapitalize="none"
              autoCorrect={false} keyboardType="email-address" autoComplete="email" onChangeText={valor => actualizar('correo', valor)} error={errores.correo} />
          </Seccion>

          <Seccion titulo={esPerfil ? "Cambiar contraseña" : "Acceso"}>
            {esPerfil && <Text style={estilos.ayuda}>Deja estos campos vacíos para conservar tu contraseña actual.</Text>}
            <Campo etiqueta={esPerfil ? "Nueva contraseña" : "Contraseña *"} placeholder="Ingresa tu contraseña" value={datos.contrasena} secureTextEntry={!verContrasena}
              autoCapitalize="none" autoCorrect={false} autoComplete="new-password" error={errores.contrasena} onChangeText={valor => actualizar('contrasena', valor)}
              accion={<BotonPresion accessibilityRole="button" accessibilityLabel={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'} style={estilos.accionEntrada}
                onPress={() => setVerContrasena(actual => !actual)}><Text style={estilos.textoEnlace}>{verContrasena ? 'Ocultar' : 'Mostrar'}</Text></BotonPresion>} />
            <Campo etiqueta={esPerfil ? "Confirmar nueva contraseña" : "Confirmar contraseña *"} placeholder="Repite tu contraseña" value={datos.confirmarContrasena}
              secureTextEntry={!verContrasena} autoCapitalize="none" autoCorrect={false} onChangeText={valor => actualizar('confirmarContrasena', valor)} error={errores.confirmarContrasena} />
          </Seccion>

          <BotonPresion accessibilityRole="button" disabled={guardando} accessibilityState={{ disabled: guardando }} style={({ pressed }) => [estilos.boton, pressed && estilos.botonPulsado]} onPress={guardar}>
            <Text style={estilos.textoBoton}>{guardando ? 'Guardando…' : esPerfil ? 'Guardar cambios' : 'Crear cuenta'}</Text>
          </BotonPresion>
          {esPerfil && (
            <Seccion titulo="Cuenta">
              <Text style={estilos.ayuda}>Al eliminar tu cuenta, se cerrará la sesión.</Text>
              <BotonPresion accessibilityRole="button" disabled={guardando} style={estilos.botonEliminar} onPress={confirmarEliminacion}>
                <Text style={estilos.textoEliminar}>Eliminar cuenta</Text>
              </BotonPresion>
            </Seccion>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colores.verde, paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: colores.amarillo },
  marca: { color: colores.amarillo, fontSize: 26, fontFamily: fuentes.extrabold, letterSpacing: -1 },
  volver: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4 },
  textoVolver: { color: colores.papel, fontSize: 15, fontFamily: fuentes.semibold },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  desplazamiento: { flex: 1 },
  contenido: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 24, paddingBottom: 32, gap: 14 },
  encabezado: { paddingHorizontal: 2, marginBottom: 3, gap: 7 },
  titulo: { fontSize: 32, lineHeight: 37, fontFamily: fuentes.extrabold, letterSpacing: -1.1, color: colores.oscuro },
  descripcion: { fontFamily: fuentes.regular, color: colores.suave, fontSize: 15, lineHeight: 21 },
  obligatorios: { fontFamily: fuentes.regular, fontSize: 12, color: colores.suave },
  seccion: { backgroundColor: colores.papel, borderWidth: 1, borderColor: colores.borde, borderRadius: 13, padding: 16, gap: 14 },
  tituloSeccion: { color: colores.verde, fontFamily: fuentes.bold, fontSize: 19, paddingBottom: 10, borderBottomColor: colores.borde, borderBottomWidth: 1 },
  campo: { flex: 1, minWidth: 0, gap: 6 },
  etiqueta: { color: colores.tinta, fontSize: 13, fontFamily: fuentes.semibold },
  marcoSelector: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 11, gap: 8, borderWidth: 1, borderColor: colores.borde, borderRadius: 8, backgroundColor: colores.papel },
  selector: { fontFamily: fuentes.regular, flex: 1, color: colores.tinta, fontSize: 15, paddingVertical: 10 },
  placeholder: { color: colores.suave },
  flecha: { color: colores.verde, fontSize: 18, fontFamily: fuentes.bold },
  fondoModal: { flex: 1, backgroundColor: '#14352888', justifyContent: 'center', padding: 24 },
  listaModal: { maxHeight: '75%', backgroundColor: colores.papel, borderRadius: 14, padding: 18, gap: 10 },
  tituloModal: { color: colores.oscuro, fontFamily: fuentes.bold, fontSize: 22 },
  opcion: { minHeight: 48, gap: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', borderRadius: 8 },
  opcionSeleccionada: { backgroundColor: colores.fondo },
  textoOpcion: { fontFamily: fuentes.regular, flex: 1, color: colores.tinta, fontSize: 16 },
  deshabilitado: { backgroundColor: '#F1F4F2' },
  marcoError: { borderColor: colores.rojo },
  error: { fontFamily: fuentes.regular, color: colores.rojo, fontSize: 12, lineHeight: 17 },
  fila: { flexDirection: 'row', gap: 10 },
  columna: { gap: 14 },
  ayuda: { fontFamily: fuentes.regular, fontSize: 13, lineHeight: 19, color: colores.suave },
  accionEntrada: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  enlace: { minHeight: 38, justifyContent: 'center', alignSelf: 'flex-start' },
  regreso: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  textoEnlace: { color: colores.verde, fontSize: 14, fontFamily: fuentes.bold },
  quitar: { color: colores.rojo, fontSize: 13, fontFamily: fuentes.semibold },
  boton: { minHeight: 54, borderRadius: 10, backgroundColor: colores.verde, justifyContent: 'center', alignItems: 'center', marginTop: 3 },
  botonPulsado: { backgroundColor: colores.oscuro },
  botonEliminar: { minHeight: 48, borderWidth: 1, borderColor: colores.rojo, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  textoEliminar: { color: colores.rojo, fontSize: 16, fontFamily: fuentes.bold },
  textoBoton: { color: colores.papel, fontSize: 17, fontFamily: fuentes.bold },
});
