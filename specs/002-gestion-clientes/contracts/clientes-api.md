# Contrato: servicio de clientes

**Feature**: `002-gestion-clientes` | **Fase**: 1 | **Tipo**: contrato de la capa `api/` frente al
backend externo.

Todo lo que sigue procede de `doc/backend-context.md` §5.4, §6 y §12, y se comprobó de nuevo
contra el backend en ejecución el 14-12-2026. No se documenta ninguna operación que el backend no
ofrezca.

---

## Interfaz del servicio

```ts
// src/api/clienteService.ts
export async function listarClientes(usuarioId: number, patron?: string): Promise<Cliente[]>
export async function obtenerCliente(id: number): Promise<Cliente>
export async function crearCliente(usuarioId: number, datos: ClienteInput): Promise<Cliente>
export async function actualizarCliente(id: number, datos: ClienteInput): Promise<Cliente>
```

- Devuelven `response.data`; nunca `AxiosResponse`.
- No capturan errores: los propagan como `AxiosError`; el hook los traduce con `toApiError`.
- No deciden permisos ni propietarios: los aplica el servidor.

---

## Operaciones

### Listar clientes propios

`GET /api/clientes?usuarioId={id}` con `patron` opcional.

| Aspecto | Valor | Evidencia |
| --- | --- | --- |
| Params | `usuarioId` **obligatorio**; `patron` opcional | `ClienteController`, §5.4 |
| Búsqueda | `LIKE %patron%`, sin distinguir mayúsculas, sobre **nombre o localidad** | `ClienteRepository` |
| Respuesta | `200` `Cliente[]` (puede ser `[]`) | §12 |
| Sin `usuarioId` (USUARIO) | `403` con cuerpo «Acceso denegado» | §12.5 V21 |
| Paginación | **No existe**; devuelve todos | repositorio |

`patron` se omite cuando está vacío. Se pasa como `params` de Axios, que codifica el texto; no se
usa `encodeURIComponent` manual para no codificar dos veces.

### Obtener un cliente

`GET /api/clientes/{id}`.

| Situación | Resultado |
| --- | --- |
| Propio | `200` `Cliente` |
| Ajeno o inexistente (USUARIO) | `403` «Acceso denegado», sin distinguir cuál |
| Inexistente (ADMINISTRADOR) | `400` «Cliente no encontrado» |

### Crear un cliente

`POST /api/clientes` con `ClienteDTO`.

```json
{
  "usuarioId": 2,
  "nombre": "ACME Corporation",
  "nif": "B12345678",
  "domicilio": "Calle 1",
  "localidad": "Vigo",
  "codigoPostal": "36201",
  "provincia": "Pontevedra",
  "email": "acme@example.com",
  "telefono": "986000000",
  "cuentaBancaria": "ES123"
}
```

- `201` con el cliente creado (incluye `id` y `usuarioId`).
- `usuarioId` es obligatorio **por seguridad**: sin él, un `USUARIO` recibe `403`; un
  `ADMINISTRADOR` recibe `400` «The given id must not be null».
- `400` con mapa `{campo: mensaje}` si falta `nombre`/`nif`, si se supera una longitud o si el email
  no es válido.
- **El NIF no es único**: dos altas con el mismo NIF devuelven `201`.

### Actualizar un cliente

`PUT /api/clientes/{id}` con `ClienteDTO`.

- `200` con el cliente actualizado.
- **Sustituye el registro completo**: los campos opcionales omitidos pasan a `null`. La interfaz
  envía siempre el objeto completo.
- `usuarioId` se ignora: el propietario no se transfiere.
- `403` «Acceso denegado» si el cliente no es propio.
- `400` con mapa si los datos no son válidos.

### Sin borrado

`DELETE /api/clientes/{id}` no existe: devuelve `403` vacío (método no soportado). La interfaz no
ofrece la acción (FR-006).

---

## Errores y traducción

| Señal | Significado | Traducción |
| --- | --- | --- |
| `400` con mapa | Validación del DTO | `ApiError` `validation` con `campos` |
| `400` con `message` | Regla de negocio | `ApiError` `business` con el mensaje |
| `403` con cuerpo | Sin permisos | `ApiError` `permissions` |
| `403` vacío | Sesión no válida o ruta/método inexistente | Lo consume el interceptor: cierre de sesión |
| `5xx` | Error del servidor | `server` |
| Sin respuesta | Red | `network` |

`404` no aparece en clientes.

---

## Trazabilidad

| Requisito | Punto del contrato |
| --- | --- |
| FR-001, FR-003, FR-004, FR-021, FR-022 | Listado y filtro |
| FR-002, FR-012 | Obtener por id |
| FR-007, FR-008, FR-009, FR-010, FR-011 | Alta y validaciones |
| FR-013, FR-017 | Edición sustitutiva y errores por campo |
| FR-016 | Rechazo de permisos |
| FR-006 | Ausencia de borrado |
