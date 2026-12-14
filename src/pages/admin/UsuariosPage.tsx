import { Button } from 'primereact/button'
import { Column } from 'primereact/column'
import { DataTable } from 'primereact/datatable'
import { Message } from 'primereact/message'
import { Tag } from 'primereact/tag'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Usuario } from '../../api/types'
import { ConfirmacionDesactivacion } from '../../components/ui/ConfirmacionDesactivacion'
import { useAuth } from '../../context'
import { useAvisoNavegacion } from '../../hooks/useAvisoNavegacion'
import { useUsuarios } from '../../hooks/useUsuarios'

function formatearFecha(valor: string | null): string {
  if (!valor) {
    return '—'
  }
  return new Date(valor).toLocaleString('es-ES')
}

/** Listado y desactivación de usuarios (H3, H4). */
export function UsuariosPage() {
  const { usuarios, cargando, error, errorAccion, recargar, desactivar } = useUsuarios()
  const { usuario: autenticado } = useAuth()
  const navigate = useNavigate()
  const aviso = useAvisoNavegacion()
  const [confirmacion, setConfirmacion] = useState<{ id: number; nombre: string } | null>(null)

  const esPropia = (fila: Usuario) => fila.id === autenticado?.id

  return (
    <section>
      <div className="app-pagina__cabecera">
        <h1>Usuarios</h1>
        <Button label="Nuevo usuario" onClick={() => navigate('/admin/usuarios/nuevo')} />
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

      {usuarios.some(esPropia) && (
        <p className="app-admin__aviso">
          La acción «Borrar» está deshabilitada en tu propia cuenta.
        </p>
      )}

      <DataTable
        value={usuarios}
        dataKey="id"
        loading={cargando}
        emptyMessage="Todavía no hay usuarios registrados."
        responsiveLayout="scroll"
      >
        <Column field="login" header="Login" />
        <Column field="nombre" header="Nombre" />
        <Column field="email" header="Email" />
        <Column
          header="Rol"
          body={(fila: Usuario) => (
            <Tag
              value={fila.rol}
              severity={fila.rol === 'ADMINISTRADOR' ? 'warning' : 'info'}
            />
          )}
        />
        <Column
          header="Estado"
          body={(fila: Usuario) => (
            <Tag
              value={fila.activo ? 'Activo' : 'Inactivo'}
              severity={fila.activo ? 'success' : 'danger'}
            />
          )}
        />
        <Column header="Creado" body={(fila: Usuario) => formatearFecha(fila.fechaCreacion)} />
        <Column
          header="Último acceso"
          body={(fila: Usuario) => formatearFecha(fila.fechaUltimoAcceso)}
        />
        <Column
          header="Acciones"
          body={(fila: Usuario) => (
            <div className="app-admin__acciones">
              <Button
                label="Editar"
                text
                aria-label={`Editar ${fila.login}`}
                onClick={() => navigate(`/admin/usuarios/${fila.id}`)}
              />
              <Button
                label="Borrar"
                text
                severity="danger"
                disabled={esPropia(fila)}
                aria-label={`Borrar ${fila.login}`}
                onClick={() => setConfirmacion({ id: fila.id, nombre: fila.login })}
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
