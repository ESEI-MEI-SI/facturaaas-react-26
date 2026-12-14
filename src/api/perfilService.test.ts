import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PerfilUpdateInput, Usuario } from './types'

vi.mock('./axiosClient', () => ({
  axiosClient: { get: vi.fn(), put: vi.fn() },
}))

import { axiosClient } from './axiosClient'
import { actualizarPerfil, obtenerPerfil } from './perfilService'

const getMock = vi.mocked(axiosClient.get)
const putMock = vi.mocked(axiosClient.put)

const PERFIL: Usuario = {
  id: 2,
  login: 'user',
  nombre: 'Usuario Demo',
  email: 'user@facturaaas.com',
  rol: 'USUARIO',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

beforeEach(() => {
  getMock.mockReset()
  putMock.mockReset()
})

describe('perfilService', () => {
  it('obtiene el perfil sin enviar identificadores', async () => {
    getMock.mockResolvedValue({ data: PERFIL })

    await expect(obtenerPerfil()).resolves.toEqual(PERFIL)
    expect(getMock).toHaveBeenCalledWith('/api/perfil')
  })

  it('actualiza el perfil con la contraseña y su repetición', async () => {
    putMock.mockResolvedValue({ data: PERFIL })
    const datos: PerfilUpdateInput = {
      nombre: 'Usuario Demo',
      email: 'user@facturaaas.com',
      password: 'nueva123',
      repetirPassword: 'nueva123',
    }

    await actualizarPerfil(datos)

    expect(putMock).toHaveBeenCalledWith('/api/perfil', datos)
  })

  it('actualiza el perfil sin claves de contraseña cuando no se escribe', async () => {
    putMock.mockResolvedValue({ data: PERFIL })
    const datos: PerfilUpdateInput = { nombre: 'Usuario Demo', email: 'user@facturaaas.com' }

    await actualizarPerfil(datos)

    const enviado = putMock.mock.calls[0]?.[1] as Record<string, unknown>
    expect(enviado).not.toHaveProperty('password')
    expect(enviado).not.toHaveProperty('repetirPassword')
  })

  it('propaga el 400 con mapa de campos', async () => {
    const fallo = {
      isAxiosError: true,
      response: { status: 400, data: { email: 'Email no válido' } },
    }
    putMock.mockRejectedValue(fallo)

    await expect(
      actualizarPerfil({ nombre: 'Demo', email: 'mal' }),
    ).rejects.toBe(fallo)
  })

  it('propaga el 400 de negocio', async () => {
    const fallo = {
      isAxiosError: true,
      response: { status: 400, data: { message: 'El email ya existe' } },
    }
    putMock.mockRejectedValue(fallo)

    await expect(
      actualizarPerfil({ nombre: 'Demo', email: 'admin@facturaaas.com' }),
    ).rejects.toBe(fallo)
  })
})
