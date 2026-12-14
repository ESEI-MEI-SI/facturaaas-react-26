import { Button } from 'primereact/button'
import { Message } from 'primereact/message'
import { Password } from 'primereact/password'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, type PerfilUpdateInput } from '../../api/types'
import { esEmailValido } from '../../api/validacion'
import { CampoTexto } from '../../components/ui/CampoTexto'
import { ErrorNotice } from '../../components/ui/ErrorNotice'
import { usePerfil } from '../../hooks/usePerfil'

interface Formulario {
  nombre: string
  email: string
  password: string
  repetirPassword: string
}

const FORMULARIO_VACIO: Formulario = {
  nombre: '',
  email: '',
  password: '',
  repetirPassword: '',
}

const ORDEN = ['nombre', 'email', 'password', 'repetirPassword'] as const

function formatearFecha(valor: string | null): string {
  if (!valor) {
    return '—'
  }
  return new Date(valor).toLocaleString('es-ES')
}

/** Convierte el formulario en el DTO: la contraseña solo viaja si se escribe (H10). */
function aDatos(formulario: Formulario): PerfilUpdateInput {
  const datos: PerfilUpdateInput = {
    nombre: formulario.nombre.trim(),
    email: formulario.email.trim(),
  }
  if (formulario.password !== '') {
    datos.password = formulario.password
    datos.repetirPassword = formulario.repetirPassword
  }
  return datos
}

