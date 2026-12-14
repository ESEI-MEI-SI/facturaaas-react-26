import { InputText } from 'primereact/inputtext'

interface Props {
  id: string
  etiqueta: string
  valor: string
  error?: string
  tipo?: 'text' | 'email' | 'tel' | 'password'
  deshabilitado?: boolean
  onChange: (valor: string) => void
}

/** Campo de texto con etiqueta asociada, error visible y atributos accesibles. */
export function CampoTexto({
  id,
  etiqueta,
  valor,
  error,
  tipo = 'text',
  deshabilitado = false,
  onChange,
}: Props) {
  return (
    <div className="app-campo">
      <label className="app-campo__etiqueta" htmlFor={id}>
        {etiqueta}
      </label>
      <InputText
        id={id}
        name={id}
        type={tipo}
        value={valor}
        disabled={deshabilitado}
        invalid={Boolean(error)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(evento) => onChange(evento.target.value)}
      />
      {error && (
        <span className="app-campo__error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  )
}
