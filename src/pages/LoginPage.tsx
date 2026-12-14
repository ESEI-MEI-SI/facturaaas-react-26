import { Button } from 'primereact/button'
import { InputText } from 'primereact/inputtext'
import { Password } from 'primereact/password'
import { useState, type FormEvent } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import type { Rol } from '../api/types'
import { ErrorNotice } from '../components/ui/ErrorNotice'
import { useAuth } from '../context'
import { esRutaDelRol, homePorRol } from '../router/navigation'

const MENSAJE_GENERICO = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

/** Pantalla de acceso (H1). */
export function LoginPage() {
  const { login, isAuthenticated, usuario, avisoSesion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [credenciales, setCredenciales] = useState({ login: '', password: '' })
  const [errores, setErrores] = useState<{ login?: string; password?: string }>({})
  const [enviando, setEnviando] = useState(false)
  const [errorAcceso, setErrorAcceso] = useState<string | null>(null)

  const cambiar = (campo: 'login' | 'password', valor: string) => {
    setCredenciales((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }))
  }

  /** Valida el formulario y deja el foco en el primer campo con error (FR-002). */
  const validar = (): boolean => {
    const nuevos: { login?: string; password?: string } = {}
    if (!credenciales.login.trim()) {
      nuevos.login = 'El usuario es obligatorio.'
    }
    if (!credenciales.password) {
      nuevos.password = 'La contraseña es obligatoria.'
    }
    setErrores(nuevos)

    if (nuevos.login) {
      document.getElementById('login')?.focus()
      return false
    }
    if (nuevos.password) {
      document.getElementById('password')?.focus()
      return false
    }
    return true
  }

  /** Destino tras el acceso: la pantalla pedida si es del rol; si no, su home (FR-013). */
  const destino = (rol: Rol): string => {
    const solicitada = (location.state as { from?: unknown } | null)?.from
    if (typeof solicitada === 'string' && esRutaDelRol(solicitada, rol)) {
      return solicitada
    }
    return homePorRol(rol)
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()

    if (enviando) {
      return
    }
    setErrorAcceso(null)
    if (!validar()) {
      return
    }

    setEnviando(true)
    try {
      const usuario = await login({
        login: credenciales.login.trim(),
        password: credenciales.password,
      })
      navigate(destino(usuario.rol), { replace: true })
    } catch (error) {
      // El contexto ya tradujo el fallo a un mensaje mostrable (R12).
      setErrorAcceso(error instanceof Error ? error.message : MENSAJE_GENERICO)
      setCredenciales((actual) => ({ ...actual, password: '' }))
    } finally {
      setEnviando(false)
    }
  }

  // FR-023: con sesión activa no se muestra el formulario.
  if (isAuthenticated && usuario) {
    return <Navigate to={homePorRol(usuario.rol)} replace />
  }

  return (
    <main className="app-main">
      <section className="app-tarjeta">
        <h1>Acceso a FACTURAaaS</h1>
        <p>Introduce tu usuario y tu contraseña para entrar.</p>

        {(errorAcceso ?? avisoSesion) && (
          <ErrorNotice mensaje={(errorAcceso ?? avisoSesion) as string} />
        )}

        <form className="app-formulario" onSubmit={enviar} noValidate>
          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="login">
              Usuario
            </label>
            <InputText
              id="login"
              name="login"
              value={credenciales.login}
              autoComplete="username"
              aria-invalid={Boolean(errores.login)}
              aria-describedby={errores.login ? 'login-error' : undefined}
              onChange={(evento) => cambiar('login', evento.target.value)}
            />
            {errores.login && (
              <span className="app-campo__error" id="login-error">
                {errores.login}
              </span>
            )}
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="password">
              Contraseña
            </label>
            <Password
              inputId="password"
              name="password"
              value={credenciales.password}
              feedback={false}
              toggleMask
              autoComplete="current-password"
              invalid={Boolean(errores.password)}
              aria-invalid={Boolean(errores.password)}
              aria-describedby={errores.password ? 'password-error' : undefined}
              onChange={(evento) => cambiar('password', evento.target.value)}
            />
            {errores.password && (
              <span className="app-campo__error" id="password-error">
                {errores.password}
              </span>
            )}
          </div>

          <Button type="submit" label="Acceder" loading={enviando} disabled={enviando} />
        </form>
      </section>
    </main>
  )
}
