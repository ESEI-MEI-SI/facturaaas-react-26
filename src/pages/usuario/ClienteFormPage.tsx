import { Button } from 'primereact/button'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError, type ClienteInput } from '../../api/types'
import { esEmailValido } from '../../api/validacion'
import { CampoTexto } from '../../components/ui/CampoTexto'
import { ErrorNotice } from '../../components/ui/ErrorNotice'
import { useCliente } from '../../hooks/useCliente'

type CampoCliente =
  | 'nombre'
  | 'nif'
  | 'domicilio'
  | 'localidad'
  | 'codigoPostal'
  | 'provincia'
  | 'email'
  | 'telefono'
  | 'cuentaBancaria'

type Formulario = Record<CampoCliente, string>

const ORDEN: CampoCliente[] = [
  'nombre',
  'nif',
  'domicilio',
  'localidad',
  'codigoPostal',
  'provincia',
  'email',
  'telefono',
  'cuentaBancaria',
]

const ETIQUETAS: Record<CampoCliente, string> = {
  nombre: 'Nombre',
  nif: 'NIF',
  domicilio: 'Domicilio',
  localidad: 'Localidad',
  codigoPostal: 'Código postal',
  provincia: 'Provincia',
  email: 'Email',
  telefono: 'Teléfono',
  cuentaBancaria: 'Cuenta bancaria',
}

const MAXIMOS: Record<CampoCliente, number> = {
  nombre: 200,
  nif: 20,
  domicilio: 200,
  localidad: 100,
  codigoPostal: 10,
  provincia: 100,
  email: 100,
  telefono: 20,
  cuentaBancaria: 50,
}

const OBLIGATORIOS: CampoCliente[] = ['nombre', 'nif']

const FORMULARIO_VACIO: Formulario = {
  nombre: '',
  nif: '',
  domicilio: '',
  localidad: '',
  codigoPostal: '',
  provincia: '',
  email: '',
  telefono: '',
  cuentaBancaria: '',
}

function opcional(valor: string): string | null {
  const limpio = valor.trim()
  return limpio === '' ? null : limpio
}

/** Convierte el formulario en los datos que espera el backend (vacíos como `null`). */
function aDatos(formulario: Formulario): ClienteInput {
  return {
    nombre: formulario.nombre.trim(),
    nif: formulario.nif.trim(),
    domicilio: opcional(formulario.domicilio),
    localidad: opcional(formulario.localidad),
    codigoPostal: opcional(formulario.codigoPostal),
    provincia: opcional(formulario.provincia),
    email: opcional(formulario.email),
    telefono: opcional(formulario.telefono),
    cuentaBancaria: opcional(formulario.cuentaBancaria),
  }
}

/** Alta y edición de un cliente (H13). */
export function ClienteFormPage() {
  const { id: idParam } = useParams()
  const id = idParam !== undefined ? Number(idParam) : undefined
  const esEdicion = id !== undefined

  const { cliente, cargando, guardando, errorCarga, errorGuardado, guardar, recargar } =
    useCliente(id)
  const navigate = useNavigate()

  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_VACIO)
  const [errores, setErrores] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!cliente) {
      return
    }
    setFormulario({
      nombre: cliente.nombre,
      nif: cliente.nif,
      domicilio: cliente.domicilio ?? '',
      localidad: cliente.localidad ?? '',
      codigoPostal: cliente.codigoPostal ?? '',
      provincia: cliente.provincia ?? '',
      email: cliente.email ?? '',
      telefono: cliente.telefono ?? '',
      cuentaBancaria: cliente.cuentaBancaria ?? '',
    })
  }, [cliente])

  // FR-016: si el cliente no es propio, se avisa y se vuelve al listado.
  useEffect(() => {
    if (errorCarga?.kind === 'permissions') {
      navigate('/usuario/clientes', {
        replace: true,
        state: { mensaje: 'No tienes acceso a ese cliente.', severidad: 'error' },
      })
    }
  }, [errorCarga, navigate])

  const cambiar = (campo: CampoCliente, valor: string) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actuales) => ({ ...actuales, [campo]: '' }))
  }

  /** Validaciones visibles: obligatorios, longitudes y email. Nada más (no se inventan reglas). */
  const validar = (): boolean => {
    const nuevos: Record<string, string> = {}

    for (const campo of OBLIGATORIOS) {
      if (formulario[campo].trim() === '') {
        nuevos[campo] = `${ETIQUETAS[campo]} es obligatorio.`
      }
    }

    for (const campo of ORDEN) {
      if (nuevos[campo]) continue
      if (formulario[campo].trim().length > MAXIMOS[campo]) {
        nuevos[campo] = `${ETIQUETAS[campo]} no puede superar ${MAXIMOS[campo]} caracteres.`
      }
    }

    const email = formulario.email.trim()
    if (!nuevos.email && email !== '' && !esEmailValido(email)) {
      nuevos.email = 'El email no tiene un formato válido.'
    }

    setErrores(nuevos)
    const primerError = ORDEN.find((campo) => nuevos[campo])
    if (primerError) {
      document.getElementById(`cliente-${primerError}`)?.focus()
      return false
    }
    return true
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (guardando || !validar()) {
      return
    }

    try {
      await guardar(aDatos(formulario))
      navigate('/usuario/clientes', {
        state: { mensaje: 'Cliente guardado correctamente.', severidad: 'success' },
      })
    } catch (fallo) {
      if (fallo instanceof ApiError && Object.keys(fallo.campos).length > 0) {
        setErrores(fallo.campos)
        const primerError = ORDEN.find((campo) => fallo.campos[campo])
        if (primerError) {
          document.getElementById(`cliente-${primerError}`)?.focus()
        }
      }
    }
  }

  if (esEdicion && cargando) {
    return (
      <div className="app-cargando">
        <ProgressSpinner aria-label="Cargando cliente" />
      </div>
    )
  }

  if (esEdicion && errorCarga && errorCarga.kind !== 'permissions') {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Editar cliente</h1>
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCarga.message} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
          <Button label="Volver a clientes" text onClick={() => navigate('/usuario/clientes')} />
        </div>
      </section>
    )
  }

  const hayErrorGeneral = errorGuardado !== null && Object.keys(errorGuardado.campos).length === 0

  return (
    <section className="app-tarjeta app-tarjeta--ancha">
      <h1>{esEdicion ? 'Editar cliente' : 'Nuevo cliente'}</h1>

      {hayErrorGeneral && errorGuardado && <ErrorNotice mensaje={errorGuardado.message} />}

      <form className="app-formulario" onSubmit={enviar} noValidate>
        <div className="app-formulario__rejilla">
          {ORDEN.map((campo) => (
            <CampoTexto
              key={campo}
              id={`cliente-${campo}`}
              etiqueta={ETIQUETAS[campo]}
              valor={formulario[campo]}
              error={errores[campo]}
              tipo={campo === 'email' ? 'email' : 'text'}
              onChange={(valor) => cambiar(campo, valor)}
            />
          ))}
        </div>

        <div className="app-formulario__acciones">
          <Button type="submit" label="Guardar" loading={guardando} disabled={guardando} />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/usuario/clientes')}
          />
        </div>
      </form>
    </section>
  )
}
