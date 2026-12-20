import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import BotonPresion from '../../componentes/BotonPresion';
import { colores, fuentes } from '../../tema';
import BarraCliente from '../restaurantes/BarraCliente';

interface Props {
  nombre: string;
  onRestaurantes: () => void;
  onPerfil: () => void;
  onPedidos: () => void;
  onCerrarSesion: () => void;
}

/** Inicio del cliente autenticado con acceso a sus principales secciones. */
export default function PantallaInicio({ nombre, onRestaurantes, onPerfil, onPedidos, onCerrarSesion }: Props) {
  const opciones = [
    { titulo: 'Restaurantes', descripcion: 'Elige una mesa y realiza tu pedido.', onPress: onRestaurantes },
    { titulo: 'Mis pedidos', descripcion: 'Consulta los pedidos que has realizado.', onPress: onPedidos },
    { titulo: 'Mi perfil', descripcion: 'Consulta y edita tus datos.', onPress: onPerfil },
  ];

  return (
    <SafeAreaView style={estilos.seguro} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />
      <BarraCliente accion="Cerrar sesión" onAccion={onCerrarSesion} />
      <ScrollView style={estilos.cuerpo} contentContainerStyle={estilos.contenido}>
        <View style={estilos.encabezado}>
          <Text accessibilityRole="header" style={estilos.titulo}>¡Hola, {nombre}!</Text>
          <Text style={[estilos.descripcion, estilos.saludo]}>¿Qué deseas hacer hoy?</Text>
        </View>
        <View style={estilos.opciones}>
          {opciones.map((opcion, indice) => (
            <BotonPresion key={opcion.titulo} accessibilityRole="button" accessibilityLabel={opcion.titulo} onPress={opcion.onPress}
              colorPulsado={indice === 0 ? colores.oscuro : colores.borde}
              style={[estilos.tarjeta, indice === 0 && estilos.principal]}>
              <View style={estilos.informacion}>
                <Text style={[estilos.opcion, indice === 0 && estilos.tituloPrincipal]}>{opcion.titulo}</Text>
                <Text style={[estilos.descripcion, estilos.descripcionOpcion, indice === 0 && estilos.textoPrincipal]}>{opcion.descripcion}</Text>
              </View>
              <View accessible={false} style={[estilos.linea, indice === 0 && estilos.lineaPrincipal]} />
            </BotonPresion>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  seguro: { flex: 1, backgroundColor: colores.oscuro },
  cuerpo: { flex: 1, backgroundColor: colores.fondo },
  contenido: { flexGrow: 1, width: '100%', maxWidth: 620, alignSelf: 'center', padding: 18, paddingTop: 28, paddingBottom: 50, gap: 24 },
  opciones: { gap: 25 },
  encabezado: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 16 },
  titulo: { color: colores.oscuro, fontSize: 42, lineHeight: 50, fontFamily: fuentes.extrabold, letterSpacing: -1.3, textAlign: 'center' },
  saludo: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  descripcion: { color: colores.suave, fontSize: 15, lineHeight: 21, fontFamily: fuentes.regular },
  tarjeta: { width: '85%', maxWidth: 360, alignSelf: 'center', backgroundColor: colores.papel, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 15, minHeight: 100, gap: 12, alignItems: 'center', justifyContent: 'center' },
  principal: { backgroundColor: colores.verde, borderColor: colores.verde },
  informacion: { width: '100%', alignItems: 'center', gap: 5 },
  opcion: { color: colores.verde, fontSize: 22, fontFamily: fuentes.bold, textAlign: 'center' },
  tituloPrincipal: { color: colores.amarillo },
  textoPrincipal: { color: colores.papel },
  descripcionOpcion: { textAlign: 'center' },
  linea: { width: '65%', height: 2, borderRadius: 1, backgroundColor: colores.borde },
  lineaPrincipal: { backgroundColor: colores.amarillo },
});
