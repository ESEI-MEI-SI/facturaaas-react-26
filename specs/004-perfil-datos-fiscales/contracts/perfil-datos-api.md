# Contrato: servicios de perfil y datos de facturación

**Feature**: `004-perfil-datos-fiscales` | **Fase**: 1 | **Tipo**: contrato de la capa `api/`
frente al backend externo.

Procede de `doc/backend-context.md` §5.8, §5.9, §5.5, §6 y §12.5, verificado contra el backend en
ejecución el 14-12-2026. No se documenta ninguna operación que el backend no ofrezca.

---

## `perfilService`

| Función | Petición | Respuesta |
| --- | --- | --- |
| `obtenerPerfil()` | `GET /api/perfil` | `200` `Usuario` |
| `actualizarPerfil(datos)` | `PUT /api/perfil` | `200` `Usuario` · `400` mapa · `400` mensaje |

Reglas verificadas:

- Solo `USUARIO`. Un `ADMINISTRADOR` recibe `403` `{"message":"Acceso denegado"}` (§12.5 V2); sin
  token, `403` vacío (§12.5 V3).
- La identidad sale del token: **no** se envían `id` ni `usuarioId` (§5.8).
- `nombre` y `email` son obligatorios; el email es único y válido (`@NotBlank`, `@Email`, máx. 100).
- `password` y `repetirPassword` son opcionales, pero **las dos o ninguna**; si llegan, mínimo 6 y
  deben coincidir (§12.5 V5, V6, V8). El servicio no los modifica ni los rellena.
- `login`, `rol`, `activo` y las fechas se ignoran aunque se envíen (§12.5 V4).
- La respuesta nunca incluye contraseña y conserva `fechaUltimoAcceso` (§5.8 reglas 6 y 7).
- No existen `POST` ni `DELETE`; `DELETE` devuelve `403` vacío por método no soportado.

---

## `datosFacturacionService`

| Función | Petición | Respuesta |
| --- | --- | --- |
| `obtenerDatosFacturacion()` | `GET /api/datos-facturacion` | `200` `DatosFacturacion` · `404` vacío → `null` |
| `guardarDatosFacturacion(datos)` | `PUT /api/datos-facturacion` | `200` `DatosFacturacion` · `400` mapa · `400` mensaje |

Reglas verificadas:

- Solo `USUARIO`; un `ADMINISTRADOR` recibe `403` «Acceso denegado» (§12.5 V24).
- El `404` de «sin datos» es el único `404` del flujo normal y llega **con cuerpo vacío** (§12.5
  V9). El servicio lo traduce a `null`; un `404` con cuerpo se propaga.
- El `PUT` **sustituye** el registro: los campos omitidos se guardan como `null` (§12.5 V12). La
  interfaz envía siempre el objeto completo.
- Crea si no existe y actualiza si existe; la respuesta es `200` en ambos casos (§12.5 V10).
- `usuarioId` o `id` ajenos → `400` «Los datos de facturación no pertenecen al usuario» (§12.5 V13).
  La interfaz no envía ninguno (R4).
- `tipoIVADefectoId` inexistente → `400` «Tipo de IVA no encontrado» (§12.5 V15).
- `formaPagoDefectoId` inexistente o de otro usuario → `400` «Forma de pago no encontrada para el
  usuario» (§12.5 V14).
- `emailContacto` inválido → `400` con mapa de campos; `tipo` fuera del enum → `400` de
  deserialización (§12.5 V16).
- No existen `POST` ni `DELETE`: `403` vacío por método no soportado (§12.5 V17).

---

## Dependencias de catálogo

| Función | Petición | Uso |
| --- | --- | --- |
| `listarTiposIVAActivos()` | `GET /api/tipos-iva/activos` | Opciones de tipo de IVA por defecto |
| `listarFormasPago(usuarioId, true)` | `GET /api/formas-pago?usuarioId={id}&soloActivas=true` | Opciones de forma de pago propia |

- `USUARIO` puede consultar los tipos activos; el listado completo es de `ADMINISTRADOR` (§5.5).
- El listado de formas exige `usuarioId`; sin él responde `400` vacío.
- Si el valor guardado deja de estar activo, no aparece en las opciones (FR-016).

---

## Errores

| Señal | Significado | Traducción |
| --- | --- | --- |
| `400` con mapa | Validación del DTO (`nombre`, `email`, `emailContacto`) | `ApiError` `validation` con `campos` |
| `400` con `message` | Regla de negocio (duplicado, contraseñas, referencias) | `ApiError` `business` |
| `403` con cuerpo | Sin permisos | `ApiError` `permissions` (no cierra sesión) |
| `403` vacío | Sesión no válida o ruta/método inexistente | Lo consume el interceptor |
| `404` vacío | Sin datos de facturación (solo `GET`) | `null`, no es error |
| `5xx` / sin respuesta | Servidor o red | `server` / `network` con reintento |

---

## Trazabilidad

| Requisito | Punto del contrato |
| --- | --- |
| FR-001, FR-007 a FR-013 | `perfilService` |
| FR-001, FR-014 a FR-020 | `datosFacturacionService` |
| FR-015, FR-016 | Catálogos de tipo de entidad, IVA y forma de pago |
| FR-002 a FR-005 | Tabla de errores y estados |
