# Data Model: Autenticación y navegación por rol

**Feature**: `001-auth-role-navigation` | **Fecha**: 2026-12-14 | **Fase**: 1

Modelo de datos **del cliente**. Todas las formas proceden de la respuesta verificada del login
(`doc/backend-context.md` §3.1 y §12.3); no se añaden campos que el backend no devuelva.

---

## Entidades

### `Rol`

Unión de literales, no enumerado numérico: el backend envía cadenas.

```ts
export type Rol = 'ADMINISTRADOR' | 'USUARIO';
```

| Valor | Autoridad en el backend | Home |
| --- | --- | --- |
| `ADMINISTRADOR` | `ROLE_ADMINISTRADOR` | `/admin` |
| `USUARIO` | `ROLE_USUARIO` | `/usuario` |

Evidencia: `BE/model/Usuario.java`, `BE/security/CustomUserDetailsService.java`. Cualquier otro
valor se trata como acceso fallido (FR-022).

---

### `Usuario`

```ts
export interface Usuario {
  id: number;
  login: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  fechaCreacion: string;          // ISO local: 2026-12-14T00:46:11.301497
  fechaUltimoAcceso: string | null;
}
```

| Campo | Tipo | Nulo | Origen |
| --- | --- | --- | --- |
| `id` | número | No | `UsuarioDTO.id` |
| `login` | cadena | No | `UsuarioDTO.login` |
| `nombre` | cadena | No | `UsuarioDTO.nombre` |
| `email` | cadena | No | `UsuarioDTO.email` |
| `rol` | `Rol` | No | `UsuarioDTO.rol` |
| `activo` | booleano | No | `UsuarioDTO.activo` |
| `fechaCreacion` | cadena ISO | No | `fechaCreacion` (`LocalDateTime`) |
| `fechaUltimoAcceso` | cadena ISO | **Sí** | `fechaUltimoAcceso`; el primer login devuelve el valor anterior |

No se modela `password`: el backend nunca la devuelve y el cliente no la conserva
(`BE/service/UsuarioService.java#convertirADTO`).

---

### `LoginRequest` y `AuthResponse`

```ts
export interface LoginRequest {
  login: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  tipo: 'Bearer';
  usuario: Usuario;
}
```

`tipo` se modela como literal porque `AuthResponseDTO` lo inicializa siempre a `"Bearer"`; el
cliente no lo usa, pero tiparlo evita suponer que es un campo libre.

---

### `Sesion` (estado en memoria)

```ts
export interface Sesion {
  accessToken: string;
  usuario: Usuario;
}
```

Invariantes:

1. `isAuthenticated === (accessToken !== '' && usuario !== null)`.
2. `usuario.rol` pertenece a `Rol`; si no, no se crea la sesión (FR-022).
3. `accessToken` no se inspecciona ni se decodifica (FR-021).
4. La sesión nunca contiene `password` ni el objeto `AuthResponse` completo.

---

### `SesionAlmacenada` (persistencia)

```ts
// sessionStorage['facturaaas.sesion']
interface SesionAlmacenada {
  accessToken: string;
  usuario: Usuario;
}
```

- Clave única: `facturaaas.sesion`.
- Se escribe al iniciar sesión y se elimina al desconectar y cuando el backend rechaza la sesión.
- Si el JSON está corrupto o falta un campo obligatorio, se trata como ausente y se limpia.
- Detalle y justificación: `contracts/session.md`.

---

### `ApiError`

```ts
export type ApiErrorKind =
  | 'credentials'   // 401 del login (mensaje único, no revela la causa)
  | 'validation'    // 400 con mapa de campos
  | 'permissions'   // 400/403 con mensaje de permisos (no cierra sesión)
  | 'business'      // 400 con message que no es denegación de permisos
  | 'network'       // sin respuesta HTTP
  | 'server'        // 5xx
  | 'unknown';

export class ApiError extends Error {
  kind: ApiErrorKind;
  message: string;                    // texto propio, en español, apto para mostrar
  campos: Record<string, string>;     // mensajes por campo del 400 de validación
}
```

`403` vacío no aparece aquí: lo consume el interceptor y se convierte en cierre de sesión. El
`403` con cuerpo sí llega como `permissions`.

**Quién lo produce**: `AuthProvider.login()` traduce el fallo con `toApiError` y relanza el
`ApiError` (R12). Las páginas solo leen `kind`, `message` y, si existen, `campos`; nunca interpretan
la respuesta HTTP.

> Renombrado el 14-12-2026 desde los antiguos `AuthError`/`toAuthError` al añadir la gestión de
> clientes, que necesita el mismo mapa de errores y los mensajes por campo (ver
> `specs/002-gestion-clientes/research.md` R1).

---

### `SeccionNavegacion`

```ts
export interface SeccionNavegacion {
  id: string;
  etiqueta: string;   // texto exacto de H2/H9
  ruta: string;
  roles: Rol[];       // a qué roles pertenece
}
```

Fuente única para menú y rutas (R10). Valores: los de H2 (`Usuarios`, `Tipos de IVA`,
`Formas de Pago`) y H9 (`Perfil`, `Datos de Facturación`, `Clientes`, `Facturas`, `Pagos`).

---

## Transiciones de la sesión

| Estado actual | Evento | Estado siguiente | Efecto observable |
| --- | --- | --- | --- |
| Ausente | Acceso correcto con rol válido | Activa | Persiste en `sessionStorage`, navega al destino |
| Ausente | Acceso rechazado (`401`) | Ausente | Mensaje único, formulario disponible |
| Ausente | Respuesta válida con rol desconocido | Ausente | Mensaje genérico (FR-022) |
| Ausente | Error de red | Ausente | Mensaje técnico y reintento |
| Activa | Recarga de la página | Activa | Se restaura desde `sessionStorage` |
| Activa | «Desconectar» | Ausente | Se limpia el almacenamiento y se vuelve a `/login` |
| Activa | Rechazo del backend (`403`) | Ausente | Logout automático y aviso |
| Activa | Cierre de pestaña o navegador | — | El almacenamiento desaparece con la pestaña |
| Ausente | Acceso a pantalla protegida | Ausente | Redirección a `/login` recordando el destino |

No hay transición a «renovada»: el backend no emite refresh (FR-019, FR-021).

---

## Reglas de validación

| Regla | Ámbito | Evidencia |
| --- | --- | --- |
| `login` y `password` obligatorios, sin recortar la contraseña | Formulario | FR-002; `LoginDTO` usa `@NotBlank` |
| Recortar espacios del login antes de validar | Formulario | Caso límite del spec |
| El login no se normaliza (mayúsculas significativas) | Formulario | Caso límite del spec |
| No validar formato de contraseña en el cliente | Formulario | El backend no impone reglas en el login |
| El rol recibido debe ser `ADMINISTRADOR` o `USUARIO` | Sesión | FR-022 |
| La pantalla solicitada debe pertenecer al rol para abrirse tras el acceso | Sesión | FR-013 |

---

## Trazabilidad

| Entidad | Requisitos | Historias |
| --- | --- | --- |
| `Sesion` / `SesionAlmacenada` | FR-014, FR-015, FR-016, FR-021 | H1, H2, H9 |
| `Usuario` / `Rol` | FR-004, FR-009, FR-010, FR-011, FR-022 | H1, H2, H9 |
| `ApiError` | FR-005, FR-006, FR-007, FR-022 | H1 |
| `SeccionNavegacion` | FR-009, FR-010, FR-011, FR-018 | H2, H9 |
