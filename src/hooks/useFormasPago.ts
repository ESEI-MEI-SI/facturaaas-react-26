import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { desactivarFormaPago, listarFormasPago } from '../api/formaPagoService'
import type { FormaPago } from '../api/types'

function ordenarPorDescripcion(formas: FormaPago[]): FormaPago[] {
  return [...formas].sort((una, otra) =>
    una.descripcion.localeCompare(otra.descripcion, 'es', { sensitivity: 'base' }),
  )
}

/** Formas de pago de un usuario, ordenadas por descripción (FR-027). */
export function useFormasPago(usuarioId: number | null) {
  const [formas, setFormas] = useState<FormaPago[]>([])
  const [cargando, setCargando] = useState(usuarioId !== null)
  const [error, setError] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (usuarioId === null) {
      setFormas([])
      setCargando(false)
      setError(null)
      return
    }
    setCargando(true)
    setError(null)
    try {
      setFormas(ordenarPorDescripcion(await listarFormasPago(usuarioId)))
    } catch (fallo) {
      setError(toApiError(fallo).message)
    } finally {
      setCargando(false)
    }
  }, [usuarioId])

  useEffect(() => {
    // Carga inicial al elegir usuario (sincronización con el backend).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const desactivar = useCallback(
    async (id: number) => {
      setErrorAccion(null)
      try {
        await desactivarFormaPago(id)
        await cargar()
      } catch (fallo) {
        setErrorAccion(toApiError(fallo).message)
      }
    },
    [cargar],
  )

  return { formas, cargando, error, errorAccion, recargar: cargar, desactivar }
}
