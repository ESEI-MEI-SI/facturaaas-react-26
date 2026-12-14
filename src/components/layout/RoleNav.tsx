import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context'
import { seccionesDe } from '../../router/navigation'

/** Navegación lateral con las secciones del rol de la sesión (FR-011). */
export function RoleNav() {
  const { usuario } = useAuth()

  if (!usuario) {
    return null
  }

  return (
    <nav className="app-nav" aria-label="Secciones de la aplicación">
      <p className="app-nav__titulo">Secciones</p>
      <ul className="app-nav__lista">
        {seccionesDe(usuario.rol).map((seccion) => (
          <li key={seccion.id}>
            <NavLink
              to={seccion.ruta}
              className={({ isActive }) =>
                isActive ? 'app-nav__enlace activo' : 'app-nav__enlace'
              }
            >
              {seccion.etiqueta}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
