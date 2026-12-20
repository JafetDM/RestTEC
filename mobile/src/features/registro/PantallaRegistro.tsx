import FormularioCliente from '../cliente/FormularioCliente';
import type { DatosRegistro, ErroresRegistro } from './registro.models';

interface Props {
  onVolver: () => void;
  onRegistrar: (datos: DatosRegistro) => Promise<ErroresRegistro>;
}

/** Alta de cuenta mediante el formulario compartido. */
export default function PantallaRegistro({ onVolver, onRegistrar }: Props) {
  return <FormularioCliente modo="registro" onSalir={onVolver} onGuardar={onRegistrar} />;
}
