import { axiosClient } from './axiosClient'
import type { FormaPago, FormaPagoCreateInput, FormaPagoUpdateInput } from './types'

/** Lista las formas de pago de un usuario; `soloActivas` se envía solo si es verdadero. */
export async function listarFormasPago(
  usuarioId: number,
  soloActivas = false,
): Promise<FormaPago[]> {
  const { data } = await axiosClient.get<FormaPago[]>('/api/formas-pago', {
    params: soloActivas ? { usuarioId, soloActivas: true } : { usuarioId },
  })
  return data
}

export async function obtenerFormaPago(id: number): Promise<FormaPago> {
  const { data } = await axiosClient.get<FormaPago>(`/api/formas-pago/${id}`)
  return data
}

/** Crea una forma de pago para el usuario indicado. */
export async function crearFormaPago(datos: FormaPagoCreateInput): Promise<FormaPago> {
  const { data } = await axiosClient.post<FormaPago>('/api/formas-pago', datos)
  return data
}

/** Actualiza una forma de pago; el propietario no se envía ni se transfiere. */
export async function actualizarFormaPago(
  id: number,
  datos: FormaPagoUpdateInput,
): Promise<FormaPago> {
  const { data } = await axiosClient.put<FormaPago>(`/api/formas-pago/${id}`, datos)
  return data
}

/** Desactiva una forma de pago (borrado lógico). */
export async function desactivarFormaPago(id: number): Promise<void> {
  await axiosClient.delete(`/api/formas-pago/${id}`)
}
