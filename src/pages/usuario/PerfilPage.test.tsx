import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Usuario } from '../../api/types'

vi.mock('../../api/perfilService', () => ({
  obtenerPerfil: vi.fn(),
  actualizarPerfil: vi.fn(),
}))

import { actualizarPerfil, obtenerPerfil } from '../../api/perfilService'
import { PerfilPage } from './PerfilPage'

const obtenerMock = vi.mocked(obtenerPerfil)
const actualizarMock = vi.mocked(actualizarPerfil)

const PERFIL: Usuario = {
  id: 2,
  login: 'user',
  nombre: 'Usuario Demo',
  email: 'user@facturaaas.com',
  rol: 'USUARIO',
  activo: true,
  fechaCreacion: '2026-01-01T10:00:00',
  fechaUltimoAcceso: null,
}

function InicioSonda() {
  return <p>Inicio del usuario</p>
}

function renderizar() {
  render(
    <MemoryRouter initialEntries={['/usuario/perfil']}>
      <Routes>
        <Route path="/usuario" element={<InicioSonda />} />
        <Route path="/usuario/perfil" element={<PerfilPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function esperarCarga() {
  await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue('user@facturaaas.com'))
}

beforeEach(() => {
  obtenerMock.mockReset()
  actualizarMock.mockReset()
  obtenerMock.mockResolvedValue(PERFIL)
})

describe('PerfilPage', () => {
  it('muestra el error de carga y permite reintentar', async () => {
    obtenerMock.mockRejectedValueOnce({ isAxiosError: true })
    renderizar()

    expect(
      await screen.findByText(/No se pudo conectar con el servidor/),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    await esperarCarga()
  })

  it('muestra los datos de la cuenta y los campos editables', async () => {
    renderizar()

    await esperarCarga()
    expect(screen.getByText('user')).toBeInTheDocument()
    expect(screen.getByText('USUARIO')).toBeInTheDocument()
    expect(screen.getByText('Activo')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('Usuario Demo')
  })

  it('valida los obligatorios sin llamar al servicio', async () => {
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: '   ' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('El email es obligatorio.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveFocus()
    expect(actualizarMock).not.toHaveBeenCalled()
  })

  it('rechaza un email con formato inválido', async () => {
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'mal' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('El email no tiene un formato válido.')).toBeInTheDocument()
    expect(actualizarMock).not.toHaveBeenCalled()
  })

  it('exige la contraseña mínima y su coincidencia', async () => {
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: '12345' } })
    fireEvent.change(screen.getByLabelText('Repetir contraseña nueva'), {
      target: { value: '12345' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      screen.getByText('La contraseña debe tener al menos 6 caracteres.'),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'secreto1' } })
    fireEvent.change(screen.getByLabelText('Repetir contraseña nueva'), {
      target: { value: 'secreto2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument()
    expect(actualizarMock).not.toHaveBeenCalled()
  })

  it('guarda sin contraseña, se queda y muestra el aviso', async () => {
    actualizarMock.mockResolvedValue({ ...PERFIL, nombre: 'Nombre Nuevo' })
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: ' Nombre Nuevo ' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'nuevo@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(actualizarMock).toHaveBeenCalledWith({
        nombre: 'Nombre Nuevo',
        email: 'nuevo@example.com',
      }),
    )
    expect(screen.getByText('Perfil actualizado.')).toBeInTheDocument()
    expect(screen.queryByText('Inicio del usuario')).not.toBeInTheDocument()
  })

  it('guarda con contraseña y vacía los dos campos', async () => {
    actualizarMock.mockResolvedValue(PERFIL)
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'secreto1' } })
    fireEvent.change(screen.getByLabelText('Repetir contraseña nueva'), {
      target: { value: 'secreto1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(actualizarMock).toHaveBeenCalledWith({
        nombre: 'Usuario Demo',
        email: 'user@facturaaas.com',
        password: 'secreto1',
        repetirPassword: 'secreto1',
      }),
    )
    await waitFor(() => expect(screen.getByLabelText('Contraseña nueva')).toHaveValue(''))
    expect(screen.getByLabelText('Repetir contraseña nueva')).toHaveValue('')
  })

  it('muestra los errores por campo del servidor', async () => {
    actualizarMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { email: 'El email ya existe' } },
    })
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'admin@facturaaas.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El email ya existe')).toBeInTheDocument()
  })

  it('muestra un aviso general para los errores de negocio', async () => {
    actualizarMock.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { message: 'Las contraseñas no coinciden' } },
    })
    renderizar()
    await esperarCarga()

    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'secreto1' } })
    fireEvent.change(screen.getByLabelText('Repetir contraseña nueva'), {
      target: { value: 'secreto1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument()
  })

  it('cancela y vuelve al inicio', async () => {
    renderizar()
    await esperarCarga()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(await screen.findByText('Inicio del usuario')).toBeInTheDocument()
    expect(actualizarMock).not.toHaveBeenCalled()
  })
})
