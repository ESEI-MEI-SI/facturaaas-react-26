import { Message } from 'primereact/message'

interface Props {
  mensaje: string
}

/**
 * Aviso de error accesible. El propio componente `Message` de PrimeReact renderiza
 * `role="alert"`, así que no se duplica en el contenedor (evita doble anuncio).
 */
export function ErrorNotice({ mensaje }: Props) {
  return (
    <div className="app-alerta">
      <Message severity="error" text={mensaje} />
    </div>
  )
}
