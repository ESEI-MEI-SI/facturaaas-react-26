import { Outlet } from 'react-router-dom'
import { AppHeader } from './AppHeader'
import { RoleNav } from './RoleNav'

/** Layout común de las rutas protegidas: cabecera, navegación y contenido. */
export function MainLayout() {
  return (
    <div className="app-layout">
      <AppHeader />
      <div className="app-body">
        <RoleNav />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
