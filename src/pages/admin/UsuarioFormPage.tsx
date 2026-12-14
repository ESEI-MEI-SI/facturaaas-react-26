import { Button } from 'primereact/button'
import { Dropdown } from 'primereact/dropdown'
import { Password } from 'primereact/password'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError, esRolValido, type Rol } from '../../api/types'
import { esEmailValido } from '../../api/validacion'
import { CampoTexto } from '../../components/ui/CampoTexto'
import { ErrorNotice } from '../../components/ui/ErrorNotice'
import { useUsuario } from '../../hooks/useUsuario'

interface Formulario {
  login: string
  password: string
  nombre: string
  email: string
  rol: Rol
  activo: boolean
}

const FORMULARIO_VACIO: Formulario = {
  login: '',
  password: '',
  nombre: '',
  email: '',
  rol: 'USUARIO',
  activo: true,
}

const ROLES = [
  { label: 'Administrador', value: 'ADMINISTRADOR' as Rol },
  { label: 'Usuario', value: 'USUARIO' as Rol },
]

const ESTADOS = [
  { label: 'Activo', value: true },
  { label: 'Inactivo', value: false },
]

const ORDEN = ['login', 'password', 'nombre', 'email'] as const

/** Alta y edición de un usuario (H4). */
export function UsuarioFormPage() {
  const { id: idParam } = useParams()
  const id = idParam !== undefined ? Number(idParam) : undefined
  const esEdicion = id !== undefined

  const { usuario, cargando, guardando, errorCarga, errorGuardado, crear, actualizar, recargar } =
    useUsuario(id)
  const navigate = useNavigate()

  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_VACIO)
  const [errores, setErrores] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!usuario) {
      return
    }
    setFormulario({
      login: usuario.login,
      password: '',
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
    })
  }, [usuario])

  const cambiar = <C extends keyof Formulario>(campo: C, valor: Formulario[C]) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actuales) => ({ ...actuales, [campo]: '' }))
  }

  /** Validaciones del alta: obligatorios, longitudes y email de H4. */
  const validar = (): boolean => {
    const nuevos: Record<string, string> = {}

    if (formulario.login.trim() === '') {
      nuevos.login = 'El login es obligatorio.'
    } else if (formulario.login.trim().length > 50) {
      nuevos.login = 'El login no puede superar 50 caracteres.'
    }

    if (formulario.password === '') {
      nuevos.password = 'La contraseña es obligatoria.'
    } else if (formulario.password.length < 6) {
      nuevos.password = 'La contraseña debe tener al menos 6 caracteres.'
    }

    if (formulario.nombre.trim() === '') {
      nuevos.nombre = 'El nombre es obligatorio.'
    } else if (formulario.nombre.trim().length > 100) {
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

    setErrores(nuevos)
    const primerError = ORDEN.find((campo) => nuevos[campo])
    if (primerError) {
      document.getElementById(`usuario-${primerError}`)?.focus()
      return false
    }
    return true
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (guardando) {
      return
    }
    if (!esEdicion && !validar()) {
      return
    }

    try {
      if (esEdicion) {
        await actualizar({
          login: formulario.login,
          nombre: formulario.nombre,
          email: formulario.email,
          rol: formulario.rol,
          activo: formulario.activo,
        })
      } else {
        await crear({
          login: formulario.login.trim(),
          password: formulario.password,
          nombre: formulario.nombre.trim(),
          email: formulario.email.trim(),
        })
      }
      navigate('/admin/usuarios', {
        state: {
          mensaje: esEdicion ? 'Usuario actualizado.' : 'Usuario creado.',
          severidad: 'success',
        },
      })
    } catch (fallo) {
      if (fallo instanceof ApiError && Object.keys(fallo.campos).length > 0) {
        setErrores(fallo.campos)
        const primerError = ORDEN.find((campo) => fallo.campos[campo])
        if (primerError) {
          document.getElementById(`usuario-${primerError}`)?.focus()
        }
      }
    }
  }

  if (esEdicion && cargando) {
    return (
      <div className="app-cargando">
        <ProgressSpinner aria-label="Cargando usuario" />
      </div>
    )
  }

  if (esEdicion && errorCarga) {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Editar usuario</h1>
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCarga.message} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
          <Button label="Volver a usuarios" text onClick={() => navigate('/admin/usuarios')} />
        </div>
      </section>
    )
  }

  const hayErrorGeneral = errorGuardado !== null && Object.keys(errorGuardado.campos).length === 0

  return (
    <section className="app-tarjeta app-tarjeta--ancha">
      <h1>{esEdicion ? 'Editar usuario' : 'Nuevo usuario'}</h1>

      {hayErrorGeneral && errorGuardado && <ErrorNotice mensaje={errorGuardado.message} />}

      <form className="app-formulario" onSubmit={enviar} noValidate>
        <div className="app-formulario__rejilla">
          <CampoTexto
            id="usuario-login"
            etiqueta="Login"
            valor={formulario.login}
            error={errores.login}
            deshabilitado={esEdicion}
            onChange={(valor) => cambiar('login', valor)}
          />

          {!esEdicion && (
            <div className="app-campo">
              <label className="app-campo__etiqueta" htmlFor="usuario-password">
                Contraseña inicial
              </label>
              <Password
                inputId="usuario-password"
                value={formulario.password}
                feedback={false}
                toggleMask
                autoComplete="new-password"
                invalid={Boolean(errores.password)}
                aria-invalid={Boolean(errores.password)}
                aria-describedby={errores.password ? 'usuario-password-error' : undefined}
                onChange={(evento) => cambiar('password', evento.target.value)}
              />
              {errores.password && (
                <span className="app-campo__error" id="usuario-password-error">
                  {errores.password}
                </span>
              )}
            </div>
          )}

          <CampoTexto
            id="usuario-nombre"
            etiqueta="Nombre"
            valor={formulario.nombre}
            error={errores.nombre}
            deshabilitado={esEdicion}
            onChange={(valor) => cambiar('nombre', valor)}
          />

          <CampoTexto
            id="usuario-email"
            etiqueta="Email"
            tipo="email"
            valor={formulario.email}
            error={errores.email}
            deshabilitado={esEdicion}
            onChange={(valor) => cambiar('email', valor)}
          />

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="usuario-rol">
              Rol
            </label>
            <Dropdown
              inputId="usuario-rol"
              value={formulario.rol}
              options={ROLES}
              disabled={!esEdicion}
              onChange={(evento) => {
                if (esRolValido(evento.value)) {
                  cambiar('rol', evento.value)
                }
              }}
            />
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="usuario-activo">
              Estado
            </label>
            <Dropdown
              inputId="usuario-activo"
              value={formulario.activo}
              options={ESTADOS}
              disabled={!esEdicion}
              onChange={(evento) => cambiar('activo', evento.value === true)}
            />
          </div>
        </div>

        {!esEdicion && (
          <p className="app-admin__aviso">
            El usuario se crea siempre activo y con rol Usuario; podrás cambiar el rol y el estado
            al editarlo.
          </p>
        )}

        <div className="app-formulario__acciones">
          <Button type="submit" label="Guardar" loading={guardando} disabled={guardando} />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/admin/usuarios')}
          />
        </div>
      </form>
    </section>
  )
}
