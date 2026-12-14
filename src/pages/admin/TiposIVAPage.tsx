import { Button } from 'primereact/button'
import { Column } from 'primereact/column'
import { DataTable } from 'primereact/datatable'
import { Message } from 'primereact/message'
import { Tag } from 'primereact/tag'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { TipoIVA } from '../../api/types'
import { ConfirmacionDesactivacion } from '../../components/ui/ConfirmacionDesactivacion'
import { useAvisoNavegacion } from '../../hooks/useAvisoNavegacion'
import { useTiposIVA } from '../../hooks/useTiposIVA'

/** Listado y desactivación de tipos de IVA (H5, H6). */
export function TiposIVAPage() {
  const { tipos, cargando, error, errorAccion, recargar, desactivar } = useTiposIVA()
  const navigate = useNavigate()
  const aviso = useAvisoNavegacion()
  const [confirmacion, setConfirmacion] = useState<{ id: number; nombre: string } | null>(null)

  return (
    <section>
      <div className="app-pagina__cabecera">
        <h1>Tipos de IVA</h1>
        <Button label="Nuevo tipo" onClick={() => navigate('/admin/tipos-iva/nuevo')} />
      </div>

      {aviso && (
        <div className="app-aviso-exito">
          <Message severity={aviso.severidad} text={aviso.mensaje} />
        </div>
      )}

      {error && (
        <div className="app-error-carga">
          <Message severity="error" text={error} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
        </div>
      )}

      {errorAccion && <Message severity="error" text={errorAccion} />}

      <DataTable
        value={tipos}
        dataKey="id"
        loading={cargando}
        emptyMessage="Todavía no hay tipos de IVA."
        responsiveLayout="scroll"
      >
        <Column field="descripcion" header="Descripción" />
        <Column
          header="Porcentaje"
          body={(fila: TipoIVA) => `${fila.porcentaje} %`}
        />
        <Column
          header="Estado"
          body={(fila: TipoIVA) => (
            <Tag
              value={fila.activo ? 'Activo' : 'Inactivo'}
              severity={fila.activo ? 'success' : 'danger'}
            />
          )}
        />
        <Column
          header="Acciones"
          body={(fila: TipoIVA) => (
            <div className="app-admin__acciones">
              <Button
                label="Editar"
                text
                aria-label={`Editar ${fila.descripcion}`}
                onClick={() => navigate(`/admin/tipos-iva/${fila.id}`)}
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
