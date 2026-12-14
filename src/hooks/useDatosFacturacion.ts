import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import {
  guardarDatosFacturacion,
  obtenerDatosFacturacion,
} from '../api/datosFacturacionService'
import {
  ApiError,
  type DatosFacturacion,
  type DatosFacturacionInput,
} from '../api/types'

/**
 * Datos de facturación propios: `datos` es `null` cuando el usuario aún no tiene registro, lo
 * que no es un error (FR-017).
 */
export function useDatosFacturacion() {
  const [datos, setDatos] = useState<DatosFacturacion | null>(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState<ApiError | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<ApiError | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setErrorCarga(null)
    try {
      setDatos(await obtenerDatosFacturacion())
    } catch (fallo) {
      setErrorCarga(toApiError(fallo))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    // Carga inicial de los datos al montar: sincroniza con el backend, sistema externo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const guardar = useCallback(
    async (entrada: DatosFacturacionInput): Promise<DatosFacturacion> => {
      setGuardando(true)
      setErrorGuardado(null)
      try {
        const guardado = await guardarDatosFacturacion(entrada)
        setDatos(guardado)
        return guardado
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

  return {
    datos,
    cargando,
    errorCarga,
    guardando,
    errorGuardado,
    guardar,
    recargar: cargar,
  }
}
