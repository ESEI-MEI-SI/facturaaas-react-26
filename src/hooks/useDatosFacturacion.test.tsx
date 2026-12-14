import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DatosFacturacion } from '../api/types'

vi.mock('../api/datosFacturacionService', () => ({
  obtenerDatosFacturacion: vi.fn(),
  guardarDatosFacturacion: vi.fn(),
}))

import {
  guardarDatosFacturacion,
  obtenerDatosFacturacion,
} from '../api/datosFacturacionService'
import { useDatosFacturacion } from './useDatosFacturacion'

const obtenerMock = vi.mocked(obtenerDatosFacturacion)
const guardarMock = vi.mocked(guardarDatosFacturacion)

const DATOS: DatosFacturacion = {
  id: 1,
  usuarioId: 2,
  nombreComercial: 'Factura SaaS',
  nif: null,
  domicilio: null,
  localidad: null,
  codigoPostal: null,
  provincia: null,
  telefono: null,
  emailContacto: null,
  cuentaBancaria: null,
  tipo: null,
  tipoIVADefectoId: null,
  formaPagoDefectoId: null,
}

function Sonda() {
  const { datos, cargando, errorCarga, errorGuardado, guardar } = useDatosFacturacion()

  return (
    <div>
      <span data-testid="datos">{datos?.nombreComercial ?? 'sin datos'}</span>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error-carga">{errorCarga?.kind ?? ''}</span>
      <span data-testid="error-guardado">{errorGuardado?.kind ?? ''}</span>
      <button
        onClick={() => {
          guardar({
            nombreComercial: 'Nuevo',
            nif: null,
            domicilio: null,
            localidad: null,
            codigoPostal: null,
            provincia: null,
            telefono: null,
            emailContacto: null,
            cuentaBancaria: null,
            tipo: null,
            tipoIVADefectoId: null,
            formaPagoDefectoId: null,
          }).catch(() => undefined)
        }}
      >
        Guardar
      </button>
    </div>
  )
}

beforeEach(() => {
  obtenerMock.mockReset()
  guardarMock.mockReset()
})

describe('useDatosFacturacion', () => {
  it('sin datos deja null y no lo trata como error', async () => {
    obtenerMock.mockResolvedValue(null)

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    expect(screen.getByTestId('datos')).toHaveTextContent('sin datos')
    expect(screen.getByTestId('error-carga')).toHaveTextContent('')
  })

  it('carga el registro existente', async () => {
    obtenerMock.mockResolvedValue(DATOS)

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('datos')).toHaveTextContent('Factura SaaS'))
  })

  it('expone el error de carga', async () => {
    obtenerMock.mockRejectedValue({ isAxiosError: true })

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('error-carga')).toHaveTextContent('network'))
  })

  it('guarda y sustituye los datos con la respuesta', async () => {
    obtenerMock.mockResolvedValue(null)
    guardarMock.mockResolvedValue({ ...DATOS, nombreComercial: 'Nuevo' })
    render(<Sonda />)
    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByTestId('datos')).toHaveTextContent('Nuevo'))
    expect(guardarMock).toHaveBeenCalledWith(
      expect.objectContaining({ nombreComercial: 'Nuevo', tipoIVADefectoId: null }),
    )
  })
})
