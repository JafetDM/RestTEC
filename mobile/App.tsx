import { useEffect, useRef, useState } from 'react';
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
import PantallaFeedback from './src/features/feedback/PantallaFeedback';
import { crearFeedback, feedbackDelPedido, validarFeedback, type DatosFeedback, type Feedback } from './src/features/feedback/feedback.models';
import PantallaInicio from './src/features/inicio/PantallaInicio';
import PantallaMisPedidos, { type FiltroPedidos } from './src/features/pedidos/PantallaMisPedidos';
import PantallaPerfil from './src/features/perfil/PantallaPerfil';
import PantallaRestaurantes from './src/features/restaurantes/PantallaRestaurantes';
import PantallaMesas from './src/features/restaurantes/PantallaMesas';
import PantallaMenu from './src/features/menu/PantallaMenu';
import PantallaCarrito from './src/features/carrito/PantallaCarrito';
import PantallaConfirmacion, { PantallaPedidoConfirmado } from './src/features/pedidos/PantallaConfirmacion';
import { crearPedidosPrueba } from './src/features/pedidos/pedidos.datos-prueba';
import { aplicarPedidos, crearPedido, validarPedido, type PedidoConfirmado } from './src/features/pedidos/pedidos.models';
import { menuRestaurante } from './src/features/menu/menu.datos-prueba';
import { agregarPlato, disminuirPlato, eliminarPlato, type LineaCarrito } from './src/features/menu/menu.models';
import { crearRestaurantesPrueba } from './src/features/restaurantes/restaurantes.datos-prueba';
import type { Restaurante, SeleccionMesa } from './src/features/restaurantes/restaurantes.models';
import { actualizarCuenta, autenticarClientePrueba, crearCuenta, cuentaInicial, validarUnicidad, type CuentaPrueba } from './src/features/cliente/cuentas.prueba';
import type { CredencialesCliente } from './src/features/login/login.models';
import type { DatosRegistro, ErroresRegistro } from './src/features/registro/registro.models';

