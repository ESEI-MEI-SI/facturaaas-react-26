import { Button } from 'primereact/button'
import { Tag } from 'primereact/tag'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context'

/** Cabecera común: aplicación, identidad de la persona y cierre de sesión (FR-024). */
export function AppHeader() {
  const { usuario, logout } = useAuth()

  return (
    <header className="app-header">
      <Link className="app-header__brand" to="/">
        FACTURAaaS
      </Link>
      {usuario && (
        <div className="app-header__identidad">
          <span className="app-header__nombre">{usuario.nombre}</span>
          <Tag value={usuario.rol} />
          <Button label="Desconectar" severity="secondary" outlined onClick={logout} />
        </div>
      )}
    </header>
  )
}
