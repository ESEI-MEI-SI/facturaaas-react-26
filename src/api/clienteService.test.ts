import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cliente, ClienteInput } from './types'

vi.mock('./axiosClient', () => ({
  axiosClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}))

import { axiosClient } from './axiosClient'
import { actualizarCliente, crearCliente, listarClientes, obtenerCliente } from './clienteService'

const getMock = vi.mocked(axiosClient.get)
const postMock = vi.mocked(axiosClient.post)
const putMock = vi.mocked(axiosClient.put)

const CLIENTE: Cliente = {
  id: 1,
  usuarioId: 2,
  nombre: 'ACME',
  nif: 'B12345678',
  domicilio: null,
  localidad: 'Vigo',
  codigoPostal: null,
  provincia: null,
  email: null,
  telefono: null,
  cuentaBancaria: null,
}

const DATOS: ClienteInput = {
  nombre: 'Nuevo',
  nif: 'N1',
  domicilio: null,
  localidad: 'Ourense',
  codigoPostal: null,
  provincia: null,
  email: null,
  telefono: null,
  cuentaBancaria: null,
}

beforeEach(() => {
  getMock.mockReset()
  postMock.mockReset()
  putMock.mockReset()
})

describe('clienteService', () => {
  it('lista sin patrón enviando solo el propietario', async () => {
    getMock.mockResolvedValue({ data: [CLIENTE] })

    const resultado = await listarClientes(2)

    expect(getMock).toHaveBeenCalledWith('/api/clientes', { params: { usuarioId: 2 } })
    expect(resultado).toEqual([CLIENTE])
  })

  it('lista con patrón y lo envía como parámetro', async () => {
    getMock.mockResolvedValue({ data: [] })

    await listarClientes(2, 'acme')

    expect(getMock).toHaveBeenCalledWith('/api/clientes', {
      params: { usuarioId: 2, patron: 'acme' },
    })
  })

  it('obtiene un cliente por id', async () => {
    getMock.mockResolvedValue({ data: CLIENTE })

    const resultado = await obtenerCliente(7)

    expect(getMock).toHaveBeenCalledWith('/api/clientes/7')
    expect(resultado).toEqual(CLIENTE)
  })

  it('crea un cliente con el propietario de la sesión', async () => {
    postMock.mockResolvedValue({ data: CLIENTE })

    await crearCliente(2, DATOS)

    expect(postMock).toHaveBeenCalledWith('/api/clientes', { usuarioId: 2, ...DATOS })
  })

  it('actualiza sin enviar el propietario', async () => {
    putMock.mockResolvedValue({ data: CLIENTE })

    await actualizarCliente(7, DATOS)

    expect(putMock).toHaveBeenCalledWith('/api/clientes/7', DATOS)
    expect(putMock.mock.calls[0]?.[1]).not.toHaveProperty('usuarioId')
  })

  it('propaga los errores del cliente HTTP', async () => {
    const fallo = new Error('sin conexión')
    getMock.mockRejectedValue(fallo)

    await expect(listarClientes(2)).rejects.toBe(fallo)
  })
})
