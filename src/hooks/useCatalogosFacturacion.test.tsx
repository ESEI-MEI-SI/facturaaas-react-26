import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormaPago, TipoIVA, Usuario } from '../api/types'
import { AuthContext, type AuthContextValue } from '../context'

vi.mock('../api/tipoIVAService', () => ({ listarTiposIVAActivos: vi.fn() }))
vi.mock('../api/formaPagoService', () => ({ listarFormasPago: vi.fn() }))

import { listarFormasPago } from '../api/formaPagoService'
import { listarTiposIVAActivos } from '../api/tipoIVAService'
import { useCatalogosFacturacion } from './useCatalogosFacturacion'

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

const TIPO: TipoIVA = { id: 1, descripcion: 'IVA Normal', porcentaje: 21, activo: true }
const FORMA: FormaPago = {
  id: 1,
  usuarioId: 2,
  descripcion: 'Contado',
  numeroPagos: 1,
  periodicidadDias: 0,
  activa: true,
}

function Sonda() {
  const { tiposIVA, formasPago, cargando, error, recargar } = useCatalogosFacturacion()

  return (
    <div>
      <span data-testid="tipos">{tiposIVA.length}</span>
      <span data-testid="formas">{formasPago.length}</span>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error">{error ?? ''}</span>
      <button onClick={() => void recargar()}>Recargar</button>
    </div>
  )
}

function renderizar(usuario: Usuario | null = USUARIO) {
  const valor: AuthContextValue = {
    usuario,
    accessToken: 'token',
    isAuthenticated: usuario !== null,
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
  tiposMock.mockReset()
  formasMock.mockReset()
})

describe('useCatalogosFacturacion', () => {
  it('carga IVA activos y formas propias activas del usuario', async () => {
    tiposMock.mockResolvedValue([TIPO])
    formasMock.mockResolvedValue([FORMA])

    renderizar()

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    expect(screen.getByTestId('tipos')).toHaveTextContent('1')
    expect(screen.getByTestId('formas')).toHaveTextContent('1')
    expect(formasMock).toHaveBeenCalledWith(2, true)
  })

  it('expone el error y permite reintentar', async () => {
    tiposMock.mockRejectedValueOnce({ isAxiosError: true })
    formasMock.mockResolvedValue([FORMA])

    renderizar()

    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('No se pudo conectar'))

    tiposMock.mockResolvedValue([TIPO])
    fireEvent.click(screen.getByRole('button', { name: 'Recargar' }))

    await waitFor(() => expect(screen.getByTestId('tipos')).toHaveTextContent('1'))
  })

  it('no consulta si no hay usuario en la sesión', async () => {
    renderizar(null)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    expect(tiposMock).not.toHaveBeenCalled()
    expect(formasMock).not.toHaveBeenCalled()
  })
})
