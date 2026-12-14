import { esRolValido, type Sesion, type Usuario } from '../api/types'

/** Clave única de la sesión en `sessionStorage`. La sesión vive lo que dura la pestaña (R2). */
export const CLAVE_SESION = 'facturaaas.sesion'

function esUsuario(valor: unknown): valor is Usuario {
  if (typeof valor !== 'object' || valor === null) {
    return false
  }
  const usuario = valor as Partial<Usuario>
  return (
    typeof usuario.id === 'number' &&
    typeof usuario.login === 'string' &&
    typeof usuario.nombre === 'string' &&
    typeof usuario.email === 'string' &&
    esRolValido(usuario.rol) &&
    typeof usuario.activo === 'boolean' &&
    typeof usuario.fechaCreacion === 'string'
  )
}

function esSesion(valor: unknown): valor is Sesion {
  if (typeof valor !== 'object' || valor === null) {
    return false
  }
  const sesion = valor as Partial<Sesion>
  return typeof sesion.accessToken === 'string' && esUsuario(sesion.usuario)
}

/** Devuelve la sesión guardada o `null`; si el contenido no es válido, limpia la clave. */
export function leerSesion(): Sesion | null {
  try {
    const crudo = window.sessionStorage.getItem(CLAVE_SESION)
    if (!crudo) {
      return null
    }
    const datos: unknown = JSON.parse(crudo)
    if (!esSesion(datos)) {
      borrarSesion()
      return null
    }
    return datos
  } catch {
    borrarSesion()
    return null
  }
}

export function guardarSesion(sesion: Sesion): void {
  try {
    window.sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
  } catch {
    // Almacenamiento no disponible (modo privado): la sesión sigue solo en memoria.
  }
}

export function borrarSesion(): void {
  try {
    window.sessionStorage.removeItem(CLAVE_SESION)
  } catch {
    // Nada que borrar si el almacenamiento no está disponible.
  }
}
