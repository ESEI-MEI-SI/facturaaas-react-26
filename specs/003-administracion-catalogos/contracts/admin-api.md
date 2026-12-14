# Contrato: servicios de administración

**Feature**: `003-administracion-catalogos` | **Fase**: 1 | **Tipo**: contrato de la capa `api/`
frente al backend externo.

Procede de `doc/backend-context.md` §5.2, §5.3, §5.5, §6 y §12, y se comprobó de nuevo contra el
backend en ejecución el 14-12-2026. No se documenta ninguna operación que el backend no ofrezca.

---

## `usuarioService`

| Función | Petición | Respuesta |
| --- | --- | --- |
| `listarUsuarios()` | `GET /api/usuarios` | `200` `Usuario[]` |
| `obtenerUsuario(id)` | `GET /api/usuarios/{id}` | `200` `Usuario` · `400` «Usuario no encontrado» |
| `crearUsuario(datos)` | `POST /api/usuarios` | `201` `Usuario` · `400` mapa · `400` «El login ya existe» / «El email ya existe» |
| `actualizarUsuario(id, datos)` | `PUT /api/usuarios/{id}` | `200` `Usuario` |
| `desactivarUsuario(id)` | `DELETE /api/usuarios/{id}` | `204` |

Reglas verificadas:

- Solo `ADMINISTRADOR`; cualquier otro rol recibe `403` con cuerpo.
- El alta fuerza `rol = USUARIO` y `activo = true`; el `rol` enviado se ignora.
- La edición **solo aplica `rol` y `activo`**; `login`, `nombre` y `email` se ignoran pero **son
  obligatorios en el DTO**: el formulario los envía sin cambios.
- `password` mínimo 6; `login` único y `email` único (comprobados en el servidor).
- `DELETE` es lógico: `204` y el usuario queda con `activo: false`, visible en la lista.
- No existe cambio de contraseña de un usuario existente.

---

## `tipoIVAService`

| Función | Petición | Respuesta |
| --- | --- | --- |
| `listarTiposIVA()` | `GET /api/tipos-iva` | `200` `TipoIVA[]` |
| `obtenerTipoIVA(id)` | `GET /api/tipos-iva/{id}` | `200` `TipoIVA` · `400` «Tipo de IVA no encontrado» |
| `crearTipoIVA(datos)` | `POST /api/tipos-iva` | `201` `TipoIVA` · `400` mapa |
| `actualizarTipoIVA(id, datos)` | `PUT /api/tipos-iva/{id}` | `200` `TipoIVA` |
| `desactivarTipoIVA(id)` | `DELETE /api/tipos-iva/{id}` | `204` |

Reglas verificadas:

- Solo `ADMINISTRADOR`; un `USUARIO` solo puede consultar `/api/tipos-iva/activos`.
- `descripcion` obligatoria (máx. 100) y `porcentaje` entre 0 y 100; el `PUT` también los valida.
- El alta **fuerza `activo = true`**; el estado se cambia editando.
- Sin unicidad de descripción: dos tipos con el mismo texto se aceptan.
- `DELETE` lógico: el tipo sigue en la lista completa con `activo: false` y desaparece de
  `/api/tipos-iva/activos`.

---

## `formaPagoService`

| Función | Petición | Respuesta |
| --- | --- | --- |
| `listarFormasPago(usuarioId, soloActivas?)` | `GET /api/formas-pago?usuarioId={id}[&soloActivas=true]` | `200` `FormaPago[]` · `400` vacío si falta `usuarioId` |
| `obtenerFormaPago(id)` | `GET /api/formas-pago/{id}` | `200` `FormaPago` · `400` «Forma de pago no encontrada» |
| `crearFormaPago(datos)` | `POST /api/formas-pago` | `201` `FormaPago` · `400` mapa |
| `actualizarFormaPago(id, datos)` | `PUT /api/formas-pago/{id}` | `200` `FormaPago` |
| `desactivarFormaPago(id)` | `DELETE /api/formas-pago/{id}` | `204` |

Reglas verificadas:

- `usuarioId` es **obligatorio** en el listado y en el alta; un administrador puede consultar y
  crear para cualquier usuario.
- El alta **fuerza `activa = true`**.
- `descripcion` obligatoria (máx. 100), `numeroPagos` entero ≥ 1 y `periodicidadDias` entero ≥ 0.
- El `PUT` **ignora `usuarioId`**: el propietario no se transfiere.
- Sin unicidad de descripción.
- `DELETE` lógico: la forma sigue en la lista con `activa: false`.

---

## Errores

| Señal | Significado | Traducción |
| --- | --- | --- |
| `400` con mapa | Validación del DTO | `ApiError` `validation` con `campos` |
| `400` con `message` | Regla de negocio (duplicados, no encontrado) | `ApiError` `business` |
| `403` con cuerpo | Sin permisos | `ApiError` `permissions` (no cierra sesión) |
| `403` vacío | Sesión no válida o ruta/método inexistente | Lo consume el interceptor |
| `5xx` / sin respuesta | Servidor o red | `server` / `network` con reintento |

`404` no aparece en estas áreas.

---

## Trazabilidad

| Requisito | Punto del contrato |
| --- | --- |
| FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-026 | `usuarioService` |
| FR-014, FR-015, FR-016, FR-017, FR-018, FR-019 | `tipoIVAService` |
| FR-020, FR-021, FR-022, FR-023, FR-024, FR-025 | `formaPagoService` |
| FR-001, FR-002, FR-003, FR-004, FR-005, FR-027 | Comportamiento común de la capa de datos |
