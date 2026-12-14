import { createContext, useContext } from 'react'
import type { LoginRequest, Usuario } from '../api/types'

export interface AuthContextValue {
  usuario: Usuario | null
  accessToken: string | null
  isAuthenticated: boolean
  /** Aviso que explica por qué se cerró la sesión (por ejemplo, caducidad). */
  avisoSesion: string | null
  login: (credenciales: LoginRequest) => Promise<Usuario>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

/** Única vía de acceso a la sesión desde páginas, componentes y hooks. */
export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return contexto
}