/** Punto de entrada y navegación inicial de la aplicación móvil. */
export default function App() {
  const [pantalla, setPantalla] = useState<'login' | 'registro' | 'inicio' | 'misPedidos' | 'detallePedido' | 'feedback' | 'perfil' | 'restaurantes' | 'mesas' | 'menu' | 'carrito' | 'confirmacion' | 'pedidoConfirmado'>('login');
  const [restaurantesBase, setRestaurantes] = useState<Restaurante[]>(() => crearRestaurantesPrueba(Date.now()));
  const [ahora, setAhora] = useState(Date.now);
  const [idRestaurante, setIdRestaurante] = useState<number | null>(null);
  const [comensales, setComensales] = useState(1);
  const [seleccionMesa, setSeleccionMesa] = useState<SeleccionMesa | null>(null);
  const [carrito, setCarrito] = useState<LineaCarrito[]>([]);
  const [observaciones, setObservaciones] = useState('');
  const [pedidos, setPedidos] = useState<PedidoConfirmado[]>(() => crearPedidosPrueba(Date.now(), cuentaInicial.datos.cedula));
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [filtroPedidos, setFiltroPedidos] = useState<FiltroPedidos>('ACTIVOS');
  const [idPedidoConfirmado, setIdPedidoConfirmado] = useState<number | null>(null);
  const confirmando = useRef(false);
  const restaurantes = aplicarPedidos(restaurantesBase, pedidos);
  const restauranteSeleccionado = restaurantes.find(restaurante => restaurante.idRestaurante === idRestaurante);
  const [cuentas, setCuentas] = useState<CuentaPrueba[]>([cuentaInicial]);
  const [cedulaSesion, setCedulaSesion] = useState<string | null>(null);
  const cuentaSesion = cuentas.find(cuenta => cuenta.datos.cedula === cedulaSesion);
  const pedidosCliente = pedidos.filter(pedido => pedido.cedulaCliente === cuentaSesion?.datos.cedula);
  const pedidoSeleccionado = pedidosCliente.find(pedido => pedido.idPedido === idPedidoConfirmado);
  const [fuentesCargadas, errorFuentes] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  });

  useEffect(() => {
    if (pantalla === 'login' || pantalla === 'inicio') return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pantalla === 'registro') setPantalla('login');
      else if (pantalla === 'menu') setPantalla('mesas');
      else if (pantalla === 'carrito') setPantalla('menu');
      else if (pantalla === 'confirmacion') setPantalla('carrito');
      else if (pantalla === 'detallePedido') volverMisPedidos();
      else if (pantalla === 'feedback') setPantalla('detallePedido');
      else if (pantalla === 'mesas' || pantalla === 'pedidoConfirmado') volverRestaurantes();
      else volverInicio();
      return true;
    });
    return () => suscripcion.remove();
  }, [pantalla]);

  useEffect(() => {
    const temporizador = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(temporizador);
  }, []);

  async function iniciarSesion(credenciales: CredencialesCliente): Promise<boolean> {
    const cuenta = await autenticarClientePrueba(cuentas, credenciales);
    if (!cuenta) return false;
    const instante = Date.now();
    setRestaurantes(crearRestaurantesPrueba(instante));
    setAhora(instante);
    setCedulaSesion(cuenta.datos.cedula);
    setFiltroPedidos('ACTIVOS');
    setPantalla('inicio');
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

  function limpiarNavegacion() {
    setIdPedidoConfirmado(null);
    setIdRestaurante(null);
    setSeleccionMesa(null);
    setCarrito([]);
    setObservaciones('');
    setComensales(1);
  }

  function cerrarSesion() {
    setCedulaSesion(null);
    limpiarNavegacion();
    setFiltroPedidos('ACTIVOS');
    setPantalla('login');
  }

  function eliminarPerfil() {
    setCuentas(actual => actual.filter(cuenta => cuenta.datos.cedula !== cedulaSesion));
    cerrarSesion();
    Alert.alert('Cuenta eliminada', 'Se eliminó tu cuenta de prueba.');
  }

  function seleccionarRestaurante(id: number) {
    limpiarNavegacion();
    setIdRestaurante(id);
    setPantalla('mesas');
  }

  function volverInicio() {
    limpiarNavegacion();
    setPantalla('inicio');
  }

  function volverRestaurantes() {
    limpiarNavegacion();
    setPantalla('restaurantes');
  }

  function volverMisPedidos() {
    limpiarNavegacion();
    setPantalla('misPedidos');
  }

  function abrirMisPedidos() {
    setFiltroPedidos('ACTIVOS');
    volverMisPedidos();
  }

  function abrirDetallePedido(idPedido: number) {
    const pedido = pedidosCliente.find(item => item.idPedido === idPedido);
    if (!pedido) return;
    limpiarNavegacion();
    setIdPedidoConfirmado(idPedido);
    setFiltroPedidos(pedido.estado === 'ENTREGADO' ? 'ENTREGADOS' : 'ACTIVOS');
    setAhora(Date.now());
    setPantalla('detallePedido');
  }

  function abrirFeedback() {
    if (pedidoSeleccionado?.estado === 'ENTREGADO') setPantalla('feedback');
  }

  function revisarPedido() {
    if (carrito.length === 0) return;
    confirmando.current = false;
    setPantalla('confirmacion');
  }

  function confirmarPedido() {
    if (confirmando.current || !cuentaSesion || !restauranteSeleccionado || !seleccionMesa) return;
    const instante = Date.now();
    const menu = menuRestaurante(restauranteSeleccionado.idRestaurante);
    const error = validarPedido(restauranteSeleccionado, seleccionMesa, menu, carrito, instante);
    if (error) {
      Alert.alert('Revisa tu pedido', error);
      return;
    }
    confirmando.current = true;
    const pedido = crearPedido(Math.max(2000, ...pedidos.map(item => item.idPedido)) + 1, cuentaSesion.datos.cedula, restauranteSeleccionado, seleccionMesa, menu, carrito, instante, observaciones);
    setPedidos(actual => [...actual, pedido]);
    setIdPedidoConfirmado(pedido.idPedido);
    setCarrito([]);
    setObservaciones('');
    setSeleccionMesa(null);
    setPantalla('pedidoConfirmado');
  }

  function guardarFeedback(pedido: PedidoConfirmado, datos: DatosFeedback): string | null {
    if (!cuentaSesion) return 'Inicia sesión para guardar tu calificación.';
    const cedula = cuentaSesion.datos.cedula;
    const error = validarFeedback(pedido, cedula, datos, feedbacks);
    if (error) return error;
    const instante = Date.now();
    setFeedbacks(actual => {
      if (validarFeedback(pedido, cedula, datos, actual)) return actual;
      const id = Math.max(0, ...actual.map(item => item.idFeedback)) + 1;
      return [...actual, crearFeedback(id, pedido, datos, instante)];
    });
    return null;
  }

  if (!fuentesCargadas && !errorFuentes) {
    return <View style={estilos.carga}><ActivityIndicator color={colores.amarillo} size="large" /></View>;
  }

  function contenido() {
    if (pantalla === 'registro') {
      return <PantallaRegistro onVolver={() => setPantalla('login')} onRegistrar={registrarCliente} />;
    }
    if (cuentaSesion) {
      switch (pantalla) {
        case 'inicio':
          return <PantallaInicio nombre={cuentaSesion.datos.nombre1} onRestaurantes={volverRestaurantes}
            onPerfil={() => setPantalla('perfil')} onPedidos={abrirMisPedidos} onCerrarSesion={cerrarSesion} />;
        case 'misPedidos':
          return <PantallaMisPedidos pedidos={pedidosCliente} feedbacks={feedbacks.filter(item => item.cedulaCliente === cuentaSesion.datos.cedula)}
            filtro={filtroPedidos} onFiltro={setFiltroPedidos}
            onInicio={volverInicio} onRestaurantes={volverRestaurantes} onVerPedido={abrirDetallePedido} />;
        case 'perfil':
          return <PantallaPerfil cliente={cuentaSesion.datos} onGuardar={guardarPerfil} onEliminar={eliminarPerfil}
            onCerrarSesion={cerrarSesion} onVolver={volverInicio} />;
        case 'feedback': {
          const pedido = pedidoSeleccionado;
          if (pedido?.estado === 'ENTREGADO') return <PantallaFeedback pedido={pedido} feedbacks={feedbackDelPedido(feedbacks, pedido)}
            onGuardar={datos => guardarFeedback(pedido, datos)} onVolver={() => setPantalla('detallePedido')} onInicio={volverInicio} />;
          break;
        }
        case 'pedidoConfirmado':
        case 'detallePedido': {
          const pedido = pedidoSeleccionado;
          if (pedido) return <PantallaPedidoConfirmado pedido={pedido} ahora={ahora} onInicio={volverInicio} desdeMisPedidos={pantalla === 'detallePedido'} feedbacks={feedbackDelPedido(feedbacks, pedido)}
            onFeedback={pedido.estado === 'ENTREGADO' ? abrirFeedback : undefined}
            onVerEstado={pantalla === 'pedidoConfirmado' ? () => abrirDetallePedido(pedido.idPedido) : undefined}
            onFinalizar={pantalla === 'detallePedido' ? volverMisPedidos : volverRestaurantes} />;
          break;
        }
        case 'confirmacion':
          if (restauranteSeleccionado && seleccionMesa) {
            const mesa = restauranteSeleccionado.mesas.find(item => item.numeroMesa === seleccionMesa.numeroMesa);
            if (!mesa) break;
            return <PantallaConfirmacion restaurante={restauranteSeleccionado.nombre} seleccion={seleccionMesa} capacidad={mesa.capacidad}
              menu={menuRestaurante(restauranteSeleccionado.idRestaurante)} carrito={carrito}
              onComensales={cantidad => {
                setComensales(cantidad);
                setSeleccionMesa(actual => actual ? { ...actual, comensales: cantidad } : null);
              }}
              onInicio={volverInicio} observaciones={observaciones} onObservaciones={setObservaciones}
              onVolver={() => setPantalla('carrito')} onConfirmar={confirmarPedido} />;
          }
          break;
        case 'carrito':
          if (restauranteSeleccionado && seleccionMesa) {
            return <PantallaCarrito restaurante={restauranteSeleccionado} seleccion={seleccionMesa}
              menu={menuRestaurante(restauranteSeleccionado.idRestaurante)} carrito={carrito}
              onAgregar={idPlato => setCarrito(actual => agregarPlato(actual, idPlato))}
              onDisminuir={idPlato => setCarrito(actual => disminuirPlato(actual, idPlato))}
              onEliminar={idPlato => setCarrito(actual => eliminarPlato(actual, idPlato))}
              onVolver={() => setPantalla('menu')} onInicio={volverInicio} onContinuar={revisarPedido} />;
          }
          break;
        case 'menu':
          if (restauranteSeleccionado && seleccionMesa) {
            const menu = menuRestaurante(restauranteSeleccionado.idRestaurante);
            return <PantallaMenu restaurante={restauranteSeleccionado} seleccion={seleccionMesa} menu={menu} carrito={carrito}
              onAgregar={(idPlato, cantidad) => setCarrito(actual => agregarPlato(actual, idPlato, cantidad))} onVolver={() => setPantalla('mesas')} onInicio={volverInicio} onVerCarrito={() => setPantalla('carrito')} />;
          }
          break;
        case 'mesas':
          if (restauranteSeleccionado) {
            return <PantallaMesas restaurante={restauranteSeleccionado} ahora={ahora} comensales={comensales} seleccion={seleccionMesa}
              onComensales={setComensales} onSeleccionar={setSeleccionMesa} onVolver={volverRestaurantes} onInicio={volverInicio} onContinuar={() => setPantalla('menu')} />;
          }
          break;
        case 'restaurantes':
          return <PantallaRestaurantes restaurantes={restaurantes} ahora={ahora} onSeleccionar={seleccionarRestaurante}
            onInicio={volverInicio} />;
      }
    }
    return <PantallaLogin onRegistro={() => setPantalla('registro')} onIniciarSesion={iniciarSesion} />;
  }

  return <SafeAreaProvider>{contenido()}</SafeAreaProvider>;
}

const estilos = StyleSheet.create({
  carga: { flex: 1, backgroundColor: colores.oscuro, alignItems: 'center', justifyContent: 'center' },
});
