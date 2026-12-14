import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export interface AvisoNavegacion {
  mensaje: string
  severidad: 'success' | 'error'
}

/**
 * Lee una sola vez el mensaje enviado por el formulario al volver al listado y limpia el estado
 * de navegación para que no reaparezca al recargar (FR-003).
 */
export function useAvisoNavegacion(): AvisoNavegacion | null {
  const location = useLocation()
  const navigate = useNavigate()

  const [aviso] = useState<AvisoNavegacion | null>(() => {
    const estado = location.state as { mensaje?: string; severidad?: 'success' | 'error' } | null
    if (!estado?.mensaje) {
      return null
    }
    return { mensaje: estado.mensaje, severidad: estado.severidad ?? 'success' }
  })

  useEffect(() => {
    if (location.state) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  return aviso
}
