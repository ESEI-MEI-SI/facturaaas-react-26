import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormaPago, FormaPagoCreateInput, FormaPagoUpdateInput } from './types'

vi.mock('./axiosClient', () => ({
  axiosClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import { axiosClient } from './axiosClient'
import {
  actualizarFormaPago,
  crearFormaPago,
  desactivarFormaPago,
  listarFormasPago,
  obtenerFormaPago,
} from './formaPagoService'

const getMock = vi.mocked(axiosClient.get)
const postMock = vi.mocked(axiosClient.post)
const putMock = vi.mocked(axiosClient.put)
const deleteMock = vi.mocked(axiosClient.delete)

const FORMA: FormaPago = {
  id: 1,
  usuarioId: 2,
  descripcion: 'Contado',
  numeroPagos: 1,
  periodicidadDias: 0,
  activa: true,
}

const ALTA: FormaPagoCreateInput = {
  usuarioId: 2,
  descripcion: 'Quincenal',
  numeroPagos: 2,
  periodicidadDias: 15,
  activa: true,
}

const EDICION: FormaPagoUpdateInput = {
  descripcion: 'Quincenal editada',
  numeroPagos: 3,
  periodicidadDias: 10,
  activa: true,
}

beforeEach(() => {
  getMock.mockReset()
  postMock.mockReset()
  putMock.mockReset()
  deleteMock.mockReset()
})

describe('formaPagoService', () => {
  it('lista por usuario sin enviar soloActivas cuando es falso', async () => {
    getMock.mockResolvedValue({ data: [FORMA] })

    await listarFormasPago(2)

    expect(getMock).toHaveBeenCalledWith('/api/formas-pago', { params: { usuarioId: 2 } })
  })

  it('lista solo las activas cuando se pide', async () => {
    getMock.mockResolvedValue({ data: [FORMA] })

    await listarFormasPago(2, true)

    expect(getMock).toHaveBeenCalledWith('/api/formas-pago', {
      params: { usuarioId: 2, soloActivas: true },
    })
  })

  it('obtiene una forma por id', async () => {
    getMock.mockResolvedValue({ data: FORMA })

    await obtenerFormaPago(1)

    expect(getMock).toHaveBeenCalledWith('/api/formas-pago/1')
  })

  it('crea con el propietario', async () => {
    postMock.mockResolvedValue({ data: FORMA })

    await crearFormaPago(ALTA)

    expect(postMock).toHaveBeenCalledWith('/api/formas-pago', ALTA)
  })

  it('actualiza sin enviar el propietario', async () => {
    putMock.mockResolvedValue({ data: FORMA })

    await actualizarFormaPago(1, EDICION)

    expect(putMock).toHaveBeenCalledWith('/api/formas-pago/1', EDICION)
    expect(putMock.mock.calls[0]?.[1]).not.toHaveProperty('usuarioId')
  })

  it('desactiva la forma de pago', async () => {
    deleteMock.mockResolvedValue({ data: undefined })

    await desactivarFormaPago(1)

    expect(deleteMock).toHaveBeenCalledWith('/api/formas-pago/1')
  })
})
