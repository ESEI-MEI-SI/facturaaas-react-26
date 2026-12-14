import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { actualizarTipoIVA, crearTipoIVA, obtenerTipoIVA } from '../api/tipoIVAService'
import { ApiError, type TipoIVA, type TipoIVAInput } from '../api/types'

/** Alta y edición de un tipo de IVA. */
export function useTipoIVA(id?: number) {
  const [tipo, setTipo] = useState<TipoIVA | null>(null)
  const [cargando, setCargando] = useState(id !== undefined)
  const [guardando, setGuardando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<ApiError | null>(null)
  const [errorGuardado, setErrorGuardado] = useState<ApiError | null>(null)

  const cargar = useCallback(async () => {
    if (id === undefined) {
      setTipo(null)
      setCargando(false)
      setErrorCarga(null)
      return
    }
    setCargando(true)
    setErrorCarga(null)
    try {
      setTipo(await obtenerTipoIVA(id))
    } catch (fallo) {
      setErrorCarga(toApiError(fallo))
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => {
    // Carga inicial del tipo al montar en modo edición.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const ejecutar = useCallback(async (operacion: () => Promise<TipoIVA>): Promise<TipoIVA> => {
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
    (datos: TipoIVAInput) => ejecutar(() => crearTipoIVA(datos)),
    [ejecutar],
  )

  const actualizar = useCallback(
    (datos: TipoIVAInput) => {
      if (id === undefined) {
        const error = new ApiError('unknown', 'No hay un tipo de IVA que actualizar.')
        setErrorGuardado(error)
        return Promise.reject(error)
      }
      return ejecutar(() => actualizarTipoIVA(id, datos))
    },
    [ejecutar, id],
  )

  return { tipo, cargando, guardando, errorCarga, errorGuardado, crear, actualizar, recargar: cargar }
}
