import { axiosClient } from './axiosClient'
import type { TipoIVA, TipoIVAInput } from './types'

export async function listarTiposIVA(): Promise<TipoIVA[]> {
  const { data } = await axiosClient.get<TipoIVA[]>('/api/tipos-iva')
  return data
}

/** Tipos activos, disponibles también para `USUARIO`; alimentan los desplegables de H11. */
export async function listarTiposIVAActivos(): Promise<TipoIVA[]> {
  const { data } = await axiosClient.get<TipoIVA[]>('/api/tipos-iva/activos')
  return data
}

export async function obtenerTipoIVA(id: number): Promise<TipoIVA> {
  const { data } = await axiosClient.get<TipoIVA>(`/api/tipos-iva/${id}`)
  return data
}

/** Crea un tipo de IVA; el servidor fuerza el estado activo. */
export async function crearTipoIVA(datos: TipoIVAInput): Promise<TipoIVA> {
  const { data } = await axiosClient.post<TipoIVA>('/api/tipos-iva', datos)
  return data
}

export async function actualizarTipoIVA(id: number, datos: TipoIVAInput): Promise<TipoIVA> {
  const { data } = await axiosClient.put<TipoIVA>(`/api/tipos-iva/${id}`, datos)
  return data
}

/** Desactiva un tipo de IVA (borrado lógico). */
export async function desactivarTipoIVA(id: number): Promise<void> {
  await axiosClient.delete(`/api/tipos-iva/${id}`)
}
