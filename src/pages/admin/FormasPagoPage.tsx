import { Button } from 'primereact/button'
import { Column } from 'primereact/column'
import { DataTable } from 'primereact/datatable'
import { Dropdown } from 'primereact/dropdown'
import { Message } from 'primereact/message'
import { Tag } from 'primereact/tag'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { FormaPago } from '../../api/types'
import { ConfirmacionDesactivacion } from '../../components/ui/ConfirmacionDesactivacion'
import { useAvisoNavegacion } from '../../hooks/useAvisoNavegacion'
import { useFormasPago } from '../../hooks/useFormasPago'
import { useUsuarios } from '../../hooks/useUsuarios'

/** Formas de pago del usuario elegido en el selector (H7, H8). */
export function FormasPagoPage() {
  const { usuarios } = useUsuarios()
  const [parametros, setParametros] = useSearchParams()
  const navigate = useNavigate()
  const aviso = useAvisoNavegacion()
  const [confirmacion, setConfirmacion] = useState<{ id: number; nombre: string } | null>(null)

  const usuarioIdParam = parametros.get('usuarioId')
  const usuarioId = usuarioIdParam !== null ? Number(usuarioIdParam) : null

  const { formas, cargando, error, errorAccion, recargar, desactivar } = useFormasPago(usuarioId)

  const opciones = usuarios.map((usuario) => ({
    label: `${usuario.nombre} (${usuario.login})`,
    value: usuario.id,
  }))

  const elegirUsuario = (valor: number | null) => {
    if (valor === null) {
      setParametros({})
      return
    }
    setParametros({ usuarioId: String(valor) })
  }

  return (
    <section>
      <div className="app-pagina__cabecera">
        <h1>Formas de pago</h1>
        <Button
          label="Nueva forma"
          disabled={usuarioId === null}
          onClick={() => navigate(`/admin/formas-pago/nuevo?usuarioId=${usuarioId}`)}
        />
      </div>

      {aviso && (
        <div className="app-aviso-exito">
          <Message severity={aviso.severidad} text={aviso.mensaje} />
        </div>
      )}

      <div className="app-admin__selector">
        <div className="app-campo">
          <label className="app-campo__etiqueta" htmlFor="formas-usuario">
            Usuario
          </label>
          <Dropdown
            inputId="formas-usuario"
            value={usuarioId}
            options={opciones}
            placeholder="Elige un usuario"
            onChange={(evento) =>
              elegirUsuario(typeof evento.value === 'number' ? evento.value : null)
            }
          />
        </div>
      </div>

      {usuarioId === null && (
        <p className="app-admin__aviso">Elige un usuario para ver y gestionar sus formas de pago.</p>
      )}

      {error && (
        <div className="app-error-carga">
          <Message severity="error" text={error} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
        </div>
      )}

      {errorAccion && <Message severity="error" text={errorAccion} />}

      <DataTable
        value={formas}
        dataKey="id"
        loading={cargando}
        emptyMessage={
          usuarioId === null
            ? 'Selecciona un usuario.'
            : 'Este usuario todavía no tiene formas de pago.'
        }
        responsiveLayout="scroll"
      >
        <Column field="descripcion" header="Descripción" />
        <Column field="numeroPagos" header="Número de pagos" />
        <Column field="periodicidadDias" header="Periodicidad (días)" />
        <Column
          header="Estado"
          body={(fila: FormaPago) => (
            <Tag
              value={fila.activa ? 'Activa' : 'Inactiva'}
              severity={fila.activa ? 'success' : 'danger'}
            />
          )}
        />
        <Column
          header="Acciones"
          body={(fila: FormaPago) => (
            <div className="app-admin__acciones">
              <Button
                label="Editar"
                text
                aria-label={`Editar ${fila.descripcion}`}
                onClick={() => navigate(`/admin/formas-pago/${fila.id}`)}
              />
              <Button
                label="Borrar"
                text
                severity="danger"
                aria-label={`Borrar ${fila.descripcion}`}
                onClick={() => setConfirmacion({ id: fila.id, nombre: fila.descripcion })}
              />
            </div>
          )}
        />
      </DataTable>

      {confirmacion && (
        <ConfirmacionDesactivacion
          visible
          nombre={confirmacion.nombre}
          onCancelar={() => setConfirmacion(null)}
          onConfirmar={() => {
            void desactivar(confirmacion.id)
            setConfirmacion(null)
          }}
        />
      )}
    </section>
  )
}
