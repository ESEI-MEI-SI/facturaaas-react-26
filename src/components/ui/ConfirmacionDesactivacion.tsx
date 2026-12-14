import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'

interface Props {
  visible: boolean
  nombre: string
  onConfirmar: () => void
  onCancelar: () => void
}

/** Confirmación compartida para las desactivaciones lógicas (FR-005). */
export function ConfirmacionDesactivacion({ visible, nombre, onConfirmar, onCancelar }: Props) {
  return (
    <Dialog
      visible={visible}
      header="Confirmar desactivación"
      modal
      style={{ width: '28rem' }}
      onHide={onCancelar}
      footer={
        <div className="app-admin__acciones">
          <Button label="Cancelar" severity="secondary" outlined onClick={onCancelar} />
          <Button label="Desactivar" severity="danger" onClick={onConfirmar} />
        </div>
      }
    >
      <p>
        ¿Seguro que quieres desactivar «{nombre}»? Dejará de estar disponible, pero podrás volver a
        activarlo editándolo.
      </p>
    </Dialog>
  )
}
