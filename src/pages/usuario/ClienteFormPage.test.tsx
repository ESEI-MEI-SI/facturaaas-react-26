import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cliente, Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'

vi.mock('../../api/clienteService', () => ({
  crearCliente: vi.fn(),
  obtenerCliente: vi.fn(),
  actualizarCliente: vi.fn(),
}))

import { actualizarCliente, crearCliente, obtenerCliente } from '../../api/clienteService'
import { ClienteFormPage } from './ClienteFormPage'

const crearMock = vi.mocked(crearCliente)
const obtenerMock = vi.mocked(obtenerCliente)
const actualizarMock = vi.mocked(actualizarCliente)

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

const CLIENTE: Cliente = {
  id: 9,
  usuarioId: 2,
  nombre: 'ACME',
  nif: 'B1',
  domicilio: 'Calle 1',
  localidad: 'Vigo',
  codigoPostal: null,
  provincia: null,
  email: 'acme@example.com',
  telefono: null,
  cuentaBancaria: null,
}

function ListadoSonda() {
  const location = useLocation()
  const estado = location.state as { mensaje?: string } | null
  return <p>Listado de clientes {estado?.mensaje ?? ''}</p>
}

function renderizar(entrada = '/usuario/clientes/nuevo') {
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
      <MemoryRouter initialEntries={[entrada]}>
        <Routes>
          <Route path="/usuario/clientes" element={<ListadoSonda />} />
          <Route path="/usuario/clientes/nuevo" element={<ClienteFormPage />} />
          <Route path="/usuario/clientes/:id" element={<ClienteFormPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  crearMock.mockReset()
  obtenerMock.mockReset()
  actualizarMock.mockReset()
})

describe('ClienteFormPage (alta)', () => {
  it('muestra los obligatorios y no llama al servicio', () => {
    renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('Nombre es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('NIF es obligatorio.')).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Nombre')).toHaveFocus()
  })

  it('valida el formato del email y las longitudes', () => {
    renderizar()

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'ACME' } })
    fireEvent.change(screen.getByLabelText('NIF'), { target: { value: 'B1' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'no-es-email' } })
    fireEvent.change(screen.getByLabelText('Código postal'), { target: { value: '12345678901' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El email no tiene un formato válido.')).toBeInTheDocument()
    expect(screen.getByText('Código postal no puede superar 10 caracteres.')).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('crea el cliente con el propietario de la sesión y vuelve al listado con aviso', async () => {
    crearMock.mockResolvedValue(CLIENTE)
    renderizar()

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: '  ACME  ' } })
    fireEvent.change(screen.getByLabelText('NIF'), { target: { value: ' B1 ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de clientes/)).toBeInTheDocument())
    expect(crearMock).toHaveBeenCalledWith(2, {
      nombre: 'ACME',
      nif: 'B1',
      domicilio: null,
      localidad: null,
      codigoPostal: null,
      provincia: null,
      email: null,
      telefono: null,
      cuentaBancaria: null,
    })
    expect(screen.getByText(/Cliente guardado correctamente/)).toBeInTheDocument()
  })

  it('cancela y vuelve al listado sin crear', () => {
    renderizar()

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'ACME' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByText(/Listado de clientes/)).toBeInTheDocument()
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('muestra los errores por campo del servidor', async () => {
    crearMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { email: 'El email ya existe' } },
    })
    renderizar()

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'ACME' } })
    fireEvent.change(screen.getByLabelText('NIF'), { target: { value: 'B1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El email ya existe')).toBeInTheDocument()
  })
})

describe('ClienteFormPage (edición)', () => {
  it('precarga los datos y guarda el objeto completo', async () => {
    obtenerMock.mockResolvedValue(CLIENTE)
    actualizarMock.mockResolvedValue({ ...CLIENTE, nombre: 'ACME 2' })
    renderizar('/usuario/clientes/9')

    await waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveValue('ACME'))
    expect(screen.getByLabelText('Domicilio')).toHaveValue('Calle 1')

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'ACME 2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(screen.getByText(/Listado de clientes/)).toBeInTheDocument())
    expect(actualizarMock).toHaveBeenCalledWith(9, {
      nombre: 'ACME 2',
      nif: 'B1',
      domicilio: 'Calle 1',
      localidad: 'Vigo',
      codigoPostal: null,
      provincia: null,
      email: 'acme@example.com',
      telefono: null,
      cuentaBancaria: null,
    })
    expect(crearMock).not.toHaveBeenCalled()
  })

  it('avisa y vuelve al listado cuando el cliente no es propio', async () => {
    obtenerMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 403, data: { status: 403, message: 'Acceso denegado' } },
    })
    renderizar('/usuario/clientes/9')

    await waitFor(() =>
      expect(screen.getByText(/No tienes acceso a ese cliente/)).toBeInTheDocument(),
    )
  })

  it('muestra el error de carga y permite reintentar cuando no es de permisos', async () => {
    obtenerMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 500, data: null },
    })
    renderizar('/usuario/clientes/9')

    expect(await screen.findByText(/servidor no está disponible/)).toBeInTheDocument()

    obtenerMock.mockResolvedValueOnce(CLIENTE)
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveValue('ACME'))
  })
})
