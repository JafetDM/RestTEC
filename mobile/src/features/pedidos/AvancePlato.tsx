import { StyleSheet, Text, View } from 'react-native';
import { colores, fuentes } from '../../tema';
import { calcularAvancePlato, textoAvance } from './avance.models';
import type { PedidoConfirmado, PlatoPedido } from './pedidos.models';
import { formatoPrecio } from '../menu/menu.models';

/** Barra de preparación estimada de una línea del pedido. */
export default function AvancePlato({ pedido, plato, ahora }: { pedido: PedidoConfirmado; plato: PlatoPedido; ahora: number }) {
  const avance = calcularAvancePlato(pedido, plato, ahora);
  const listo = avance.estado === 'LISTO';
  const esperando = avance.estado === 'ESPERANDO_CONFIRMACION';
  const sinEstimacion = avance.estado === 'SIN_ESTIMACION';
  const color = esperando ? colores.rojo : listo ? colores.verde : avance.porcentaje >= 80 ? colores.amarillo : colores.verde;

  return (
    <View style={estilos.plato}>
      <View style={estilos.fila}>
        <Text style={estilos.nombre}>{plato.cantidad} × {plato.nombre}</Text>
        <Text style={estilos.precio}>{formatoPrecio(plato.cantidad * plato.precio)}</Text>
      </View>
      {!sinEstimacion && (
        <>
          <View style={estilos.fila}>
            <Text style={estilos.etiqueta}>{listo ? 'Completado' : 'Avance estimado'}</Text>
            <Text style={[estilos.porcentaje, esperando && estilos.espera]}>{avance.porcentaje}%</Text>
          </View>
          <View style={estilos.pista} accessibilityRole="progressbar"
            accessibilityLabel={'Avance de ' + plato.nombre} accessibilityValue={{ min: 0, max: 100, now: avance.porcentaje }}>
            <View style={[estilos.barra, { width: avance.porcentaje + '%', backgroundColor: color }]} />
          </View>
        </>
      )}
      <Text style={[estilos.descripcion, esperando && estilos.espera, listo && estilos.listo]}>{textoAvance(avance)}</Text>
      {!listo && !sinEstimacion && (
        <Text style={estilos.descripcion}>{100 - avance.porcentaje}% restante · {plato.tiempoEstimado ?? plato.tiempoPreparacion} min estimados</Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  plato: { borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 13, gap: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  nombre: { color: colores.tinta, fontSize: 16, fontFamily: fuentes.semibold, flex: 1, minWidth: 0 },
  precio: { color: colores.verde, fontSize: 17, fontFamily: fuentes.bold },
  etiqueta: { color: colores.suave, fontSize: 13, fontFamily: fuentes.semibold },
  porcentaje: { color: colores.verde, fontSize: 16, fontFamily: fuentes.bold },
  pista: { height: 10, borderRadius: 5, backgroundColor: colores.fondo, overflow: 'hidden' },
  barra: { height: '100%', borderRadius: 5 },
  descripcion: { color: colores.suave, fontSize: 13, fontFamily: fuentes.regular, lineHeight: 18 },
  espera: { color: colores.rojo, fontFamily: fuentes.semibold },
  listo: { color: colores.verde, fontFamily: fuentes.semibold },
});
