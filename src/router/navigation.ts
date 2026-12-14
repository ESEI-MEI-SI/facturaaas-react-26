import type { Rol, SeccionNavegacion } from '../api/types'

/** Secciones del home de administración (H2). */
export const SECCIONES_ADMINISTRADOR: SeccionNavegacion[] = [
  { id: 'usuarios', etiqueta: 'Usuarios', ruta: '/admin/usuarios', roles: ['ADMINISTRADOR'] },
  {
    id: 'tipos-iva',
    etiqueta: 'Tipos de IVA',
    ruta: '/admin/tipos-iva',
    roles: ['ADMINISTRADOR'],
  },
  {
    id: 'formas-pago',
    etiqueta: 'Formas de Pago',
    ruta: '/admin/formas-pago',
    roles: ['ADMINISTRADOR'],
  },
]

/** Secciones del home de usuario (H9). */
export const SECCIONES_USUARIO: SeccionNavegacion[] = [
  { id: 'perfil', etiqueta: 'Perfil', ruta: '/usuario/perfil', roles: ['USUARIO'] },
  {
    id: 'datos-facturacion',
    etiqueta: 'Datos de Facturación',
    ruta: '/usuario/datos-facturacion',
    roles: ['USUARIO'],
  },
  { id: 'clientes', etiqueta: 'Clientes', ruta: '/usuario/clientes', roles: ['USUARIO'] },
  { id: 'facturas', etiqueta: 'Facturas', ruta: '/usuario/facturas', roles: ['USUARIO'] },
  { id: 'pagos', etiqueta: 'Pagos', ruta: '/usuario/pagos', roles: ['USUARIO'] },
]

const HOME_POR_ROL: Record<Rol, string> = {
  ADMINISTRADOR: '/admin',
  USUARIO: '/usuario',
}

export function homePorRol(rol: Rol): string {
  return HOME_POR_ROL[rol]
}

export function seccionesDe(rol: Rol): SeccionNavegacion[] {
  return rol === 'ADMINISTRADOR' ? SECCIONES_ADMINISTRADOR : SECCIONES_USUARIO
}

/** Indica si una ruta pertenece al rol, para decidir el destino tras el acceso. */
export function esRutaDelRol(ruta: string, rol: Rol): boolean {
  return ruta === homePorRol(rol) || seccionesDe(rol).some((seccion) => seccion.ruta === ruta)
}
