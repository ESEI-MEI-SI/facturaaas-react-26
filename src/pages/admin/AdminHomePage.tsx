import { Link } from 'react-router-dom'
import { SECCIONES_ADMINISTRADOR } from '../../router/navigation'

/** Home del rol ADMINISTRADOR (H2). */
export function AdminHomePage() {
  return (
    <section>
      <h1>Administración</h1>
      <p>
        Desde aquí se gestionan los usuarios, los tipos de IVA y las formas de pago de la
        aplicación.
      </p>
      <ul>
        {SECCIONES_ADMINISTRADOR.map((seccion) => (
          <li key={seccion.id}>
            <Link to={seccion.ruta}>{seccion.etiqueta}</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
