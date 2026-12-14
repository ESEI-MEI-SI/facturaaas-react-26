import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { listarClientes } from '../api/clienteService'
import type { Cliente } from '../api/types'
import { useAuth } from '../context'

/** Orden alfabético por nombre, sin distinguir mayúsculas (FR-021). */
export function ordenarPorNombre(clientes: Cliente[]): Cliente[] {
  return [...clientes].sort((uno, otro) =>
    uno.nombre.localeCompare(otro.nombre, 'es', { sensitivity: 'base' }),
  )
}

/**
 * Lista de clientes del usuario autenticado, con filtro por nombre o localidad.
 * El propietario se toma de la sesión: la página no lo conoce.
 */
export function useClientes() {
  const { usuario } = useAuth()
  const usuarioId = usuario?.id ?? null

  const [clientes, setClientes] = useState<Cliente[]>([])
  const [filtro, setFiltro] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(
    async (patron: string) => {
      if (usuarioId === null) {
        setCargando(false)
        return
      }
      const texto = patron.trim()
      setCargando(true)
      setError(null)
      try {
        const datos = await listarClientes(usuarioId, texto === '' ? undefined : texto)
        setClientes(ordenarPorNombre(datos))
        setFiltro(texto)
      } catch (fallo) {
        setError(toApiError(fallo).message)
      } finally {
        setCargando(false)
      }
    },
    [usuarioId],
  )

  useEffect(() => {
    // Carga inicial al montar: sincroniza con el backend, que es un sistema externo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar('')
  }, [cargar])

  const buscar = useCallback((texto: string) => cargar(texto), [cargar])
  const limpiar = useCallback(() => cargar(''), [cargar])
  const recargar = useCallback(() => cargar(filtro), [cargar, filtro])

  return { clientes, filtro, cargando, error, buscar, limpiar, recargar }
}
