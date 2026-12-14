# Data Model: Gestión de clientes

**Feature**: `002-gestion-clientes` | **Fecha**: 2026-12-14 | **Fase**: 1

Modelo del cliente. Todas las formas proceden del contrato verificado
(`doc/backend-context.md` §5.4 y §12); no se añaden campos que el backend no devuelva ni se
eliminan los que sí devuelve.

---

## Entidades

### `Cliente` (respuesta del backend)

```ts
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
```

| Campo | Tipo | Nulo | Restricción del contrato |
| --- | --- | --- | --- |
| `id` | número | No | Solo respuesta |
| `usuarioId` | número | No | Propietario; lo fija el servidor |
| `nombre` | cadena | No | Obligatorio, máx. 200 |
| `nif` | cadena | No | Obligatorio, máx. 20; **sin validación de formato** |
| `domicilio` | cadena | Sí | máx. 200 |
| `localidad` | cadena | Sí | máx. 100 |
| `codigoPostal` | cadena | Sí | máx. 10 |
| `provincia` | cadena | Sí | máx. 100 |
| `email` | cadena | Sí | formato email, máx. 100 |
| `telefono` | cadena | Sí | máx. 20; **sin validación de formato** |
| `cuentaBancaria` | cadena | Sí | máx. 50; **sin validación de formato** |

### `ClienteInput` (datos del formulario)

```ts
export type ClienteInput = Omit<Cliente, 'id' | 'usuarioId'>
```

Los campos opcionales se manejan en el formulario como cadena vacía y se convierten a `null` al
enviar: guardar `""` dejaría cadenas vacías en la base de datos en lugar de campos ausentes.
La conversión es `valor.trim() === '' ? null : valor`.

### `ApiError`

```ts
export type ApiErrorKind =
  | 'credentials' | 'validation' | 'permissions' | 'business'
  | 'network' | 'server' | 'unknown'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly campos: Record<string, string>   // mensajes por campo del 400 de validación
}
```

`campos` está vacío salvo en los errores de validación del servidor.

### Estados de los hooks

```ts
interface EstadoLista {
  clientes: Cliente[]          // ordenados por nombre
  filtro: string               // texto aplicado (no el que se escribe)
  cargando: boolean
  error: string | null
}

interface EstadoFicha {
  cliente: Cliente | null
  cargando: boolean
  guardando: boolean
  errorCarga: string | null    // permiso o fallo al cargar
  errorGuardado: ApiError | null
}
```

---

## Reglas de validación visibles

Se copian del contrato; **no se añaden** reglas que el servidor no tenga.

| Campo | Regla | Mensaje |
| --- | --- | --- |
| `nombre` | Obligatorio, máx. 200 | «El nombre es obligatorio» / «El nombre no puede superar 200 caracteres» |
| `nif` | Obligatorio, máx. 20 | «El NIF es obligatorio» / «El NIF no puede superar 20 caracteres» |
| `domicilio` | máx. 200 | «Máximo 200 caracteres» |
| `localidad` | máx. 100 | «Máximo 100 caracteres» |
| `codigoPostal` | máx. 10 | «Máximo 10 caracteres» |
| `provincia` | máx. 100 | «Máximo 100 caracteres» |
| `email` | formato de email, máx. 100 | «El email no tiene un formato válido» |
| `telefono` | máx. 20 | «Máximo 20 caracteres» |
| `cuentaBancaria` | máx. 50 | «Máximo 50 caracteres» |

**Prohibido inventar**: formato de NIF, formato de teléfono, formato de cuenta bancaria y unicidad
de NIF. El contrato no los impone y el backend acepta duplicados y formatos libres.

---

## Reglas de negocio que el frontend **no** duplica

1. El propietario de un cliente: lo fija el servidor a partir de la sesión en el alta y lo ignora
   en la edición. La interfaz solo envía `usuarioId` en el alta, tomado de la sesión.
2. La sustitución del registro en la edición: es del servidor. La interfaz responde enviando el
   objeto completo (FR-013), no calculando diferencias.
3. La búsqueda por nombre o localidad: la hace el servidor. La interfaz envía el texto y muestra lo
   que recibe; no filtra en memoria.
4. Los permisos: los decide el servidor. La interfaz interpreta el rechazo y vuelve al listado.

---

## Máquina de estados del listado

| Estado | Se muestra |
| --- | --- |
| Inicial / cargando | Indicador de progreso |
| Error | Aviso con acción de reintentar |
| Vacío sin filtro | «Todavía no tienes clientes» + acción de crear |
| Vacío con filtro | «Ningún cliente coincide con la búsqueda» + acción de limpiar |
| Éxito | Tabla ordenada por nombre |
| Éxito con aviso | Tabla + mensaje de confirmación de la operación anterior |

## Máquina de estados del formulario

| Estado | Se muestra |
| --- | --- |
| Cargando (edición) | Indicador de progreso |
| Error de carga (permiso) | Aviso y vuelta al listado |
| Edición | Formulario con los datos actuales |
| Alta | Formulario vacío |
| Guardando | Botón en progreso y formulario bloqueado |
| Error de validación | Mensajes por campo, sin perder lo escrito |
| Error del servidor | Aviso general o por campo |
| Éxito | Vuelta al listado sin filtro con mensaje |

---

## Trazabilidad

| Elemento | Requisitos | Historias |
| --- | --- | --- |
| `Cliente` / `ClienteInput` | FR-002, FR-007, FR-012, FR-013 | H12, H13 |
| Reglas de validación | FR-008, FR-009, FR-010 | H13 |
| `ApiError` | FR-016, FR-017 | H12, H13 |
| Estado del listado | FR-005, FR-021, FR-022 | H12 |
| Estado del formulario | FR-012, FR-014, FR-015, FR-019 | H13 |
