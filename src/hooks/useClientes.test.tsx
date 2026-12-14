import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cliente, Usuario } from '../api/types'
import { AuthContext, type AuthContextValue } from '../context'

vi.mock('../api/clienteService', () => ({ listarClientes: vi.fn() }))

import { listarClientes } from '../api/clienteService'
import { useClientes } from './useClientes'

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

function cliente(nombre: string, id: number): Cliente {
  return {
    id,
    usuarioId: 2,
    nombre,
    nif: `N${id}`,
    domicilio: null,
    localidad: null,
    codigoPostal: null,
    provincia: null,
    email: null,
    telefono: null,
    cuentaBancaria: null,
  }
}

function Sonda() {
  const { clientes, filtro, cargando, error, buscar, limpiar } = useClientes()

  return (
    <div>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="filtro">{filtro}</span>
      <span data-testid="error">{error ?? ''}</span>
      <ul>
        {clientes.map((c) => (
          <li key={c.id}>{c.nombre}</li>
        ))}
      </ul>
      <button onClick={() => void buscar('acme')}>Buscar</button>
      <button onClick={() => void limpiar()}>Limpiar</button>
    </div>
  )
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
      <Sonda />
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  listarMock.mockReset()
})

describe('useClientes', () => {
  it('carga al montar, ordena por nombre y quita el estado de carga', async () => {
    listarMock.mockResolvedValue([cliente('Zeta', 1), cliente('alfa', 2)])

    renderizar()

    await waitFor(() => {
      expect(screen.getByTestId('cargando')).toHaveTextContent('no')
    })
    const nombres = screen.getAllByRole('listitem').map((nodo) => nodo.textContent)
    expect(nombres).toEqual(['alfa', 'Zeta'])
    expect(listarMock).toHaveBeenCalledWith(2, undefined)
  })

  it('busca con el texto del filtro y lo guarda como filtro aplicado', async () => {
    listarMock.mockResolvedValue([cliente('ACME', 1)])
    renderizar()
    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }))

    await waitFor(() => {
      expect(listarMock).toHaveBeenLastCalledWith(2, 'acme')
      expect(screen.getByTestId('filtro')).toHaveTextContent('acme')
    })
  })

  it('limpia el filtro y vuelve a pedir la lista completa', async () => {
    listarMock.mockResolvedValue([cliente('ACME', 1)])
    renderizar()
    await waitFor(() => expect(screen.getByText('ACME')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }))

    await waitFor(() => {
      expect(listarMock).toHaveBeenLastCalledWith(2, undefined)
      expect(screen.getByTestId('filtro')).toHaveTextContent('')
    })
  })

  it('expone un mensaje de error si la carga falla', async () => {
    listarMock.mockRejectedValue({ isAxiosError: true })

    renderizar()

    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('No se pudo conectar')
    })
  })

  it('deja la lista vacía cuando no hay clientes', async () => {
    listarMock.mockResolvedValue([])

    renderizar()

    await waitFor(() => {
      expect(screen.getByTestId('cargando')).toHaveTextContent('no')
    })
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})
