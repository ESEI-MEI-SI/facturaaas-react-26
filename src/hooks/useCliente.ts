import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/apiErrors'
import { actualizarCliente, crearCliente, obtenerCliente } from '../api/clienteService'
import { ApiError, type Cliente, type ClienteInput } from '../api/types'
import { useAuth } from '../context'

/**
 * Ficha de un cliente: carga para editar (si hay `id`), alta o edición.
 * El propietario del alta se toma de la sesión.
 */
export function useCliente(id?: number) {
  const { usuario } = useAuth()
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [cargando, setCargando] = useState(id !== undefined)
  const [guardando, setGuardando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<ApiError | null>(null)
  const [errorGuardado, setErrorGuardado] = useState<ApiError | null>(null)

  const cargar = useCallback(async () => {
    if (id === undefined) {
      setCliente(null)
      setCargando(false)
      setErrorCarga(null)
      return
    }
    setCargando(true)
    setErrorCarga(null)
    try {
      setCliente(await obtenerCliente(id))
    } catch (fallo) {
      setErrorCarga(toApiError(fallo))
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => {
    // Carga inicial del cliente al montar: sincroniza con el backend, sistema externo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar()
  }, [cargar])

  const guardar = useCallback(
    async (datos: ClienteInput): Promise<Cliente> => {
      setGuardando(true)
      setErrorGuardado(null)
      try {
        if (id === undefined) {
          if (!usuario) {
            throw new ApiError('unknown', 'La sesión no está disponible.')
          }
          const creado = await crearCliente(usuario.id, datos)
          setCliente(creado)
          return creado
        }
        const actualizado = await actualizarCliente(id, datos)
        setCliente(actualizado)
        return actualizado
      } catch (fallo) {
        const error = fallo instanceof ApiError ? fallo : toApiError(fallo)
        setErrorGuardado(error)
        throw error
      } finally {
        setGuardando(false)
      }
    },
    [id, usuario],
  )

  return { cliente, cargando, guardando, errorCarga, errorGuardado, guardar, recargar: cargar }
}
