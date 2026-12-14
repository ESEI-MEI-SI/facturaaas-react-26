import { axiosClient } from './axiosClient'
import type { Usuario, UsuarioCreateInput, UsuarioUpdateInput } from './types'

/** Lista todos los usuarios (solo administración). */
export async function listarUsuarios(): Promise<Usuario[]> {
  const { data } = await axiosClient.get<Usuario[]>('/api/usuarios')
  return data
}

export async function obtenerUsuario(id: number): Promise<Usuario> {
  const { data } = await axiosClient.get<Usuario>(`/api/usuarios/${id}`)
  return data
}

/** Crea un usuario; el servidor fuerza rol USUARIO y estado activo. */
export async function crearUsuario(datos: UsuarioCreateInput): Promise<Usuario> {
  const { data } = await axiosClient.post<Usuario>('/api/usuarios', datos)
  return data
}

/**
 * Actualiza un usuario. El servidor solo aplica `rol` y `activo`, pero exige el DTO completo:
 * `login`, `nombre` y `email` deben enviarse sin cambios.
 */
export async function actualizarUsuario(id: number, datos: UsuarioUpdateInput): Promise<Usuario> {
  const { data } = await axiosClient.put<Usuario>(`/api/usuarios/${id}`, datos)
  return data
}

/** Desactiva un usuario (borrado lógico). */
export async function desactivarUsuario(id: number): Promise<void> {
  await axiosClient.delete(`/api/usuarios/${id}`)
}
