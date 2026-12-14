interface Props {
  seccion: string
}

/** Aviso para secciones que todavía no tienen funcionalidad en el backend (FR-018). */
export function UnavailableNotice({ seccion }: Props) {
  return (
    <div className="app-aviso" role="status">
      <p>La sección «{seccion}» todavía no está disponible.</p>
      <p>Todavía no existe la funcionalidad correspondiente en el servidor.</p>
    </div>
  )
}
