import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { login as loginEnApi } from '../api/authService'
import { setGetAccessToken, setOnSessionInvalid } from '../api/axiosClient'
import { MENSAJE_CREDENCIALES, toApiError } from '../api/apiErrors'
import { ApiError, esRolValido, type LoginRequest, type Sesion, type Usuario } from '../api/types'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { borrarSesion, guardarSesion, leerSesion } from './sessionStorage'

export const AVISO_SESION_CADUCADA = 'Tu sesión ha caducado. Vuelve a identificarte.'

export function AuthProvider({ children }: PropsWithChildren) {
  // Restauración síncrona: `sessionStorage` no requiere espera (R6).
  const [sesion, setSesion] = useState<Sesion | null>(() => leerSesion())
  const [avisoSesion, setAvisoSesion] = useState<string | null>(null)

  const logout = useCallback(() => {
    setSesion(null)
    setAvisoSesion(null)
    borrarSesion()
  }, [])

  const login = useCallback(async (credenciales: LoginRequest): Promise<Usuario> => {
    try {
      const respuesta = await loginEnApi(credenciales)

      if (!esRolValido(respuesta.usuario.rol)) {
        // FR-022: un rol desconocido se trata como acceso fallido.
        throw new ApiError('credentials', MENSAJE_CREDENCIALES)
      }

      const nuevaSesion: Sesion = {
        accessToken: respuesta.token,
        usuario: respuesta.usuario,
      }
      setSesion(nuevaSesion)
      guardarSesion(nuevaSesion)
      setAvisoSesion(null)
      return respuesta.usuario
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      // R12: la traducción vive aquí, no en las páginas.
      throw toApiError(error)
    }
  }, [])

  useEffect(() => {
    setOnSessionInvalid(() => {
      setSesion(null)
      setAvisoSesion(AVISO_SESION_CADUCADA)
      borrarSesion()
    })
  }, [])

  useEffect(() => {
    setGetAccessToken(() => sesion?.accessToken ?? null)
  }, [sesion])

  const valor = useMemo<AuthContextValue>(
    () => ({
      usuario: sesion?.usuario ?? null,
      accessToken: sesion?.accessToken ?? null,
      isAuthenticated: sesion !== null,
      avisoSesion,
      login,
      logout,
    }),
    [sesion, avisoSesion, login, logout],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
