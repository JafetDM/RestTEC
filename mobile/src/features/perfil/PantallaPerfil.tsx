import FormularioCliente from '../cliente/FormularioCliente';
import type { DatosCliente, DatosRegistro, ErroresRegistro } from '../registro/registro.models';

interface Props {
  cliente: DatosCliente;
  onGuardar: (datos: DatosRegistro) => Promise<ErroresRegistro>;
  onEliminar: () => void;
  onCerrarSesion: () => void;
  onVolver: () => void;
}

/** Edición del perfil del cliente autenticado. */
export default function PantallaPerfil({ cliente, onGuardar, onEliminar, onCerrarSesion, onVolver }: Props) {
  return <FormularioCliente modo="perfil" cliente={cliente} onGuardar={onGuardar} onEliminar={onEliminar} onSalir={onCerrarSesion} onVolver={onVolver} />;
}
