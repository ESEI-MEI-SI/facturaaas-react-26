import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from '../components/layout/MainLayout'
import { useAuth } from '../context'
import { AdminHomePage } from '../pages/admin/AdminHomePage'
import { FormaPagoFormPage } from '../pages/admin/FormaPagoFormPage'
import { FormasPagoPage } from '../pages/admin/FormasPagoPage'
import { TipoIVAFormPage } from '../pages/admin/TipoIVAFormPage'
import { TiposIVAPage } from '../pages/admin/TiposIVAPage'
import { UsuarioFormPage } from '../pages/admin/UsuarioFormPage'
import { UsuariosPage } from '../pages/admin/UsuariosPage'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { SectionUnavailablePage } from '../pages/SectionUnavailablePage'
import { ClientesPage } from '../pages/usuario/ClientesPage'
import { ClienteFormPage } from '../pages/usuario/ClienteFormPage'
import { DatosFacturacionPage } from '../pages/usuario/DatosFacturacionPage'
import { PerfilPage } from '../pages/usuario/PerfilPage'
import { UserHomePage } from '../pages/usuario/UserHomePage'
import { SECCIONES_USUARIO, homePorRol } from './navigation'
import { ProtectedRoute } from './ProtectedRoute'

/** Entrada de la aplicación: decide entre acceso y home según la sesión. */
function Inicio() {
  const { isAuthenticated, usuario } = useAuth()

  if (!isAuthenticated || !usuario) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={homePorRol(usuario.rol)} replace />
}

/** Rutas públicas, protegidas por rol y comodín. */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute rolRequerido="ADMINISTRADOR" />}>
          <Route element={<MainLayout />}>
            <Route path="/admin" element={<AdminHomePage />} />
            <Route path="/admin/usuarios" element={<UsuariosPage />} />
            <Route path="/admin/usuarios/nuevo" element={<UsuarioFormPage />} />
            <Route path="/admin/usuarios/:id" element={<UsuarioFormPage />} />
            <Route path="/admin/tipos-iva" element={<TiposIVAPage />} />
            <Route path="/admin/tipos-iva/nuevo" element={<TipoIVAFormPage />} />
            <Route path="/admin/tipos-iva/:id" element={<TipoIVAFormPage />} />
            <Route path="/admin/formas-pago" element={<FormasPagoPage />} />
            <Route path="/admin/formas-pago/nuevo" element={<FormaPagoFormPage />} />
            <Route path="/admin/formas-pago/:id" element={<FormaPagoFormPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute rolRequerido="USUARIO" />}>
          <Route element={<MainLayout />}>
            <Route path="/usuario" element={<UserHomePage />} />
            <Route path="/usuario/perfil" element={<PerfilPage />} />
            <Route path="/usuario/datos-facturacion" element={<DatosFacturacionPage />} />
            <Route path="/usuario/clientes" element={<ClientesPage />} />
            <Route path="/usuario/clientes/nuevo" element={<ClienteFormPage />} />
            <Route path="/usuario/clientes/:id" element={<ClienteFormPage />} />
            {SECCIONES_USUARIO.filter(
              (seccion) =>
                seccion.id !== 'clientes' &&
                seccion.id !== 'perfil' &&
                seccion.id !== 'datos-facturacion',
            ).map((seccion) => (
              <Route
                key={seccion.id}
                path={seccion.ruta}
                element={<SectionUnavailablePage titulo={seccion.etiqueta} />}
              />
            ))}
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
