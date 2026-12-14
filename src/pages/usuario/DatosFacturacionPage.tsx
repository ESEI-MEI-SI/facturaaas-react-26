import { Button } from 'primereact/button'
import { Dropdown } from 'primereact/dropdown'
import { Message } from 'primereact/message'
import { ProgressSpinner } from 'primereact/progressspinner'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ApiError,
  type DatosFacturacion,
  type DatosFacturacionInput,
  type TipoEntidad,
} from '../../api/types'
import { esEmailValido } from '../../api/validacion'
import { CampoTexto } from '../../components/ui/CampoTexto'
import { ErrorNotice } from '../../components/ui/ErrorNotice'
import { useCatalogosFacturacion } from '../../hooks/useCatalogosFacturacion'
import { useDatosFacturacion } from '../../hooks/useDatosFacturacion'

type CampoFiscal =
  | 'nombreComercial'
  | 'nif'
  | 'domicilio'
  | 'localidad'
  | 'codigoPostal'
  | 'provincia'
  | 'telefono'
  | 'emailContacto'
  | 'cuentaBancaria'

type Formulario = Record<CampoFiscal, string>

const ORDEN: CampoFiscal[] = [
  'nombreComercial',
  'nif',
  'domicilio',
  'localidad',
  'codigoPostal',
  'provincia',
  'telefono',
  'emailContacto',
  'cuentaBancaria',
]

const ETIQUETAS: Record<CampoFiscal, string> = {
  nombreComercial: 'Nombre comercial',
  nif: 'NIF',
  domicilio: 'Domicilio',
  localidad: 'Localidad',
  codigoPostal: 'Código postal',
  provincia: 'Provincia',
  telefono: 'Teléfono',
  emailContacto: 'Email de contacto',
  cuentaBancaria: 'Cuenta bancaria',
}

const MAXIMOS: Record<CampoFiscal, number> = {
  nombreComercial: 200,
  nif: 20,
  domicilio: 200,
  localidad: 100,
  codigoPostal: 10,
  provincia: 100,
  telefono: 20,
  emailContacto: 100,
  cuentaBancaria: 50,
}

const FORMULARIO_VACIO: Formulario = {
  nombreComercial: '',
  nif: '',
  domicilio: '',
  localidad: '',
  codigoPostal: '',
  provincia: '',
  telefono: '',
  emailContacto: '',
  cuentaBancaria: '',
}

const TIPOS_ENTIDAD: { label: string; value: TipoEntidad }[] = [
  { label: 'Particular', value: 'PARTICULAR' },
  { label: 'Autónomo', value: 'AUTONOMO' },
  { label: 'Sociedad limitada', value: 'SOCIEDAD_LIMITADA' },
  { label: 'Sociedad anónima', value: 'SOCIEDAD_ANONIMA' },
  { label: 'Cooperativa', value: 'COOPERATIVA' },
  { label: 'ONG', value: 'ONG' },
  { label: 'Otro', value: 'OTRO' },
]

function esTipoEntidadValido(valor: unknown): valor is TipoEntidad {
  return TIPOS_ENTIDAD.some((opcion) => opcion.value === valor)
}

/** Texto opcional: se recorta y un vacío se guarda como ausencia (FR-018). */
function opcional(valor: string): string | null {
  const limpio = valor.trim()
  return limpio === '' ? null : limpio
}

function aDatos(
  formulario: Formulario,
  tipo: TipoEntidad | null,
  tipoIVADefectoId: number | null,
  formaPagoDefectoId: number | null,
): DatosFacturacionInput {
  return {
    nombreComercial: opcional(formulario.nombreComercial),
    nif: opcional(formulario.nif),
    domicilio: opcional(formulario.domicilio),
    localidad: opcional(formulario.localidad),
    codigoPostal: opcional(formulario.codigoPostal),
    provincia: opcional(formulario.provincia),
    telefono: opcional(formulario.telefono),
    emailContacto: opcional(formulario.emailContacto),
    cuentaBancaria: opcional(formulario.cuentaBancaria),
    tipo,
    tipoIVADefectoId,
    formaPagoDefectoId,
  }
}

