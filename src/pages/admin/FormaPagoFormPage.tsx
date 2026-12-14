import { Button } from 'primereact/button'
import { Dropdown } from 'primereact/dropdown'
import { InputNumber } from 'primereact/inputnumber'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError } from '../../api/types'
import { CampoTexto } from '../../components/ui/CampoTexto'
import { ErrorNotice } from '../../components/ui/ErrorNotice'
import { useFormaPago } from '../../hooks/useFormaPago'

const ESTADOS = [
  { label: 'Activa', value: true },
  { label: 'Inactiva', value: false },
]

/** Alta y edición de una forma de pago (H8). */
export function FormaPagoFormPage() {
  const { id: idParam } = useParams()
  const id = idParam !== undefined ? Number(idParam) : undefined
  const esEdicion = id !== undefined

  const [parametros] = useSearchParams()
  const usuarioIdUrl = parametros.get('usuarioId')
  const usuarioIdPropietario = usuarioIdUrl !== null ? Number(usuarioIdUrl) : null

  const { forma, cargando, guardando, errorCarga, errorGuardado, crear, actualizar, recargar } =
    useFormaPago(id)
  const navigate = useNavigate()

  const [descripcion, setDescripcion] = useState('')
  const [numeroPagos, setNumeroPagos] = useState<number | null>(null)
  const [periodicidadDias, setPeriodicidadDias] = useState<number | null>(null)
  const [activa, setActiva] = useState(true)
  const [errores, setErrores] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!forma) {
      return
    }
    setDescripcion(forma.descripcion)
    setNumeroPagos(forma.numeroPagos)
    setPeriodicidadDias(forma.periodicidadDias)
    setActiva(forma.activa)
  }, [forma])

  const propietario = esEdicion ? (forma?.usuarioId ?? null) : usuarioIdPropietario

  const validar = (): boolean => {
    const nuevos: Record<string, string> = {}

    if (descripcion.trim() === '') {
      nuevos.descripcion = 'La descripción es obligatoria.'
    } else if (descripcion.trim().length > 100) {
      nuevos.descripcion = 'La descripción no puede superar 100 caracteres.'
    }

    if (numeroPagos === null) {
      nuevos.numeroPagos = 'El número de pagos es obligatorio.'
    } else if (numeroPagos < 1) {
      nuevos.numeroPagos = 'El número de pagos debe ser al menos 1.'
    }

    if (periodicidadDias === null) {
      nuevos.periodicidadDias = 'La periodicidad es obligatoria.'
    } else if (periodicidadDias < 0) {
      nuevos.periodicidadDias = 'La periodicidad debe ser mayor o igual a 0.'
    }

    setErrores(nuevos)
    if (nuevos.descripcion) {
      document.getElementById('forma-descripcion')?.focus()
      return false
    }
    if (nuevos.numeroPagos) {
      document.getElementById('forma-numeroPagos')?.focus()
      return false
    }
    if (nuevos.periodicidadDias) {
      document.getElementById('forma-periodicidadDias')?.focus()
      return false
    }
    return true
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (guardando || !validar()) {
      return
    }

    try {
      if (esEdicion) {
        await actualizar({
          descripcion: descripcion.trim(),
          numeroPagos: numeroPagos as number,
          periodicidadDias: periodicidadDias as number,
          activa,
        })
      } else {
        if (propietario === null) {
          return
        }
        await crear({
          usuarioId: propietario,
          descripcion: descripcion.trim(),
          numeroPagos: numeroPagos as number,
          periodicidadDias: periodicidadDias as number,
          activa: true,
        })
      }
      navigate('/admin/formas-pago', {
        state: {
          mensaje: esEdicion ? 'Forma de pago actualizada.' : 'Forma de pago creada.',
          severidad: 'success',
        },
      })
    } catch (fallo) {
      if (fallo instanceof ApiError && Object.keys(fallo.campos).length > 0) {
        setErrores(fallo.campos)
        const primerError = ['descripcion', 'numeroPagos', 'periodicidadDias'].find(
          (campo) => fallo.campos[campo],
        )
        if (primerError) {
          document.getElementById(`forma-${primerError}`)?.focus()
        }
      }
    }
  }

  if (esEdicion && cargando) {
    return (
      <div className="app-cargando">
        <ProgressSpinner aria-label="Cargando forma de pago" />
      </div>
    )
  }

  if (esEdicion && errorCarga) {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Editar forma de pago</h1>
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCarga.message} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
          <Button
            label="Volver a formas de pago"
            text
            onClick={() => navigate('/admin/formas-pago')}
          />
        </div>
      </section>
    )
  }

  if (!esEdicion && propietario === null) {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Nueva forma de pago</h1>
        <p>Para crear una forma de pago, elige antes un usuario en el listado.</p>
        <Button label="Volver a formas de pago" onClick={() => navigate('/admin/formas-pago')} />
      </section>
    )
  }

  const hayErrorGeneral = errorGuardado !== null && Object.keys(errorGuardado.campos).length === 0

  return (
    <section className="app-tarjeta app-tarjeta--ancha">
      <h1>{esEdicion ? 'Editar forma de pago' : 'Nueva forma de pago'}</h1>

      {propietario !== null && (
        <p className="app-admin__propietario">Usuario propietario: {propietario}</p>
      )}

      {hayErrorGeneral && errorGuardado && <ErrorNotice mensaje={errorGuardado.message} />}

      <form className="app-formulario" onSubmit={enviar} noValidate>
        <div className="app-formulario__rejilla">
          <CampoTexto
            id="forma-descripcion"
            etiqueta="Descripción"
            valor={descripcion}
            error={errores.descripcion}
            onChange={(valor) => {
              setDescripcion(valor)
              setErrores((actuales) => ({ ...actuales, descripcion: '' }))
            }}
          />

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="forma-numeroPagos">
              Número de pagos
            </label>
            <InputNumber
              inputId="forma-numeroPagos"
              value={numeroPagos}
              min={1}
              showButtons
              invalid={Boolean(errores.numeroPagos)}
              aria-describedby={errores.numeroPagos ? 'forma-numeroPagos-error' : undefined}
              onValueChange={(evento) => {
                setNumeroPagos(evento.value ?? null)
                setErrores((actuales) => ({ ...actuales, numeroPagos: '' }))
              }}
            />
            {errores.numeroPagos && (
              <span className="app-campo__error" id="forma-numeroPagos-error">
                {errores.numeroPagos}
              </span>
            )}
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="forma-periodicidadDias">
              Periodicidad (días)
            </label>
            <InputNumber
              inputId="forma-periodicidadDias"
              value={periodicidadDias}
              min={0}
              showButtons
              invalid={Boolean(errores.periodicidadDias)}
              aria-describedby={
                errores.periodicidadDias ? 'forma-periodicidadDias-error' : undefined
              }
              onValueChange={(evento) => {
                setPeriodicidadDias(evento.value ?? null)
                setErrores((actuales) => ({ ...actuales, periodicidadDias: '' }))
              }}
            />
            {errores.periodicidadDias && (
              <span className="app-campo__error" id="forma-periodicidadDias-error">
                {errores.periodicidadDias}
              </span>
            )}
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="forma-activa">
              Estado
            </label>
            <Dropdown
              inputId="forma-activa"
              value={activa}
              options={ESTADOS}
              disabled={!esEdicion}
              onChange={(evento) => setActiva(evento.value === true)}
            />
          </div>
        </div>

        {!esEdicion && (
          <p className="app-admin__aviso">
            La forma se crea activa; podrás cambiar su estado al editarla.
          </p>
        )}

        <div className="app-formulario__acciones">
          <Button type="submit" label="Guardar" loading={guardando} disabled={guardando} />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/admin/formas-pago')}
          />
        </div>
      </form>
    </section>
  )
}
