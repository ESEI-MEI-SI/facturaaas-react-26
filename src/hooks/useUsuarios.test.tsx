import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../api/types'

vi.mock('../api/usuarioService', () => ({
  listarUsuarios: vi.fn(),
  desactivarUsuario: vi.fn(),
}))

import { desactivarUsuario, listarUsuarios } from '../api/usuarioService'
import { useUsuarios } from './useUsuarios'

const listarMock = vi.mocked(listarUsuarios)
const desactivarMock = vi.mocked(desactivarUsuario)

function usuario(login: string, id: number, activo = true): Usuario {
  return {
    id,
    login,
    nombre: login,
    email: `${login}@example.com`,
    rol: 'USUARIO',
    activo,
    fechaCreacion: '2026-01-01T10:00:00',
    fechaUltimoAcceso: null,
  }
}

function Sonda() {
  const { usuarios, cargando, error, errorAccion, desactivar } = useUsuarios()

  return (
    <div>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error">{error ?? ''}</span>
      <span data-testid="error-accion">{errorAccion ?? ''}</span>
      <ul>
        {usuarios.map((u) => (
          <li key={u.id}>{u.login}</li>
        ))}
      </ul>
      <button onClick={() => void desactivar(2)}>Desactivar</button>
    </div>
  )
}

beforeEach(() => {
  listarMock.mockReset()
  desactivarMock.mockReset()
})

describe('useUsuarios', () => {
  it('carga y ordena por login', async () => {
    listarMock.mockResolvedValue([usuario('zeta', 1), usuario('alfa', 2)])

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    const logins = screen.getAllByRole('listitem').map((n) => n.textContent)
    expect(logins).toEqual(['alfa', 'zeta'])
  })

  it('expone el error de carga', async () => {
    listarMock.mockRejectedValue({ isAxiosError: true })

    render(<Sonda />)

    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('No se pudo conectar'))
  })

  it('desactiva y recarga la lista', async () => {
    listarMock.mockResolvedValue([usuario('user', 2)])
    desactivarMock.mockResolvedValue(undefined)
    render(<Sonda />)
    await waitFor(() => expect(screen.getByText('user')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(desactivarMock).toHaveBeenCalledWith(2))
    expect(listarMock).toHaveBeenCalledTimes(2)
  })

  it('guarda el error de la acción sin borrar la lista', async () => {
    listarMock.mockResolvedValue([usuario('user', 2)])
    desactivarMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 403, data: { status: 403, message: 'Acceso denegado' } },
    })
    render(<Sonda />)
    await waitFor(() => expect(screen.getByText('user')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() =>
      expect(screen.getByTestId('error-accion')).toHaveTextContent('No tienes permisos'),
    )
    expect(screen.getByText('user')).toBeInTheDocument()
  })
})
