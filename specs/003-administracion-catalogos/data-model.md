# Data Model: Administración de usuarios y catálogos

**Feature**: `003-administracion-catalogos` | **Fecha**: 2026-12-14 | **Fase**: 1

Modelo del cliente para las tres áreas. Todas las formas proceden del contrato verificado
(`doc/backend-context.md` §5.2, §5.3, §5.5 y §12).

---

## Tipos

### `Usuario` (ya existe en `src/api/types.ts`)

`id`, `login`, `nombre`, `email`, `rol` (`ADMINISTRADOR` | `USUARIO`), `activo`, `fechaCreacion`,
`fechaUltimoAcceso`. Nunca incluye contraseña.

```ts
export interface UsuarioCreateInput {
  login: string
  password: string
  nombre: string
  email: string
}

export interface UsuarioUpdateInput {
  login: string    // solo lectura en la interfaz, se envía sin cambios
  nombre: string   // ídem
  email: string    // ídem
  rol: Rol
  activo: boolean
}
```

### `TipoIVA`

```ts
export interface TipoIVA {
  id: number
  descripcion: string
  porcentaje: number
  activo: boolean
}

export type TipoIVAInput = Omit<TipoIVA, 'id'>
```

### `FormaPago`

```ts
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
```

---

## Reglas de validación visibles

Copiadas del contrato; no se añade ninguna que el servidor no imponga.

### Usuarios

| Campo | Alta | Edición | Regla |
| --- | --- | --- | --- |
| `login` | Obligatorio, máx. 50 | Solo lectura | Único |
| `password` | Obligatorio, mínimo 6 | No se muestra | — |
| `nombre` | Obligatorio, máx. 100 | Solo lectura | — |
| `email` | Obligatorio, formato email, máx. 100 | Solo lectura | Único |
| `rol` | Fijado a `USUARIO` | Editable | `ADMINISTRADOR` o `USUARIO` |
| `activo` | Fijado a `true` | Editable | booleano |

### Tipos de IVA

| Campo | Alta | Edición | Regla |
| --- | --- | --- | --- |
| `descripcion` | Obligatoria, máx. 100 | Editable | Sin unicidad |
| `porcentaje` | Obligatorio, 0–100 | Editable | Cualquier valor del rango |
| `activo` | Fijado a `true` | Editable | booleano |

### Formas de pago

| Campo | Alta | Edición | Regla |
| --- | --- | --- | --- |
| `usuarioId` | Obligatorio (selector) | No editable | Propietario; no se transfiere |
| `descripcion` | Obligatoria, máx. 100 | Editable | Sin unicidad |
| `numeroPagos` | Obligatorio, entero ≥ 1 | Editable | — |
| `periodicidadDias` | Obligatorio, entero ≥ 0 | Editable | — |
| `activa` | Fijada a `true` | Editable | booleano |

**Prohibido inventar**: unicidad de descripción en los catálogos, lista cerrada de porcentajes,
formatos adicionales o borrado físico.

---

## Estados

### Registro (`usuario.activo`, `tipoIVA.activo`, `formaPago.activa`)

```
activo ──Borrar + confirmar──► inactivo
inactivo ──Editar + guardar──► activo
```

Desactivar es lógico: el registro sigue en la lista completa y deja de estar disponible para su
uso (acceso en usuarios, tipos activos en facturas, formas activas en formularios).

### Pantalla de listado

| Estado | Se muestra |
| --- | --- |
| Cargando | Indicador de progreso de la tabla |
| Error | Aviso y acción de reintentar |
| Vacío | Mensaje propio del área y acción de crear |
| Éxito | Tabla ordenada + acciones por fila |
| Confirmación | Diálogo con el nombre del registro |
| Aviso | Mensaje de éxito de la operación anterior |

### Pantalla de formulario

| Estado | Se muestra |
| --- | --- |
| Cargando (edición) | Indicador de progreso |
| Error de carga | Aviso y vuelta al listado |
| Alta | Campos de alta; estado y rol fijados y deshabilitados |
| Edición | Campos editables según el área |
| Guardando | Botón en progreso y formulario bloqueado |
| Error de validación | Mensajes por campo |
| Éxito | Vuelta al listado con mensaje |

---

## Trazabilidad

| Elemento | Requisitos | Historias |
| --- | --- | --- |
| `Usuario`, `UsuarioCreateInput`, `UsuarioUpdateInput` | FR-007 a FR-013, FR-026 | H3, H4 |
| `TipoIVA`, `TipoIVAInput` | FR-014 a FR-019 | H5, H6 |
| `FormaPago` y sus entradas | FR-020 a FR-025 | H7, H8 |
| Estados y diálogo | FR-005, FR-011, FR-017, FR-023 | H3, H5, H7 |
| Orden fijo | FR-027 | H3–H8 |
