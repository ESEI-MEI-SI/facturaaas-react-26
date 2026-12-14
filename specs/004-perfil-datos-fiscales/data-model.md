# Data Model: Perfil y datos de facturación

**Feature**: `004-perfil-datos-fiscales` | **Fecha**: 2026-12-14 | **Fase**: 1

Modelo del cliente para las dos historias. Tipos, obligatoriedad y límites proceden de
`doc/backend-context.md` §5.8, §5.9 y §12.5, y de las aclaraciones del 2026-12-14.

---

## Tipos

### `Usuario` (ya existe en `src/api/types.ts`)

`id`, `login`, `nombre`, `email`, `rol`, `activo`, `fechaCreacion`, `fechaUltimoAcceso`. El `GET` y
el `PUT` de perfil devuelven este tipo **sin contraseña**.

### `PerfilUpdateInput`

```ts
export interface PerfilUpdateInput {
  nombre: string
  email: string
  /** Solo se envía si la persona escribe una contraseña; entonces también `repetirPassword`. */
  password?: string
  repetirPassword?: string
}
```

`login`, `rol`, `activo` y las fechas **no forman parte** del DTO de entrada: el backend los ignora.

### `TipoEntidad`

```ts
export type TipoEntidad =
  | 'PARTICULAR'
  | 'AUTONOMO'
  | 'SOCIEDAD_LIMITADA'
  | 'SOCIEDAD_ANONIMA'
  | 'COOPERATIVA'
  | 'ONG'
  | 'OTRO'
```

Etiquetas de interfaz: Particular, Autónomo, Sociedad limitada, Sociedad anónima, Cooperativa, ONG,
Otro.

### `DatosFacturacion` y su entrada

```ts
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

/** Cuerpo del `PUT`: todos los campos, sin identificadores (FR-018, R3, R4). */
export type DatosFacturacionInput = Omit<DatosFacturacion, 'id' | 'usuarioId'>
```

---

## Reglas de validación visibles

Copiadas del contrato; no se añade ninguna que el servidor no imponga.

### Perfil (H10)

| Campo | Editable | Regla | Mensaje local |
| --- | --- | --- | --- |
| `login` | No | Solo lectura | — |
| `rol`, `activo` | No | Solo lectura | — |
| `fechaCreacion`, `fechaUltimoAcceso` | No | Solo lectura | — |
| `nombre` | Sí | Obligatorio, máx. 100 | «El nombre es obligatorio.» |
| `email` | Sí | Obligatorio, formato email, máx. 100, único | «El email no tiene un formato válido.» |
| `password` | Sí | Opcional; si se escribe, mínimo 6 | «La contraseña debe tener al menos 6 caracteres.» |
| `repetirPassword` | Sí | Obligatoria si hay contraseña; debe coincidir | «Las contraseñas no coinciden.» |

- La contraseña actual **no se muestra ni se pide** (FR-012): el contrato no la exige.
- Si los dos campos de contraseña están vacíos, no se envían y la actual se conserva (FR-010).
- La unicidad del email la decide el servidor (`400` «El email ya existe»), que se muestra como
  aviso general.

### Datos de facturación (H11)

Todos los campos son **opcionales** (aclaración 1).

| Campo | Tipo | Máximo | Regla extra |
| --- | --- | --- | --- |
| `nombreComercial` | texto | 200 | — |
| `nif` | texto | 20 | Sin validación de formato |
| `domicilio` | texto | 200 | — |
| `localidad` | texto | 100 | — |
| `codigoPostal` | texto | 10 | Sin validación de formato |
| `provincia` | texto | 100 | — |
| `telefono` | texto | 20 | Sin validación de formato |
| `emailContacto` | texto | 100 | Formato email si no está vacío |
| `cuentaBancaria` | texto | 50 | Sin validación de formato |
| `tipo` | `TipoEntidad` | — | Uno de los siete valores |
| `tipoIVADefectoId` | número | — | Debe existir; la interfaz ofrece los activos |
| `formaPagoDefectoId` | número | — | Debe existir y ser del usuario; la interfaz ofrece las activas propias |

**Prohibido inventar**: NIF válido, código postal de cinco dígitos, teléfono con prefijo, IBAN,
obligatoriedad de campos o unicidad del nombre comercial.

---

## Conversión formulario → petición

| Formulario | Petición |
| --- | --- |
| Texto con espacios | `valor.trim()` |
| Texto vacío o solo espacios | `null` |
| Desplegable sin valor | `null` |
| Desplegable con valor | El `id` o el valor del enum |
| Contraseña vacía | Las dos claves se omiten |

No se trunca ningún valor: si supera el máximo, se avisa y no se envía.

---

## Estados

### Perfil (H10)

```
cargando ──200──► editable ──guardar válido──► guardando ──200──► editable (aviso, datos del PUT)
   │                 │                              └──400──► editable (error por campo o aviso)
   └──error──► aviso + reintentar
```

### Datos de facturación (H11)

```
cargando ──200──► registro existente ──┐
   │                                  ├──► editable ──guardar──► guardando ──200──► aviso + datos del PUT
   └──404 vacío──► formulario vacío ──┘                                   └──400──► aviso o campos
```

- Crear y actualizar usan el mismo `PUT`; no hay `POST` ni `DELETE` (FR-017, supuestos del spec).
- Un registro guardado puede quedar con todos los campos a `null`; es válido.

### Pantallas

| Estado | Perfil | Datos de facturación |
| --- | --- | --- |
| Carga | Progreso | Progreso |
| Error de carga | Aviso + reintentar + volver | Aviso + reintentar + volver |
| Vacío | — | Formulario vacío + aviso informativo |
| Guardando | Botón en progreso | Botón en progreso |
| Error de validación | Mensajes por campo y foco | Mensajes por campo y foco |
| Error de negocio | Aviso general | Aviso general |
| Éxito | Aviso; se permanece | Aviso; se permanece |
| Error de catálogos | — | Aviso + reintentar; desplegables deshabilitados |

---

## Trazabilidad

| Elemento | Requisitos | Historias |
| --- | --- | --- |
| `PerfilUpdateInput` y reglas del perfil | FR-007 a FR-013 | H10 |
| `DatosFacturacion`, `DatosFacturacionInput`, `TipoEntidad` | FR-014 a FR-019 | H11 |
| Conversión y sustitución completa | FR-018 | H11 |
| Propiedad sin identificadores | FR-001, FR-020 | H10, H11 |
| Estados de pantalla | FR-002 a FR-005 | H10, H11 |
| Validación del email compartida | FR-008, FR-019 | H10, H11 |
