/** Tipos del contrato de autenticación. Fuente: `doc/backend-context.md` §3 y §12. */

export type Rol = 'ADMINISTRADOR' | 'USUARIO'

export interface Usuario {
  id: number
  login: string
  nombre: string
  email: string
  rol: Rol
  activo: boolean
  /** Fecha ISO local, por ejemplo `2026-12-14T00:46:11.427222`. */
  fechaCreacion: string
  /** Puede ser `null`; el primer acceso devuelve el valor anterior. */
  fechaUltimoAcceso: string | null
}

export interface LoginRequest {
  login: string
  password: string
}

export interface AuthResponse {
  token: string
  tipo: 'Bearer'
  usuario: Usuario
}

export interface Sesion {
  accessToken: string
  usuario: Usuario
}

export type ApiErrorKind =
  | 'credentials'
  | 'validation'
  | 'permissions'
  | 'business'
  | 'network'
  | 'server'
  | 'unknown'

/** Error de la API ya traducido a un mensaje mostrable, con los errores por campo si los hay. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly campos: Record<string, string>

  constructor(kind: ApiErrorKind, message: string, campos: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.campos = campos
  }
}

export interface SeccionNavegacion {
  id: string
  etiqueta: string
  ruta: string
  roles: Rol[]
}

/** Cliente tal y como lo devuelve el backend. */
export interface Cliente {
  id: number
  usuarioId: number
  nombre: string
  nif: string
  domicilio: string | null
  localidad: string | null
  codigoPostal: string | null
  provincia: string | null
  email: string | null
  telefono: string | null
  cuentaBancaria: string | null
}

/** Datos editables de un cliente (sin identificadores). */
export type ClienteInput = Omit<Cliente, 'id' | 'usuarioId'>

/** Datos del alta de un usuario administrado. */
export interface UsuarioCreateInput {
  login: string
  password: string
  nombre: string
  email: string
}

/** Datos de la edición de un usuario: el servidor solo aplica rol y activo. */
export interface UsuarioUpdateInput {
  login: string
  nombre: string
  email: string
  rol: Rol
  activo: boolean
}

/**
 * Datos editables del perfil propio (H10). La contraseña solo se envía si se escribe, y en ese
 * caso viajan las dos claves.
 */
export interface PerfilUpdateInput {
  nombre: string
  email: string
  password?: string
  repetirPassword?: string
}

export interface TipoIVA {
  id: number
  descripcion: string
  porcentaje: number
  activo: boolean
}

export type TipoIVAInput = Omit<TipoIVA, 'id'>

export interface FormaPago {
  id: number
  usuarioId: number
  descripcion: string
  numeroPagos: number
  periodicidadDias: number
  activa: boolean
}

export type FormaPagoCreateInput = Omit<FormaPago, 'id'>
export type FormaPagoUpdateInput = Omit<FormaPago, 'id' | 'usuarioId'>

/** Tipos de entidad del contrato (`DatosFacturacion.TipoEntidad`). */
export type TipoEntidad =
  | 'PARTICULAR'
  | 'AUTONOMO'
  | 'SOCIEDAD_LIMITADA'
  | 'SOCIEDAD_ANONIMA'
  | 'COOPERATIVA'
  | 'ONG'
  | 'OTRO'

/** Datos de facturación del usuario autenticado (H11). No existe borrado. */
export interface DatosFacturacion {
  id: number
  usuarioId: number
  nombreComercial: string | null
  nif: string | null
  domicilio: string | null
  localidad: string | null
  codigoPostal: string | null
  provincia: string | null
  telefono: string | null
  emailContacto: string | null
  cuentaBancaria: string | null
  tipo: TipoEntidad | null
  tipoIVADefectoId: number | null
  formaPagoDefectoId: number | null
}

/**
 * Cuerpo del `PUT` de datos de facturación: el servidor sustituye el registro completo y resuelve
 * el propietario desde el token, así que no se envían identificadores (FR-018, FR-020).
 */
export type DatosFacturacionInput = Omit<DatosFacturacion, 'id' | 'usuarioId'>

/** Comprueba que el rol recibido del backend es uno de los que la aplicación sabe usar. */
export function esRolValido(valor: unknown): valor is Rol {
  return valor === 'ADMINISTRADOR' || valor === 'USUARIO'
}
