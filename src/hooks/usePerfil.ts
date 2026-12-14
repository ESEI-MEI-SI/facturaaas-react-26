import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { actualizarPerfil, obtenerPerfil } from '../api/perfilService'
import { ApiError, type PerfilUpdateInput, type Usuario } from '../api/types'

/** Perfil del usuario autenticado: carga inicial y guardado con la respuesta del servidor. */
export function usePerfil() {
  const [perfil, setPerfil] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState<ApiError | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<ApiError | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga(null)
    try {
      setPerfil(await obtenerPerfil())
    } catch (fallo) {
      setErrorCarga(toApiError(fallo))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    // Carga inicial del perfil al montar: sincroniza con el backend, sistema externo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const guardar = useCallback(async (datos: PerfilUpdateInput): Promise<Usuario> => {
    setGuardando(true)
    setErrorGuardado(null)
    try {
      const actualizado = await actualizarPerfil(datos)
      setPerfil(actualizado)
      return actualizado
    } catch (fallo) {
      const error = fallo instanceof ApiError ? fallo : toApiError(fallo)
      setErrorGuardado(error)
      throw error
    } finally {
      setGuardando(false)
    }
  }, [])

  return {
    perfil,
    cargando,
    errorCarga,
    guardando,
    errorGuardado,
    guardar,
    recargar: cargar,
  }
}
