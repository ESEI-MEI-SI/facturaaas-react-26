import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DatosFacturacion, DatosFacturacionInput } from './types'

vi.mock('./axiosClient', () => ({
  axiosClient: { get: vi.fn(), put: vi.fn() },
}))

import { axiosClient } from './axiosClient'
import {
  guardarDatosFacturacion,
  obtenerDatosFacturacion,
} from './datosFacturacionService'

const getMock = vi.mocked(axiosClient.get)
const putMock = vi.mocked(axiosClient.put)

const DATOS: DatosFacturacion = {
  id: 1,
  usuarioId: 2,
  nombreComercial: 'Factura SaaS',
  nif: '00000000T',
  domicilio: null,
  localidad: 'Vigo',
  codigoPostal: null,
  provincia: null,
  telefono: null,
  emailContacto: null,
  cuentaBancaria: null,
  tipo: 'AUTONOMO',
  tipoIVADefectoId: 1,
  formaPagoDefectoId: 1,
}

const ENTRADA: DatosFacturacionInput = {
  nombreComercial: 'Factura SaaS',
  nif: '00000000T',
  domicilio: null,
  localidad: 'Vigo',
  codigoPostal: null,
  provincia: null,
  telefono: null,
  emailContacto: null,
  cuentaBancaria: null,
  tipo: 'AUTONOMO',
  tipoIVADefectoId: 1,
  formaPagoDefectoId: 1,
}

beforeEach(() => {
  getMock.mockReset()
  putMock.mockReset()
})

describe('datosFacturacionService', () => {
  it('obtiene los datos guardados', async () => {
    getMock.mockResolvedValue({ data: DATOS })

    await expect(obtenerDatosFacturacion()).resolves.toEqual(DATOS)
    expect(getMock).toHaveBeenCalledWith('/api/datos-facturacion')
  })

  it('traduce el 404 vacío a null (sin datos)', async () => {
    getMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: '' },
    })

    await expect(obtenerDatosFacturacion()).resolves.toBeNull()
  })

  it('propaga un 404 con cuerpo', async () => {
    const fallo = {
      isAxiosError: true,
      response: { status: 404, data: { message: 'Ruta no encontrada' } },
    }
    getMock.mockRejectedValue(fallo)

    await expect(obtenerDatosFacturacion()).rejects.toBe(fallo)
  })

  it('guarda el registro completo con los vacíos a null', async () => {
    putMock.mockResolvedValue({ data: DATOS })

    await guardarDatosFacturacion(ENTRADA)

    expect(putMock).toHaveBeenCalledWith('/api/datos-facturacion', ENTRADA)
    expect(ENTRADA).not.toHaveProperty('id')
    expect(ENTRADA).not.toHaveProperty('usuarioId')
  })

  it('propaga el 400 de negocio', async () => {
    const fallo = {
      isAxiosError: true,
      response: { status: 400, data: { message: 'Tipo de IVA no encontrado' } },
    }
    putMock.mockRejectedValue(fallo)

    await expect(guardarDatosFacturacion(ENTRADA)).rejects.toBe(fallo)
  })
})
