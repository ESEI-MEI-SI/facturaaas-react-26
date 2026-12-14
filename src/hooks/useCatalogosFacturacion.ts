import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { listarFormasPago } from '../api/formaPagoService'
import { listarTiposIVAActivos } from '../api/tipoIVAService'
import type { FormaPago, TipoIVA } from '../api/types'
import { useAuth } from '../context'

/**
 * Catálogos del formulario de facturación: tipos de IVA activos y formas de pago propias activas
 * (FR-016). El propietario sale de la sesión.
 */
export function useCatalogosFacturacion() {
  const { usuario } = useAuth()
  const [tiposIVA, setTiposIVA] = useState<TipoIVA[]>([])
  const [formasPago, setFormasPago] = useState<FormaPago[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!usuario) {
      setTiposIVA([])
      setFormasPago([])
      setCargando(false)
      setError(null)
      return
    }
    setCargando(true)
    setError(null)
    try {
      const [tipos, formas] = await Promise.all([
        listarTiposIVAActivos(),
        listarFormasPago(usuario.id, true),
      ])
      setTiposIVA(tipos)
      setFormasPago(formas)
    } catch (fallo) {
      setError(toApiError(fallo).message)
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    // Carga inicial de los catálogos al montar: sincroniza con el backend, sistema externo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  return { tiposIVA, formasPago, cargando, error, recargar: cargar }
}
