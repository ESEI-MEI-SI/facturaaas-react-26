import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { desactivarTipoIVA, listarTiposIVA } from '../api/tipoIVAService'
import type { TipoIVA } from '../api/types'

function ordenarPorPorcentaje(tipos: TipoIVA[]): TipoIVA[] {
  return [...tipos].sort((uno, otro) => uno.porcentaje - otro.porcentaje)
}

/** Lista de tipos de IVA ordenada por porcentaje ascendente (FR-027). */
export function useTiposIVA() {
  const [tipos, setTipos] = useState<TipoIVA[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setTipos(ordenarPorPorcentaje(await listarTiposIVA()))
    } catch (fallo) {
      setError(toApiError(fallo).message)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    // Carga inicial al montar (sincronización con el backend).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const desactivar = useCallback(
    async (id: number) => {
      setErrorAccion(null)
      try {
        await desactivarTipoIVA(id)
        await cargar()
      } catch (fallo) {
        setErrorAccion(toApiError(fallo).message)
      }
    },
    [cargar],
  )

  return { tipos, cargando, error, errorAccion, recargar: cargar, desactivar }
}
