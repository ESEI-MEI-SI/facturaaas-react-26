import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario, UsuarioCreateInput, UsuarioUpdateInput } from './types'

vi.mock('./axiosClient', () => ({
  axiosClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

import { axiosClient } from './axiosClient'
import {
  actualizarUsuario,
  crearUsuario,
  desactivarUsuario,
  listarUsuarios,
  obtenerUsuario,
} from './usuarioService'

const getMock = vi.mocked(axiosClient.get)
const postMock = vi.mocked(axiosClient.post)
const putMock = vi.mocked(axiosClient.put)
const deleteMock = vi.mocked(axiosClient.delete)

const USUARIO: Usuario = {
  id: 2,
  login: 'user',
  nombre: 'Usuario Demo',
  email: 'user@facturaaas.com',
  rol: 'USUARIO',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

const ALTA: UsuarioCreateInput = {
  login: 'nuevo',
  password: 'secreto1',
  nombre: 'Nuevo',
  email: 'nuevo@example.com',
}

const EDICION: UsuarioUpdateInput = {
  login: 'user',
  nombre: 'Usuario Demo',
  email: 'user@facturaaas.com',
  rol: 'ADMINISTRADOR',
  activo: false,
}

beforeEach(() => {
  getMock.mockReset()
  postMock.mockReset()
  putMock.mockReset()
  deleteMock.mockReset()
})

describe('usuarioService', () => {
  it('lista los usuarios', async () => {
    getMock.mockResolvedValue({ data: [USUARIO] })

    const resultado = await listarUsuarios()

    expect(getMock).toHaveBeenCalledWith('/api/usuarios')
    expect(resultado).toEqual([USUARIO])
  })

  it('obtiene un usuario por id', async () => {
    getMock.mockResolvedValue({ data: USUARIO })

    await obtenerUsuario(2)

    expect(getMock).toHaveBeenCalledWith('/api/usuarios/2')
  })

  it('crea un usuario con los datos del alta', async () => {
    postMock.mockResolvedValue({ data: USUARIO })

    await crearUsuario(ALTA)

    expect(postMock).toHaveBeenCalledWith('/api/usuarios', ALTA)
  })

  it('actualiza con el DTO completo, incluidos los campos no editables', async () => {
    putMock.mockResolvedValue({ data: USUARIO })

    await actualizarUsuario(2, EDICION)

    expect(putMock).toHaveBeenCalledWith('/api/usuarios/2', EDICION)
  })

  it('desactiva el usuario', async () => {
    deleteMock.mockResolvedValue({ data: undefined })

    await desactivarUsuario(2)

    expect(deleteMock).toHaveBeenCalledWith('/api/usuarios/2')
  })

  it('propaga los errores', async () => {
    const fallo = new Error('sin conexión')
    getMock.mockRejectedValue(fallo)

    await expect(listarUsuarios()).rejects.toBe(fallo)
  })
})
