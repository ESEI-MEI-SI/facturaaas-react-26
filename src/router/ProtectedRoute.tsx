import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Rol } from '../api/types'
import { useAuth } from '../context'
import { homePorRol } from './navigation'

interface Props {
  /** Rol exigido por la sección protegida. */
  rolRequerido: Rol
}

/**
 * Guarda de navegación: sin sesión vuelve al acceso recordando el destino; con otro rol,
 * vuelve al home propio. La autorización efectiva la aplica el backend.
 */
export function ProtectedRoute({ rolRequerido }: Props) {
  const { isAuthenticated, usuario } = useAuth()
  const location = useLocation()

  if (!isAuthenticated || !usuario) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (usuario.rol !== rolRequerido) {
    return <Navigate to={homePorRol(usuario.rol)} replace />
  }

  return <Outlet />
}
