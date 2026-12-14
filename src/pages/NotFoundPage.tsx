import { Link } from 'react-router-dom'

/** Pantalla para direcciones que no corresponden a ninguna ruta conocida. */
export function NotFoundPage() {
  return (
    <section className="app-pagina-aviso">
      <h1>Página no encontrada</h1>
      <p>La dirección solicitada no corresponde a ninguna pantalla de la aplicación.</p>
      <Link to="/">Volver al inicio</Link>
    </section>
  )
}
