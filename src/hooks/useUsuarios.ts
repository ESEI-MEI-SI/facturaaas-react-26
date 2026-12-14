import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { desactivarUsuario, listarUsuarios } from '../api/usuarioService'
import type { Usuario } from '../api/types'

function ordenarPorLogin(usuarios: Usuario[]): Usuario[] {
  return [...usuarios].sort((uno, otro) =>
    uno.login.localeCompare(otro.login, 'es', { sensitivity: 'base' }),
  )
}

/** Lista de usuarios de administración, ordenada por login (FR-027). */
export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setUsuarios(ordenarPorLogin(await listarUsuarios()))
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
        await desactivarUsuario(id)
        await cargar()
      } catch (fallo) {
        setErrorAccion(toApiError(fallo).message)
      }
    },
    [cargar],
  )

  return { usuarios, cargando, error, errorAccion, recargar: cargar, desactivar }
}