function aFormulario(datos: DatosFacturacion): Formulario {
  return {
    nombreComercial: datos.nombreComercial ?? '',
    nif: datos.nif ?? '',
    domicilio: datos.domicilio ?? '',
    localidad: datos.localidad ?? '',
    codigoPostal: datos.codigoPostal ?? '',
    provincia: datos.provincia ?? '',
    telefono: datos.telefono ?? '',
    emailContacto: datos.emailContacto ?? '',
    cuentaBancaria: datos.cuentaBancaria ?? '',
  }
}

/** Edición de los datos de facturación propios (H11). */
export function DatosFacturacionPage() {
  const {
    datos,
    cargando,
    errorCarga,
    guardando,
    errorGuardado,
    guardar,
    recargar,
  } = useDatosFacturacion()
  const {
    tiposIVA,
    formasPago,
    cargando: cargandoCatalogos,
    error: errorCatalogos,
    recargar: recargarCatalogos,
  } = useCatalogosFacturacion()
  const navigate = useNavigate()

  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_VACIO)
  const [tipo, setTipo] = useState<TipoEntidad | null>(null)
  const [tipoIVADefectoId, setTipoIVADefectoId] = useState<number | null>(null)
  const [formaPagoDefectoId, setFormaPagoDefectoId] = useState<number | null>(null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [exito, setExito] = useState<string | null>(null)

  useEffect(() => {
    if (!datos) {
      return
    }
    setFormulario(aFormulario(datos))
    setTipo(datos.tipo)
    setTipoIVADefectoId(datos.tipoIVADefectoId)
    setFormaPagoDefectoId(datos.formaPagoDefectoId)
  }, [datos])

  /*
   * El desplegable solo ofrece valores activos: si el guardado ya no está en el catálogo, se
   * muestra vacío y el próximo guardado lo deja sin valor (FR-016).
   */
  const tipoIVAseleccionado =
    tipoIVADefectoId !== null && tiposIVA.some((registro) => registro.id === tipoIVADefectoId)
      ? tipoIVADefectoId
      : null
  const formaPagoSeleccionada =
    formaPagoDefectoId !== null &&
    formasPago.some((registro) => registro.id === formaPagoDefectoId)
      ? formaPagoDefectoId
      : null

  const opcionesTiposIVA = tiposIVA.map((registro) => ({
    label: `${registro.descripcion} (${registro.porcentaje} %)`,
    value: registro.id,
  }))
  const opcionesFormasPago = formasPago.map((registro) => ({
    label: registro.descripcion,
    value: registro.id,
  }))

  const cambiar = (campo: CampoFiscal, valor: string) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actuales) => ({ ...actuales, [campo]: '' }))
    setExito(null)
  }

  /** Validaciones del contrato: ninguno es obligatorio; solo longitudes y formato del email. */
  const validar = (): boolean => {
    const nuevos: Record<string, string> = {}

    for (const campo of ORDEN) {
      if (formulario[campo].trim().length > MAXIMOS[campo]) {
        nuevos[campo] = `${ETIQUETAS[campo]} no puede superar ${MAXIMOS[campo]} caracteres.`
      }
    }

    const email = formulario.emailContacto.trim()
    if (!nuevos.emailContacto && email !== '' && !esEmailValido(email)) {
      nuevos.emailContacto = 'El email de contacto no tiene un formato válido.'
    }

    setErrores(nuevos)
    const primerError = ORDEN.find((campo) => nuevos[campo])
    if (primerError) {
      document.getElementById(`datos-${primerError}`)?.focus()
      return false
    }
    return true
  }

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    // Sin catálogos no se puede distinguir un valor válido de uno desactivado; no se guarda.
    if (guardando || cargandoCatalogos || errorCatalogos !== null || !validar()) {
      return
    }

    try {
      const guardado = await guardar(
        aDatos(formulario, tipo, tipoIVAseleccionado, formaPagoSeleccionada),
      )
      setFormulario(aFormulario(guardado))
      setTipo(guardado.tipo)
      setTipoIVADefectoId(guardado.tipoIVADefectoId)
      setFormaPagoDefectoId(guardado.formaPagoDefectoId)
      setErrores({})
      setExito('Datos de facturación guardados.')
    } catch (fallo) {
      if (fallo instanceof ApiError && Object.keys(fallo.campos).length > 0) {
        setErrores(fallo.campos)
        const primerError = ORDEN.find((campo) => fallo.campos[campo])
        if (primerError) {
          document.getElementById(`datos-${primerError}`)?.focus()
        }
      }
    }
  }

  if (cargando) {
    return (
      <div className="app-cargando">
        <ProgressSpinner aria-label="Cargando datos de facturación" />
      </div>
    )
  }

  if (errorCarga) {
    return (
      <section className="app-tarjeta app-tarjeta--ancha">
        <h1>Datos de facturación</h1>
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCarga.message} />
          <Button label="Reintentar" text onClick={() => void recargar()} />
          <Button label="Volver al inicio" text onClick={() => navigate('/usuario')} />
        </div>
      </section>
    )
  }

  const hayErrorGeneral = errorGuardado !== null && Object.keys(errorGuardado.campos).length === 0

  return (
    <section className="app-tarjeta app-tarjeta--ancha">
      <h1>Datos de facturación</h1>

      {exito && (
        <div className="app-aviso-exito">
          <Message severity="success" text={exito} />
        </div>
      )}

      {datos === null && (
        <p className="app-admin__aviso">
          Todavía no has guardado datos de facturación. Rellena el formulario y pulsa Guardar para
          crearlos.
        </p>
      )}

      {errorCatalogos && (
        <div className="app-error-carga">
          <ErrorNotice mensaje={errorCatalogos} />
          <Button
            label="Reintentar catálogos"
            text
            onClick={() => void recargarCatalogos()}
          />
        </div>
      )}

      {hayErrorGeneral && errorGuardado && <ErrorNotice mensaje={errorGuardado.message} />}

      <form className="app-formulario" onSubmit={enviar} noValidate>
        <h2 className="app-formulario__seccion">Datos fiscales</h2>
        <div className="app-formulario__rejilla">
          {ORDEN.map((campo) => (
            <CampoTexto
              key={campo}
              id={`datos-${campo}`}
              etiqueta={ETIQUETAS[campo]}
              valor={formulario[campo]}
              error={errores[campo]}
              tipo={campo === 'emailContacto' ? 'email' : 'text'}
              onChange={(valor) => cambiar(campo, valor)}
            />
          ))}
        </div>

        <h2 className="app-formulario__seccion">Valores por defecto</h2>
        <div className="app-formulario__rejilla">
          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="datos-tipo">
              Tipo de entidad
            </label>
            <Dropdown
              inputId="datos-tipo"
              value={tipo}
              options={TIPOS_ENTIDAD}
              showClear
              placeholder="Sin definir"
              onChange={(evento) => {
                if (evento.value === null || evento.value === undefined) {
                  setTipo(null)
                } else if (esTipoEntidadValido(evento.value)) {
                  setTipo(evento.value)
                }
                setExito(null)
              }}
            />
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="datos-tipoIVA">
              Tipo de IVA por defecto
            </label>
            <Dropdown
              inputId="datos-tipoIVA"
              value={tipoIVAseleccionado}
              options={opcionesTiposIVA}
              showClear
              disabled={cargandoCatalogos || errorCatalogos !== null}
              placeholder={cargandoCatalogos ? 'Cargando…' : 'Sin definir'}
              onChange={(evento) => {
                setTipoIVADefectoId(typeof evento.value === 'number' ? evento.value : null)
                setExito(null)
              }}
            />
          </div>

          <div className="app-campo">
            <label className="app-campo__etiqueta" htmlFor="datos-formaPago">
              Forma de pago por defecto
            </label>
            <Dropdown
              inputId="datos-formaPago"
              value={formaPagoSeleccionada}
              options={opcionesFormasPago}
              showClear
              disabled={cargandoCatalogos || errorCatalogos !== null}
              placeholder={cargandoCatalogos ? 'Cargando…' : 'Sin definir'}
              onChange={(evento) => {
                setFormaPagoDefectoId(typeof evento.value === 'number' ? evento.value : null)
                setExito(null)
              }}
            />
          </div>
        </div>

        <p className="app-admin__aviso">
          Todos los campos son opcionales. Al guardar se envía el formulario completo: lo que dejes
          vacío se guarda vacío.
        </p>

        <div className="app-formulario__acciones">
          <Button
            type="submit"
            label="Guardar"
            loading={guardando}
            disabled={guardando || cargandoCatalogos || errorCatalogos !== null}
          />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/usuario')}
          />
        </div>
      </form>
    </section>
  )
}
