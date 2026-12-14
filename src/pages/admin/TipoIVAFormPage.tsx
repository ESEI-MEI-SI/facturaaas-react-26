import { Button } from 'primereact/button'
import { Dropdown } from 'primereact/dropdown'
import { InputNumber } from 'primereact/inputnumber'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../../api/types'
import { CampoTexto } from '../../components/ui/CampoTexto'
import { ErrorNotice } from '../../components/ui/ErrorNotice'
import { useTipoIVA } from '../../hooks/useTipoIVA'

const ESTADOS = [
  { label: 'Activo', value: true },
  { label: 'Inactivo', value: false },
]

/** Alta y edición de un tipo de IVA (H6). */
export function TipoIVAFormPage() {
  const { id: idParam } = useParams()
  const id = idParam !== undefined ? Number(idParam) : undefined
  const esEdicion = id !== undefined

  const { tipo, cargando, guardando, errorCarga, errorGuardado, crear, actualizar, recargar } =
    useTipoIVA(id)
  const navigate = useNavigate()

  const [descripcion, setDescripcion] = useState('')
  const [porcentaje, setPorcentaje] = useState<number | null>(null)
  const [activo, setActivo] = useState(true)
  const [errores, setErrores] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!tipo) {
      return
    }
    setDescripcion(tipo.descripcion)
    setPorcentaje(tipo.porcentaje)
    setActivo(tipo.activo)
  }, [tipo])

  const cambiarDescripcion = (valor: string) => {
    setDescripcion(valor)
    setErrores((actuales) => ({ ...actuales, descripcion: '' }))
  }

  const cambiarPorcentaje = (valor: number | null) => {
    setPorcentaje(valor)
    setErrores((actuales) => ({ ...actuales, porcentaje: '' }))
  }

  const validar = (): boolean => {
    const nuevos: Record<string, string> = {}

    if (descripcion.trim() === '') {
      nuevos.descripcion = 'La descripción es obligatoria.'
    } else if (descripcion.trim().length > 100) {
      nuevos.descripcion = 'La descripción no puede superar 100 caracteres.'
    }

    if (porcentaje === null) {
      nuevos.porcentaje = 'El porcentaje es obligatorio.'
    } else if (porcentaje < 0 || porcentaje > 100) {
      nuevos.porcentaje = 'El porcentaje debe estar entre 0 y 100.'
    }

    setErrores(nuevos)
    if (nuevos.descripcion) {
      document.getElementById('tipo-descripcion')?.focus()
      return false
    }
    if (nuevos.porcentaje) {
      document.getElementById('tipo-porcentaje')?.focus()
      return false
    }
    return true
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (guardando || !validar()) {
      return
    }

    const datos = {
      descripcion: descripcion.trim(),
      porcentaje: porcentaje as number,
      activo: esEdicion ? activo : true,
    }

    try {
      if (esEdicion) {
        await actualizar(datos)
      } else {
        await crear(datos)
      }
      navigate('/admin/tipos-iva', {
        state: {
          mensaje: esEdicion ? 'Tipo de IVA actualizado.' : 'Tipo de IVA creado.',
          severidad: 'success',
        },
      })
    } catch (fallo) {
      if (fallo instanceof ApiError && Object.keys(fallo.campos).length > 0) {
        setErrores(fallo.campos)
        const primerError = ['descripcion', 'porcentaje'].find((campo) => fallo.campos[campo])
        if (primerError) {
          document.getElementById(`tipo-${primerError}`)?.focus()
        }
      }
    }
  }

  if (esEdicion && cargando) {
    return (
      <div className="app-cargando">
        <ProgressSpinner aria-label="Cargando tipo de IVA" />
      </div>
    )
  }

  if (esEdicion && errorCarga) {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Editar tipo de IVA</h1>
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCarga.message} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
          <Button label="Volver a tipos de IVA" text onClick={() => navigate('/admin/tipos-iva')} />
        </div>
      </section>
    )
  }

  const hayErrorGeneral = errorGuardado !== null && Object.keys(errorGuardado.campos).length === 0

  return (
    <section className="app-tarjeta app-tarjeta--ancha">
      <h1>{esEdicion ? 'Editar tipo de IVA' : 'Nuevo tipo de IVA'}</h1>

      {hayErrorGeneral && errorGuardado && <ErrorNotice mensaje={errorGuardado.message} />}

      <form className="app-formulario" onSubmit={enviar} noValidate>
        <div className="app-formulario__rejilla">
          <CampoTexto
            id="tipo-descripcion"
            etiqueta="Descripción"
            valor={descripcion}
            error={errores.descripcion}
            onChange={cambiarDescripcion}
          />

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="tipo-porcentaje">
              Porcentaje (%)
            </label>
            <InputNumber
              inputId="tipo-porcentaje"
              value={porcentaje}
              min={0}
              max={100}
              showButtons
              invalid={Boolean(errores.porcentaje)}
              aria-describedby={errores.porcentaje ? 'tipo-porcentaje-error' : undefined}
              onValueChange={(evento) => cambiarPorcentaje(evento.value ?? null)}
            />
            {errores.porcentaje && (
              <span className="app-campo__error" id="tipo-porcentaje-error">
                {errores.porcentaje}
              </span>
            )}
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="tipo-activo">
              Estado
            </label>
            <Dropdown
              inputId="tipo-activo"
              value={activo}
              options={ESTADOS}
              disabled={!esEdicion}
              onChange={(evento) => setActivo(evento.value === true)}
            />
          </div>
        </div>

        {!esEdicion && (
          <p className="app-admin__aviso">
            El tipo se crea activo; podrás cambiar su estado al editarlo.
          </p>
        )}

        <div className="app-formulario__acciones">
          <Button type="submit" label="Guardar" loading={guardando} disabled={guardando} />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/admin/tipos-iva')}
          />
        </div>
      </form>
    </section>
  )
}
