import { Pressable, type PressableProps } from 'react-native';

interface Props extends PressableProps {
  colorPulsado?: string;
}

/** Añade respuesta visual durante la pulsación y respeta los estilos propios del botón. */
export default function BotonPresion({ style, colorPulsado, ...props }: Props) {
  return (
    <Pressable {...props} style={estado => [
      typeof style === 'function' ? style(estado) : style,
      estado.pressed && !props.disabled && (colorPulsado
        ? { backgroundColor: colorPulsado }
        : typeof style !== 'function' && { opacity: 0.7 }),
    ]} />
  );
}
