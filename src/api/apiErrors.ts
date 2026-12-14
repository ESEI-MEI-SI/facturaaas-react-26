import { isAxiosError } from 'axios'
import { ApiError } from './types'

export const MENSAJE_CREDENCIALES = 'Usuario o contraseña no válidos.'
export const MENSAJE_CONEXION =
  'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.'
export const MENSAJE_SERVIDOR =
  'El servidor no está disponible en este momento. Inténtalo de nuevo más tarde.'
export const MENSAJE_PERMISOS = 'No tienes permisos para realizar esta operación.'
export const MENSAJE_GENERICO = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

/** El backend devuelve `{ campo: mensaje }` cuando falla la validación de un DTO. */
function esMapaDeCampos(datos: unknown): datos is Record<string, string> {
  if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) return false
  const claves = Object.keys(datos)
  if (claves.length === 0) return false
  if (claves.includes('status') || claves.includes('message')) return false
  return claves.every((clave) => typeof (datos as Record<string, unknown>)[clave] === 'string')
}

/**
 * Un `403` con cuerpo `{status,message,timestamp}` es una denegación de permisos; el `403`
 * vacío es una sesión no válida o una ruta/método inexistente (§6.3 del contrato).
 */
export function esCuerpoDePermisos(datos: unknown): boolean {
  return typeof datos === 'object' && datos !== null && !Array.isArray(datos) && 'message' in datos
}

function mensajeDelCuerpo(datos: unknown): string | null {
  if (typeof datos !== 'object' || datos === null) return null
  const mensaje = (datos as { message?: unknown }).message
  return typeof mensaje === 'string' ? mensaje : null
}

/**
 * Traduce un fallo de la API a un `ApiError` con mensaje propio y, si procede, con los mensajes
 * por campo que devuelve el backend al validar un DTO.
 * Basado en el contrato verificado: `doc/backend-context.md` §6 y §12.
 */
export function toApiError(error: unknown): ApiError {
  if (!isAxiosError(error)) {
    return new ApiError('unknown', MENSAJE_GENERICO)
  }
  if (!error.response) {
    return new ApiError('network', MENSAJE_CONEXION)
  }

  const { status, data } = error.response

  if (status === 401) {
    return new ApiError('credentials', MENSAJE_CREDENCIALES)
  }

  if (status === 400) {
    if (esMapaDeCampos(data)) {
      const primerMensaje = Object.values(data)[0] ?? MENSAJE_GENERICO
      return new ApiError('validation', primerMensaje, data)
    }
    const mensaje = mensajeDelCuerpo(data)
    if (mensaje === 'Access Denied') {
      return new ApiError('permissions', MENSAJE_PERMISOS)
    }
    if (mensaje) {
      return new ApiError('business', mensaje)
    }
    return new ApiError('unknown', MENSAJE_GENERICO)
  }

  if (status >= 500) {
    return new ApiError('server', MENSAJE_SERVIDOR)
  }

  if (status === 403) {
    // Con cuerpo es una denegación de permisos; vacío es sesión no válida (la cierra el interceptor).
    return esCuerpoDePermisos(data)
      ? new ApiError('permissions', MENSAJE_PERMISOS)
      : new ApiError('unknown', MENSAJE_GENERICO)
  }

  return new ApiError('unknown', MENSAJE_GENERICO)
}
