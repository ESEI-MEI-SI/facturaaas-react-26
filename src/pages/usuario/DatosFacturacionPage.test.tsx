import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DatosFacturacion, FormaPago, TipoIVA, Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'

vi.mock('../../api/datosFacturacionService', () => ({
  obtenerDatosFacturacion: vi.fn(),
  guardarDatosFacturacion: vi.fn(),
}))
vi.mock('../../api/tipoIVAService', () => ({ listarTiposIVAActivos: vi.fn() }))
vi.mock('../../api/formaPagoService', () => ({ listarFormasPago: vi.fn() }))

import {
  guardarDatosFacturacion,
  obtenerDatosFacturacion,
} from '../../api/datosFacturacionService'
import { listarFormasPago } from '../../api/formaPagoService'
import { listarTiposIVAActivos } from '../../api/tipoIVAService'
import { DatosFacturacionPage } from './DatosFacturacionPage'

const obtenerMock = vi.mocked(obtenerDatosFacturacion)
const guardarMock = vi.mocked(guardarDatosFacturacion)
const tiposMock = vi.mocked(listarTiposIVAActivos)
const formasMock = vi.mocked(listarFormasPago)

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

const TIPO_IVA: TipoIVA = { id: 1, descripcion: 'IVA Normal', porcentaje: 21, activo: true }
const FORMA: FormaPago = {
  id: 1,
  usuarioId: 2,
  descripcion: 'Contado',
  numeroPagos: 1,
  periodicidadDias: 0,
  activa: true,
}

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

