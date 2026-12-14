import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TipoIVA, TipoIVAInput } from './types'

vi.mock('./axiosClient', () => ({
  axiosClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import { axiosClient } from './axiosClient'
import {
  actualizarTipoIVA,
  crearTipoIVA,
  desactivarTipoIVA,
  listarTiposIVA,
  listarTiposIVAActivos,
  obtenerTipoIVA,
} from './tipoIVAService'

const getMock = vi.mocked(axiosClient.get)
const postMock = vi.mocked(axiosClient.post)
const putMock = vi.mocked(axiosClient.put)
const deleteMock = vi.mocked(axiosClient.delete)

const TIPO: TipoIVA = { id: 1, descripcion: 'IVA Normal', porcentaje: 21, activo: true }
const DATOS: TipoIVAInput = { descripcion: 'IVA Especial', porcentaje: 15, activo: true }

beforeEach(() => {
  getMock.mockReset()
  postMock.mockReset()
  putMock.mockReset()
  deleteMock.mockReset()
})

describe('tipoIVAService', () => {
  it('lista los tipos de IVA', async () => {
    getMock.mockResolvedValue({ data: [TIPO] })

    await listarTiposIVA()

    expect(getMock).toHaveBeenCalledWith('/api/tipos-iva')
  })

  it('lista los tipos activos', async () => {
    getMock.mockResolvedValue({ data: [TIPO] })

    await listarTiposIVAActivos()

    expect(getMock).toHaveBeenCalledWith('/api/tipos-iva/activos')
  })

  it('obtiene un tipo por id', async () => {
    getMock.mockResolvedValue({ data: TIPO })

    await obtenerTipoIVA(1)

    expect(getMock).toHaveBeenCalledWith('/api/tipos-iva/1')
  })

  it('crea un tipo de IVA', async () => {
    postMock.mockResolvedValue({ data: TIPO })

    await crearTipoIVA(DATOS)

    expect(postMock).toHaveBeenCalledWith('/api/tipos-iva', DATOS)
  })

  it('actualiza un tipo de IVA', async () => {
    putMock.mockResolvedValue({ data: TIPO })

    await actualizarTipoIVA(1, DATOS)

    expect(putMock).toHaveBeenCalledWith('/api/tipos-iva/1', DATOS)
  })

  it('desactiva un tipo de IVA', async () => {
    deleteMock.mockResolvedValue({ data: undefined })

    await desactivarTipoIVA(1)

    expect(deleteMock).toHaveBeenCalledWith('/api/tipos-iva/1')
  })

  it('propaga los errores', async () => {
    const fallo = new Error('sin conexión')
    getMock.mockRejectedValue(fallo)

    await expect(listarTiposIVA()).rejects.toBe(fallo)
  })
})