/** Edición del perfil propio (H10). */
export function PerfilPage() {
  const { perfil, cargando, errorCarga, guardando, errorGuardado, guardar, recargar } = usePerfil()
  const navigate = useNavigate()

  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_VACIO)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [exito, setExito] = useState<string | null>(null)

  useEffect(() => {
    if (!perfil) {
      return
    }
    setFormulario((actual) => ({
      ...actual,
      nombre: perfil.nombre,
      email: perfil.email,
    }))
  }, [perfil])

  const cambiar = (campo: keyof Formulario, valor: string) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actuales) => ({ ...actuales, [campo]: '' }))
    setExito(null)
  }

  /** Validaciones del contrato: obligatorios, longitudes y contraseña «las dos o ninguna». */
  const validar = (): boolean => {
    const nuevos: Record<string, string> = {}

    const nombre = formulario.nombre.trim()
    if (nombre === '') {
      nuevos.nombre = 'El nombre es obligatorio.'
    } else if (nombre.length > 100) {
      nuevos.nombre = 'El nombre no puede superar 100 caracteres.'
    }

    const email = formulario.email.trim()
    if (email === '') {
      nuevos.email = 'El email es obligatorio.'
    } else if (!esEmailValido(email)) {
      nuevos.email = 'El email no tiene un formato válido.'
    } else if (email.length > 100) {
      nuevos.email = 'El email no puede superar 100 caracteres.'
    }

    const quiereCambiar = formulario.password !== '' || formulario.repetirPassword !== ''
    if (quiereCambiar) {
      if (formulario.password === '') {
        nuevos.password = 'Escribe la contraseña nueva.'
      } else if (formulario.password.length < 6) {
        nuevos.password = 'La contraseña debe tener al menos 6 caracteres.'
      }
      if (formulario.repetirPassword === '') {
        nuevos.repetirPassword = 'Repite la contraseña nueva.'
      } else if (formulario.password !== '' && formulario.password !== formulario.repetirPassword) {
        nuevos.repetirPassword = 'Las contraseñas no coinciden.'
      }
    }

    setErrores(nuevos)
    const primerError = ORDEN.find((campo) => nuevos[campo])
    if (primerError) {
      document.getElementById(`perfil-${primerError}`)?.focus()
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
      const actualizado = await guardar(aDatos(formulario))
      setFormulario({
        nombre: actualizado.nombre,
        email: actualizado.email,
        password: '',
        repetirPassword: '',
      })
      setErrores({})
      setExito('Perfil actualizado.')
    } catch (fallo) {
      if (fallo instanceof ApiError && Object.keys(fallo.campos).length > 0) {
        setErrores(fallo.campos)
        const primerError = ORDEN.find((campo) => fallo.campos[campo])
        if (primerError) {
          document.getElementById(`perfil-${primerError}`)?.focus()
        }
      }
    }
  }

  if (cargando) {
    return (
      <div className="app-cargando">
        <ProgressSpinner aria-label="Cargando perfil" />
      </div>
    )
  }

  if (errorCarga) {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Perfil</h1>
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCarga.message} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
          <Button label="Volver al inicio" text onClick={() => navigate('/usuario')} />
        </div>
      </section>
    )
  }

  if (!perfil) {
    return null
  }

  const hayErrorGeneral = errorGuardado !== null && Object.keys(errorGuardado.campos).length === 0

  return (
    <section className="app-tarjeta app-tarjeta--ancha">
      <h1>Perfil</h1>

      <dl className="app-perfil__datos">
        <div>
          <dt className="app-perfil__etiqueta">Login</dt>
          <dd className="app-perfil__valor">{perfil.login}</dd>
        </div>
        <div>
          <dt className="app-perfil__etiqueta">Rol</dt>
          <dd className="app-perfil__valor">{perfil.rol}</dd>
        </div>
        <div>
          <dt className="app-perfil__etiqueta">Estado</dt>
          <dd className="app-perfil__valor">{perfil.activo ? 'Activo' : 'Inactivo'}</dd>
        </div>
        <div>
          <dt className="app-perfil__etiqueta">Fecha de creación</dt>
          <dd className="app-perfil__valor">{formatearFecha(perfil.fechaCreacion)}</dd>
        </div>
        <div>
          <dt className="app-perfil__etiqueta">Último acceso</dt>
          <dd className="app-perfil__valor">{formatearFecha(perfil.fechaUltimoAcceso)}</dd>
        </div>
      </dl>

      {exito && (
        <div className="app-aviso-exito">
          <Message severity="success" text={exito} />
        </div>
      )}

      {hayErrorGeneral && errorGuardado && <ErrorNotice mensaje={errorGuardado.message} />}

      <form className="app-formulario" onSubmit={enviar} noValidate>
        <div className="app-formulario__rejilla">
          <CampoTexto
            id="perfil-nombre"
            etiqueta="Nombre"
            valor={formulario.nombre}
            error={errores.nombre}
            onChange={(valor) => cambiar('nombre', valor)}
          />

          <CampoTexto
            id="perfil-email"
            etiqueta="Email"
            tipo="email"
            valor={formulario.email}
            error={errores.email}
            onChange={(valor) => cambiar('email', valor)}
          />

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="perfil-password">
              Contraseña nueva
            </label>
            <Password
              inputId="perfil-password"
              value={formulario.password}
              feedback={false}
              toggleMask
              autoComplete="new-password"
              invalid={Boolean(errores.password)}
              aria-invalid={Boolean(errores.password)}
              aria-describedby={errores.password ? 'perfil-password-error' : undefined}
              onChange={(evento) => cambiar('password', evento.target.value)}
            />
            {errores.password && (
              <span className="app-campo__error" id="perfil-password-error">
                {errores.password}
              </span>
            )}
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="perfil-repetirPassword">
              Repetir contraseña nueva
            </label>
            <Password
              inputId="perfil-repetirPassword"
              value={formulario.repetirPassword}
              feedback={false}
              toggleMask
              autoComplete="new-password"
              invalid={Boolean(errores.repetirPassword)}
              aria-invalid={Boolean(errores.repetirPassword)}
              aria-describedby={
                errores.repetirPassword ? 'perfil-repetirPassword-error' : undefined
              }
              onChange={(evento) => cambiar('repetirPassword', evento.target.value)}
            />
            {errores.repetirPassword && (
              <span className="app-campo__error" id="perfil-repetirPassword-error">
                {errores.repetirPassword}
              </span>
            )}
          </div>
        </div>

        <p className="app-admin__aviso">
          Deja la contraseña vacía para conservar la actual. Si escribes una, debes repetirla.
        </p>

        <div className="app-formulario__acciones">
          <Button type="submit" label="Guardar" loading={guardando} disabled={guardando} />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/usuario')}
          />
        </div>
      </form>
    </section>
  )
}
