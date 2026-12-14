import { AxiosHeaders, type AxiosAdapter } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axiosClient, setGetAccessToken, setOnSessionInvalid } from './axiosClient'

const adaptadorOriginal = axiosClient.defaults.adapter

afterEach(() => {
  axiosClient.defaults.adapter = adaptadorOriginal
  setGetAccessToken(() => null)
  setOnSessionInvalid(() => undefined)
})

function rechazarCon(status: number, data: unknown) {
  axiosClient.defaults.adapter = () =>
    Promise.reject({ isAxiosError: true, response: { status, data } })
}

describe('axiosClient', () => {
  it('no cierra la sesión ante un 403 de permisos (con cuerpo)', async () => {
    const onSessionInvalid = vi.fn()
    setOnSessionInvalid(onSessionInvalid)
    rechazarCon(403, { status: 403, message: 'Acceso denegado', timestamp: '2026-12-14T10:00:00' })

    await expect(axiosClient.get('/api/prueba')).rejects.toBeTruthy()

    expect(onSessionInvalid).not.toHaveBeenCalled()
  })

  it('cierra la sesión ante un 403 vacío', async () => {
    const onSessionInvalid = vi.fn()
    setOnSessionInvalid(onSessionInvalid)
    rechazarCon(403, '')

    await expect(axiosClient.get('/api/prueba')).rejects.toBeTruthy()

    expect(onSessionInvalid).toHaveBeenCalledTimes(1)
  })

  it('no cierra la sesión ante un error de negocio', async () => {
    const onSessionInvalid = vi.fn()
    setOnSessionInvalid(onSessionInvalid)
    rechazarCon(400, { status: 400, message: 'El login ya existe' })

    await expect(axiosClient.get('/api/prueba')).rejects.toBeTruthy()

    expect(onSessionInvalid).not.toHaveBeenCalled()
  })

  it('añade la cabecera Bearer cuando hay token', async () => {
    let autorizacion = ''
    const adaptador: AxiosAdapter = async (config) => {
      autorizacion = String(config.headers.get('Authorization') ?? '')
      return { data: {}, status: 200, statusText: 'OK', headers: new AxiosHeaders(), config }
    }
    axiosClient.defaults.adapter = adaptador
    setGetAccessToken(() => 'token-de-prueba')

    await axiosClient.get('/api/prueba')

    expect(autorizacion).toBe('Bearer token-de-prueba')
  })
})
