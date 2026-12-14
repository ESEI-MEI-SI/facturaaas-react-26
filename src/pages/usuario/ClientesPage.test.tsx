import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cliente, Usuario } from '../../api/types'
import { AuthContext, type AuthContextValue } from '../../context'

vi.mock('../../api/clienteService', () => ({ listarClientes: vi.fn() }))

import { listarClientes } from '../../api/clienteService'
import { ClientesPage } from './ClientesPage'

const listarMock = vi.mocked(listarClientes)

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

function cliente(nombre: string, id: number, localidad: string | null = null): Cliente {
  return {
    id,
    usuarioId: 2,
    nombre,
    nif: `N${id}`,
    domicilio: null,
    localidad,
    codigoPostal: null,
    provincia: null,
    email: null,
    telefono: null,
    cuentaBancaria: null,
  }
}

function renderizar(entrada: string | { pathname: string; state: unknown } = '/usuario/clientes') {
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
        <ClientesPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  listarMock.mockReset()
})

describe('ClientesPage', () => {
  it('muestra el mensaje de «sin clientes» cuando la lista viene vacía', async () => {
    listarMock.mockResolvedValue([])

    renderizar()

    expect(await screen.findByText('Todavía no tienes clientes.')).toBeInTheDocument()
  })

  it('muestra los clientes ordenados por nombre', async () => {
    listarMock.mockResolvedValue([cliente('Zeta', 1), cliente('alfa', 2)])

    renderizar()

    await waitFor(() => expect(screen.getByText('alfa')).toBeInTheDocument())
    const filas = screen.getAllByRole('row').slice(1)
    expect(filas[0]).toHaveTextContent('alfa')
    expect(filas[1]).toHaveTextContent('Zeta')
  })

  it('filtra y distingue el vacío por filtro del vacío sin clientes', async () => {
    listarMock.mockImplementation(async (_usuarioId: number, patron?: string) =>
      patron ? [] : [cliente('ACME', 1)],
    )
    renderizar()
    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText('Buscar por nombre o localidad'), {
      target: { value: 'zzz' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    expect(
      await screen.findByText('Ningún cliente coincide con la búsqueda.'),
    ).toBeInTheDocument()
    expect(listarMock).toHaveBeenLastCalledWith(2, 'zzz')
  })

  it('limpia el filtro y recupera la lista completa', async () => {
    listarMock.mockImplementation(async (_usuarioId: number, patron?: string) =>
      patron ? [] : [cliente('ACME', 1)],
    )
    renderizar()
    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText('Buscar por nombre o localidad'), {
      target: { value: 'zzz' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await screen.findByText('Ningún cliente coincide con la búsqueda.')

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }))

    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())
    expect(listarMock).toHaveBeenLastCalledWith(2, undefined)
  })

  it('no ofrece ninguna acción de borrado', async () => {
    listarMock.mockResolvedValue([cliente('ACME', 1)])

    renderizar()

    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /borrar|eliminar/i })).not.toBeInTheDocument()
  })

  it('muestra el aviso de confirmación recibido al volver del formulario', async () => {
    listarMock.mockResolvedValue([cliente('ACME', 1)])

    renderizar({
      pathname: '/usuario/clientes',
      state: { mensaje: 'Cliente guardado correctamente.', severidad: 'success' },
    })

    expect(await screen.findByText('Cliente guardado correctamente.')).toBeInTheDocument()
  })

  it('muestra el error de carga y permite reintentar', async () => {
    listarMock.mockRejectedValueOnce({ isAxiosError: true })
    renderizar()

    expect(await screen.findByText(/No se pudo conectar/)).toBeInTheDocument()

    listarMock.mockResolvedValueOnce([cliente('ACME', 1)])
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())
  })
})
