import { axiosClient } from './axiosClient'
import type { AuthResponse, LoginRequest } from './types'

/**
 * Autentica contra el backend y devuelve la credencial y los datos del usuario.
 * No captura errores: los propaga como `AxiosError` (R12).
 */
export async function login(credenciales: LoginRequest): Promise<AuthResponse> {
  const { data } = await axiosClient.post<AuthResponse>('/api/auth/login', credenciales)
  return data
}
