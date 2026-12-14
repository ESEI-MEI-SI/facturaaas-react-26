import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormaPago } from '../api/types'

vi.mock('../api/formaPagoService', () => ({
  listarFormasPago: vi.fn(),
  desactivarFormaPago: vi.fn(),
}))

import { desactivarFormaPago, listarFormasPago } from '../api/formaPagoService'
import { useFormasPago } from './useFormasPago'

const listarMock = vi.mocked(listarFormasPago)
const desactivarMock = vi.mocked(desactivarFormaPago)

function forma(id: number, descripcion: string): FormaPago {
  return {
    id,
    usuarioId: 2,
    descripcion,
    numeroPagos: 1,
    periodicidadDias: 0,
    activa: true,
  }
}

function Sonda({ usuarioId }: { usuarioId: number | null }) {
  const { formas, cargando, error, desactivar } = useFormasPago(usuarioId)

  return (
    <div>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error">{error ?? ''}</span>
      <ul>
        {formas.map((f) => (
          <li key={f.id}>{f.descripcion}</li>
        ))}
      </ul>
      <button onClick={() => void desactivar(1)}>Desactivar</button>
    </div>
  )
}

beforeEach(() => {
  listarMock.mockReset()
  desactivarMock.mockReset()
})

describe('useFormasPago', () => {
  it('carga las formas del usuario y las ordena por descripción', async () => {
    listarMock.mockResolvedValue([forma(1, 'Transferencia'), forma(2, 'Contado')])

    render(<Sonda usuarioId={2} />)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    const descripciones = screen.getAllByRole('listitem').map((n) => n.textContent)
    expect(descripciones).toEqual(['Contado', 'Transferencia'])
    expect(listarMock).toHaveBeenCalledWith(2)
  })

  it('no consulta si no hay usuario elegido', async () => {
    render(<Sonda usuarioId={null} />)

    await waitFor(() => expect(screen.getByTestId('cargando')).toHaveTextContent('no'))
    expect(listarMock).not.toHaveBeenCalled()
  })

  it('desactiva y recarga', async () => {
    listarMock.mockResolvedValue([forma(1, 'Contado')])
    desactivarMock.mockResolvedValue(undefined)
    render(<Sonda usuarioId={2} />)
    await waitFor(() => expect(screen.getByText('Contado')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(desactivarMock).toHaveBeenCalledWith(1))
    expect(listarMock).toHaveBeenCalledTimes(2)
  })
})
