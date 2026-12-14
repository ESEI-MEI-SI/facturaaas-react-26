import { axiosClient } from './axiosClient'
import type { Cliente, ClienteInput } from './types'

/**
 * Lista los clientes de un usuario. `patron` es opcional y el backend busca en nombre o
 * localidad; se omite si está vacío.
 */
export async function listarClientes(usuarioId: number, patron?: string): Promise<Cliente[]> {
  const { data } = await axiosClient.get<Cliente[]>('/api/clientes', {
    params: patron ? { usuarioId, patron } : { usuarioId },
  })
  return data
}

/** Obtiene un cliente por su identificador. */
export async function obtenerCliente(id: number): Promise<Cliente> {
  const { data } = await axiosClient.get<Cliente>(`/api/clientes/${id}`)
  return data
}

/** Crea un cliente para el usuario indicado. El propietario lo fija el backend. */
export async function crearCliente(usuarioId: number, datos: ClienteInput): Promise<Cliente> {
  const { data } = await axiosClient.post<Cliente>('/api/clientes', { usuarioId, ...datos })
  return data
}

/**
 * Actualiza un cliente. El backend sustituye el registro completo, así que `datos` debe incluir
 * todos los campos. No se envía `usuarioId`: el propietario no se transfiere.
 */
export async function actualizarCliente(id: number, datos: ClienteInput): Promise<Cliente> {
  const { data } = await axiosClient.put<Cliente>(`/api/clientes/${id}`, datos)
  return data
}
