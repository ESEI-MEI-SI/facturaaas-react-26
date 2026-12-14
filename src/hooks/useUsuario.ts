import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import {
  actualizarUsuario,
  crearUsuario,
  obtenerUsuario,
} from '../api/usuarioService'
import {
  ApiError,
  type Usuario,
  type UsuarioCreateInput,
  type UsuarioUpdateInput,
} from '../api/types'

/** Alta y edición de un usuario de administración. */
export function useUsuario(id?: number) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(id !== undefined)
  const [guardando, setGuardando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<ApiError | null>(null)
  const [errorGuardado, setErrorGuardado] = useState<ApiError | null>(null)

  const cargar = useCallback(async () => {
    if (id === undefined) {
      setUsuario(null)
      setCargando(false)
      setErrorCarga(null)
      return
    }
    setCargando(true)
    setErrorCarga(null)
    try {
      setUsuario(await obtenerUsuario(id))
    } catch (fallo) {
      setErrorCarga(toApiError(fallo))
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => {
    // Carga inicial del usuario al montar en modo edición.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const ejecutar = useCallback(async (operacion: () => Promise<Usuario>): Promise<Usuario> => {
    setGuardando(true)
    setErrorGuardado(null)
    try {
      return await operacion()
    } catch (fallo) {
      const error = fallo instanceof ApiError ? fallo : toApiError(fallo)
      setErrorGuardado(error)
      throw error
    } finally {
      setGuardando(false)
    }
  }, [])

  const crear = useCallback(
    (datos: UsuarioCreateInput) => ejecutar(() => crearUsuario(datos)),
    [ejecutar],
  )

  const actualizar = useCallback(
    (datos: UsuarioUpdateInput) => {
      if (id === undefined) {
        const error = new ApiError('unknown', 'No hay un usuario que actualizar.')
        setErrorGuardado(error)
        return Promise.reject(error)
      }
      return ejecutar(() => actualizarUsuario(id, datos))
    },
    [ejecutar, id],
  )

  return { usuario, cargando, guardando, errorCarga, errorGuardado, crear, actualizar, recargar: cargar }
}