const ENTRADA_VACIA = {
  nombreComercial: null,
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

function InicioSonda() {
  return <p>Inicio del usuario</p>
}

function renderizar() {
  const valor: AuthContextValue = {
    usuario: USUARIO,
    accessToken: 'token',
    isAuthenticated: true,
    avisoSesion: null,
    login: vi.fn(),
    logout: vi.fn(),
  }

  render(
    <AuthContext.Provider value={valor}>
      <MemoryRouter initialEntries={['/usuario/datos-facturacion']}>
        <Routes>
          <Route path="/usuario" element={<InicioSonda />} />
          <Route path="/usuario/datos-facturacion" element={<DatosFacturacionPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

async function esperarFormulario() {
  await waitFor(() => expect(screen.getByLabelText('Nombre comercial')).toBeInTheDocument())
  await waitFor(() => expect(screen.getByLabelText('Tipo de IVA por defecto')).toBeEnabled())
}

/** PrimeReact abre el panel al pulsar el disparador, no el campo de texto. */
function abrirDropdown(id: string) {
  const input = document.getElementById(id)
  const disparador = input?.closest('.p-dropdown')?.querySelector('.p-dropdown-trigger')
  if (!disparador) {
    throw new Error(`No se encontró el desplegable ${id}`)
  }
  fireEvent.click(disparador)
}

beforeEach(() => {
  obtenerMock.mockReset()
  guardarMock.mockReset()
  tiposMock.mockReset()
  formasMock.mockReset()
  obtenerMock.mockResolvedValue(null)
  tiposMock.mockResolvedValue([TIPO_IVA])
  formasMock.mockResolvedValue([FORMA])
})

describe('DatosFacturacionPage', () => {
  it('muestra el error de carga y permite reintentar', async () => {
    obtenerMock.mockRejectedValueOnce({ isAxiosError: true })
    renderizar()

    expect(
      await screen.findByText(/No se pudo conectar con el servidor/),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    await esperarFormulario()
  })

  it('sin datos ofrece el formulario vacío y lo explica', async () => {
    renderizar()

    await esperarFormulario()
    expect(screen.getByText(/Todavía no has guardado datos de facturación/)).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre comercial')).toHaveValue('')
  })

  it('carga los datos guardados', async () => {
    obtenerMock.mockResolvedValue(DATOS)

    renderizar()

    await esperarFormulario()
    expect(screen.getByLabelText('Nombre comercial')).toHaveValue('Factura SaaS')
    expect(screen.getByLabelText('Localidad')).toHaveValue('Vigo')
    expect(screen.queryByText(/Todavía no has guardado/)).not.toBeInTheDocument()
  })

  it('valida longitudes y email sin llamar al servicio', async () => {
    renderizar()
    await esperarFormulario()

    fireEvent.change(screen.getByLabelText('Nombre comercial'), { target: { value: 'a'.repeat(201) } })
    fireEvent.change(screen.getByLabelText('Email de contacto'), { target: { value: 'mal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      screen.getByText('Nombre comercial no puede superar 200 caracteres.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('El email de contacto no tiene un formato válido.'),
    ).toBeInTheDocument()
    expect(guardarMock).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Nombre comercial')).toHaveFocus()
  })

  it('guarda el formulario completo con los vacíos a null', async () => {
    guardarMock.mockResolvedValue({
      ...DATOS,
      nombreComercial: 'Factura SaaS',
      localidad: 'Vigo',
      tipo: null,
      tipoIVADefectoId: null,
      formaPagoDefectoId: null,
    })
    renderizar()
    await esperarFormulario()

    fireEvent.change(screen.getByLabelText('Nombre comercial'), { target: { value: ' Factura SaaS ' } })
    fireEvent.change(screen.getByLabelText('Localidad'), { target: { value: 'Vigo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(guardarMock).toHaveBeenCalledWith({
        ...ENTRADA_VACIA,
        nombreComercial: 'Factura SaaS',
        localidad: 'Vigo',
      }),
    )
    expect(screen.getByText('Datos de facturación guardados.')).toBeInTheDocument()
    expect(screen.queryByText('Inicio del usuario')).not.toBeInTheDocument()
  })

  it('guarda los valores por defecto elegidos', async () => {
    guardarMock.mockResolvedValue(DATOS)
    renderizar()
    await esperarFormulario()

    abrirDropdown('datos-tipo')
    fireEvent.click(await screen.findByText('Autónomo'))

    abrirDropdown('datos-tipoIVA')
    fireEvent.click(await screen.findByText('IVA Normal (21 %)'))

    abrirDropdown('datos-formaPago')
    fireEvent.click(await screen.findByText('Contado'))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(guardarMock).toHaveBeenCalledWith({
        ...ENTRADA_VACIA,
        tipo: 'AUTONOMO',
        tipoIVADefectoId: 1,
        formaPagoDefectoId: 1,
      }),
    )
  })

  it('no reenvía un valor por defecto que ya no está activo', async () => {
    obtenerMock.mockResolvedValue({ ...DATOS, tipoIVADefectoId: 99, formaPagoDefectoId: 99 })
    guardarMock.mockResolvedValue({ ...DATOS, tipoIVADefectoId: null, formaPagoDefectoId: null })
    renderizar()
    await esperarFormulario()

    expect(screen.getAllByText('Sin definir').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(guardarMock).toHaveBeenCalledWith(
        expect.objectContaining({ tipoIVADefectoId: null, formaPagoDefectoId: null }),
      ),
    )
  })

  it('avisa del error de catálogos y bloquea el guardado', async () => {
    tiposMock.mockRejectedValue({ isAxiosError: true })

    renderizar()

    expect(
      await screen.findByText(/No se pudo conectar con el servidor/),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
  })

  it('muestra un aviso general para los errores de negocio', async () => {
    guardarMock.mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 400,
        data: { message: 'Forma de pago no encontrada para el usuario' },
      },
    })
    renderizar()
    await esperarFormulario()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      await screen.findByText('Forma de pago no encontrada para el usuario'),
    ).toBeInTheDocument()
  })

  it('cancela y vuelve al inicio', async () => {
    renderizar()
    await esperarFormulario()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByText('Inicio del usuario')).toBeInTheDocument()
    expect(guardarMock).not.toHaveBeenCalled()
  })
})
