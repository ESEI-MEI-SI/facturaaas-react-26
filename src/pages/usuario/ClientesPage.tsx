import { Button } from 'primereact/button'
import { Column } from 'primereact/column'
import { DataTable } from 'primereact/datatable'
import { InputText } from 'primereact/inputtext'
import { Message } from 'primereact/message'
import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useClientes } from '../../hooks/useClientes'
import type { Cliente } from '../../api/types'

interface Aviso {
  mensaje: string
  severidad: 'success' | 'error'
}

/** Listado de clientes propios con filtro por nombre o localidad (H12). */
export function ClientesPage() {
  const { clientes, filtro, cargando, error, buscar, limpiar, recargar } = useClientes()
  const [texto, setTexto] = useState(filtro)
  const navigate = useNavigate()
  const location = useLocation()

  // Mensaje de una sola vez enviado por el formulario al guardar (FR-014). Se lee al montar
  // porque el listado se vuelve a montar al regresar del formulario.
  const [aviso] = useState<Aviso | null>(() => {
    const estado = location.state as { mensaje?: string; severidad?: Aviso['severidad'] } | null
    if (!estado?.mensaje) {
      return null
    }
    return { mensaje: estado.mensaje, severidad: estado.severidad ?? 'success' }
  })

  // Limpia el estado de navegación para que el aviso no reaparezca al recargar.
  useEffect(() => {
    if (location.state) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  const enviarFiltro = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    void buscar(texto)
  }

  const limpiarFiltro = () => {
    setTexto('')
    void limpiar()
  }

  const mensajeVacio =
    filtro === ''
      ? 'Todavía no tienes clientes.'
      : 'Ningún cliente coincide con la búsqueda.'

  return (
    <section>
      <div className="app-pagina__cabecera">
        <h1>Clientes</h1>
        <Button label="Nuevo cliente" onClick={() => navigate('/usuario/clientes/nuevo')} />
      </div>

      {aviso && (
        <div className="app-aviso-exito">
          <Message severity={aviso.severidad} text={aviso.mensaje} />
        </div>
      )}

      <form className="app-filtro" role="search" onSubmit={enviarFiltro}>
        <label className="app-campo__etiqueta" htmlFor="filtro-clientes">
          Buscar por nombre o localidad
        </label>
        <div className="app-filtro__acciones">
          <InputText
            id="filtro-clientes"
            name="filtro"
            value={texto}
            placeholder="Nombre o localidad"
            onChange={(evento) => setTexto(evento.target.value)}
          />
          <Button type="submit" label="Buscar" />
          <Button type="button" label="Limpiar" severity="secondary" outlined onClick={limpiarFiltro} />
        </div>
      </form>

      {error && (
        <div className="app-error-carga">
          <Message severity="error" text={error} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
        </div>
      )}

      <DataTable
        value={clientes}
        dataKey="id"
        loading={cargando}
        emptyMessage={mensajeVacio}
        responsiveLayout="scroll"
      >
        <Column field="nombre" header="Nombre" />
        <Column field="nif" header="NIF" />
        <Column field="localidad" header="Localidad" />
        <Column field="provincia" header="Provincia" />
        <Column field="email" header="Email" />
        <Column field="telefono" header="Teléfono" />
        <Column
          header="Acciones"
          body={(fila: Cliente) => (
            <Button
              label="Editar"
              text
              aria-label={`Editar ${fila.nombre}`}
              onClick={() => navigate(`/usuario/clientes/${fila.id}`)}
            />
          )}
        />
      </DataTable>
    </section>
  )
}
