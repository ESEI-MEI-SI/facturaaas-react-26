import axios, { type AxiosInstance } from 'axios'
import { esCuerpoDePermisos } from './apiErrors'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

let getAccessToken: () => string | null = () => null
let onSessionInvalid: () => void = () => {}

/** Registra la función que aporta el token; la llama `AuthProvider`. */
export function setGetAccessToken(fn: () => string | null): void {
  getAccessToken = fn
}

/** Registra la función que reacciona ante un rechazo de sesión; la llama `AuthProvider`. */
export function setOnSessionInvalid(fn: () => void): void {
  onSessionInvalid = fn
}

/** Instancia única de Axios para toda la aplicación. */
export const axiosClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

axiosClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

axiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Solo el `403` VACÍO significa sesión no válida. El `403` con cuerpo es una denegación
    // de permisos y NO debe cerrar la sesión (§6.3 del contrato del backend).
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 403 &&
      !esCuerpoDePermisos(error.response.data)
    ) {
      onSessionInvalid()
    }
    return Promise.reject(error)
  },
)
