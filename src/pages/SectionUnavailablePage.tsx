import { UnavailableNotice } from '../components/ui/UnavailableNotice'

interface Props {
  titulo: string
}

/** Pantalla de una sección de menú que aún no tiene funcionalidad (FR-018). */
export function SectionUnavailablePage({ titulo }: Props) {
  return (
    <section className="app-pagina-aviso">
      <h1>{titulo}</h1>
      <UnavailableNotice seccion={titulo} />
    </section>
  )
}
