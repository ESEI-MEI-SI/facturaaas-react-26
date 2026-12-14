import { Link } from 'react-router-dom'
import { SECCIONES_USUARIO } from '../../router/navigation'

/** Home del rol USUARIO (H9). */
export function UserHomePage() {
  return (
    <section>
      <h1>Mi espacio de facturación</h1>
      <p>
        Desde aquí se accede al perfil, a los datos de facturación y a la gestión de clientes,
        facturas y pagos.
      </p>
      <ul>
        {SECCIONES_USUARIO.map((seccion) => (
          <li key={seccion.id}>
            <Link to={seccion.ruta}>{seccion.etiqueta}</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
