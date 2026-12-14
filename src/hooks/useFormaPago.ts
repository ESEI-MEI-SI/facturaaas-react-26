import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { actualizarFormaPago, crearFormaPago, obtenerFormaPago } from '../api/formaPagoService'
import {
  ApiError,
  type FormaPago,
  type FormaPagoCreateInput,
  type FormaPagoUpdateInput,
} from '../api/types'

/** Alta y edición de una forma de pago. */
export function useFormaPago(id?: number) {
  const [forma, setForma] = useState<FormaPago | null>(null)
  const [cargando, setCargando] = useState(id !== undefined)
  const [guardando, setGuardando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<ApiError | null>(null)
  const [errorGuardado, setErrorGuardado] = useState<ApiError | null>(null)

  const cargar = useCallback(async () => {
    if (id === undefined) {
      setForma(null)
      setCargando(false)
      setErrorCarga(null)
      return
    }
    setCargando(true)
    setErrorCarga(null)
    try {
      setForma(await obtenerFormaPago(id))
    } catch (fallo) {
      setErrorCarga(toApiError(fallo))
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => {
    // Carga inicial de la forma al montar en modo edición.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const ejecutar = useCallback(
    async (operacion: () => Promise<FormaPago>): Promise<FormaPago> => {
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
    },
    [],
  )

  const crear = useCallback(
    (datos: FormaPagoCreateInput) => ejecutar(() => crearFormaPago(datos)),
    [ejecutar],
  )

  const actualizar = useCallback(
    (datos: FormaPagoUpdateInput) => {
      if (id === undefined) {
        const error = new ApiError('unknown', 'No hay una forma de pago que actualizar.')
        setErrorGuardado(error)
        return Promise.reject(error)
      }
      return ejecutar(() => actualizarFormaPago(id, datos))
    },
    [ejecutar, id],
  )

  return { forma, cargando, guardando, errorCarga, errorGuardado, crear, actualizar, recargar: cargar }
}
