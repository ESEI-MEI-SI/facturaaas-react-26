import { axiosClient } from './axiosClient'
import type { PerfilUpdateInput, Usuario } from './types'

/** Perfil del usuario autenticado; la identidad la resuelve el servidor desde el token. */
export async function obtenerPerfil(): Promise<Usuario> {
  const { data } = await axiosClient.get<Usuario>('/api/perfil')
  return data
}

/**
 * Actualiza el perfil propio. La contraseña solo viaja si se escribe, y entonces lo hace junto a
 * su repetición; el resto de campos del DTO son obligatorios.
 */
export async function actualizarPerfil(datos: PerfilUpdateInput): Promise<Usuario> {
  const { data } = await axiosClient.put<Usuario>('/api/perfil', datos)
  return data
}
