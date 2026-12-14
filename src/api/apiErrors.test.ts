import { describe, expect, it } from 'vitest'
import {
  MENSAJE_CONEXION,
  MENSAJE_CREDENCIALES,
  MENSAJE_GENERICO,
  MENSAJE_PERMISOS,
  MENSAJE_SERVIDOR,
  toApiError,
} from './apiErrors'

function errorHttp(status: number, data: unknown): unknown {
  return { isAxiosError: true, response: { status, data } }
}

describe('toApiError', () => {
  it('traduce un 401 a credenciales no válidas', () => {
    const error = toApiError(
      errorHttp(401, { status: 401, message: 'Credenciales inválidas', timestamp: 'x' }),
    )
    expect(error.kind).toBe('credentials')
    expect(error.message).toBe(MENSAJE_CREDENCIALES)
  })

  it('traduce un 400 con mapa de campos a validación con los mensajes por campo', () => {
    const error = toApiError(
      errorHttp(400, { nombre: 'El nombre es obligatorio', nif: 'El NIF es obligatorio' }),
    )
    expect(error.kind).toBe('validation')
    expect(error.campos).toEqual({
      nombre: 'El nombre es obligatorio',
      nif: 'El NIF es obligatorio',
    })
    expect(error.message).toBe('El nombre es obligatorio')
  })

  it('traduce un 400 con Access Denied a falta de permisos', () => {
    const error = toApiError(errorHttp(400, { status: 400, message: 'Access Denied' }))
    expect(error.kind).toBe('permissions')
    expect(error.message).toBe(MENSAJE_PERMISOS)
    expect(error.campos).toEqual({})
  })

  it('traduce un 400 con mensaje de negocio', () => {
    const error = toApiError(errorHttp(400, { status: 400, message: 'El login ya existe' }))
    expect(error.kind).toBe('business')
    expect(error.message).toBe('El login ya existe')
  })

  it('traduce un 403 con cuerpo a falta de permisos', () => {
    const error = toApiError(
      errorHttp(403, { status: 403, message: 'Acceso denegado', timestamp: 'x' }),
    )
    expect(error.kind).toBe('permissions')
    expect(error.message).toBe(MENSAJE_PERMISOS)
  })

  it('deja un 403 vacío como caso residual desconocido', () => {
    const error = toApiError(errorHttp(403, ''))
    expect(error.kind).toBe('unknown')
    expect(error.message).toBe(MENSAJE_GENERICO)
  })

  it('traduce un 5xx a error de servidor', () => {
    const error = toApiError(errorHttp(500, null))
    expect(error.kind).toBe('server')
    expect(error.message).toBe(MENSAJE_SERVIDOR)
  })

  it('traduce la ausencia de respuesta a error de conexión', () => {
    const error = toApiError({ isAxiosError: true })
    expect(error.kind).toBe('network')
    expect(error.message).toBe(MENSAJE_CONEXION)
  })

  it('traduce un error que no viene de Axios a error inesperado', () => {
    const error = toApiError(new Error('otra cosa'))
    expect(error.kind).toBe('unknown')
    expect(error.message).toBe(MENSAJE_GENERICO)
  })
})
