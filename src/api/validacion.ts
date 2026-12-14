/**
 * Reglas de formato que el contrato comparte entre formularios. No validan existencia ni
 * unicidad: eso lo decide siempre el servidor.
 */

/** Forma de email que aceptan los formularios; coincide con la validación `@Email` del backend. */
export const PATRON_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Indica si el valor tiene forma de email. */
export function esEmailValido(valor: string): boolean {
  return PATRON_EMAIL.test(valor)
}
