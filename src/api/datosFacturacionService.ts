import { isAxiosError } from 'axios'
import { axiosClient } from './axiosClient'
import type { DatosFacturacion, DatosFacturacionInput } from './types'

/**
 * El `404` **con cuerpo vacío** es la señal de «este usuario aún no tiene datos» del contrato
 * (§5.9, §12.5 V9), no un fallo. Cualquier otro `404` se propaga.
 */
function esSinDatos(fallo: unknown): boolean {
  return (
    isAxiosError(fallo) &&
    fallo.response?.status === 404 &&
    !fallo.response.data
  )
}

/** Datos de facturación propios, o `null` si todavía no existen. */
export async function obtenerDatosFacturacion(): Promise<DatosFacturacion | null> {
  try {
    const { data } = await axiosClient.get<DatosFacturacion>('/api/datos-facturacion')
    return data
  } catch (fallo) {
    if (esSinDatos(fallo)) {
      return null
    }
    throw fallo
  }
}

/** Guarda el registro completo: el `PUT` sustituye y crea si no existe. */
export async function guardarDatosFacturacion(
  datos: DatosFacturacionInput,
): Promise<DatosFacturacion> {
  const { data } = await axiosClient.put<DatosFacturacion>('/api/datos-facturacion', datos)
  return data
}
