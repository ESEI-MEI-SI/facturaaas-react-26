# Contexto del backend FACTURAaaS (sistema externo)

Documento de referencia para consumir la API REST del backend desde esta SPA.
El backend se trata como **sistema externo e inmutable**: aquí solo se describe su
contrato observable.

- **Repositorio analizado:** `../../facturaaas-final-26` (remoto `ESEI-MEI-SI/facturaaas-final-26`,
  commit `90abeb3` "commit inicial", más la corrección de CORS de §2.2 y los cambios **sin
  commitear** que añaden Perfil (H10) y Datos de facturación (H11): `git status` muestra
  `PerfilController`, `DatosFacturacionController`, `PerfilUpdateDTO`, `DatosFacturacionService`
  y `PerfilYDatosFacturacionTests` como ficheros nuevos, y `UsuarioService`,
  `GlobalExceptionHandler`, `API_REST_SPA.md`, `COMANDOS_CURL.md` y `peticiones_rest.sh` como
  modificados.
- **No se ha modificado ningún archivo del backend.**
- **Sí se ha ejecutado una copia** del backend (puerto `18080`, perfil de desarrollo, H2 en
  memoria) en **dos tandas del 14-12-2026**: la primera sin H10/H11 (`/tmp/opencode/be-verify`,
  §12.1–§12.4) y la segunda con los endpoints nuevos (`/tmp/opencode/be-verify2`, §12.5).
  Los resultados sustituyen a las antiguas conjeturas: lo que sigue marcado como *inferencia*
  es lo que **no** se ha podido comprobar.

Convención de rutas de evidencia en este documento: `BE/` = `../../facturaaas-final-26/`.

## Leyenda

| Marca | Significado |
| --- | --- |
| **Hecho** | Verificable directamente en el código, en la documentación del repositorio o en una petición real (§12). |
| **Inferencia** | Deducción a partir del código o de la documentación de Spring Security. Requiere verificación en ejecución. |
| **Pregunta abierta** | No se puede determinar con las fuentes disponibles. No debe darse por cierto. |

---

## 1. Resumen ejecutivo para el frontend

Hechos que condicionan el diseño de `src/api/`:

1. **Hecho.** Base URL por defecto `http://localhost:8080`, JSON, autenticación `Bearer`.
   `BE/src/main/resources/application.properties` (`server.port=8080`), `BE/doc/API_REST_SPA.md`.
2. **Hecho.** El login devuelve `{ token, tipo, usuario }`. El `id` propio también se puede
   obtener de `GET /api/perfil`, pero **solo para el rol `USUARIO`**: un `ADMINISTRADOR` recibe
   `403` (§5.8). No existe un `/me` común ni un `GET /api/usuarios/{id}` accesible a `USUARIO`.
   `BE/controller/AuthController.java`, `BE/controller/PerfilController.java`.
3. **Hecho.** El backend **no pagina, no ordena y no filtra por estado** en ningún listado:
   todos devuelven un array JSON completo. `BE/controller/*.java`, `BE/repository/*.java`.
4. **Hecho.** Las rutas de recursos exigen el `usuarioId` como *query param* (no lo deduce
   del token): si falta, la respuesta es `400` con cuerpo vacío.
   `BE/controller/ClienteController.java`, `FacturaController.java`, `PagoController.java`,
   `FormaPagoController.java`.
5. **Hecho.** Los errores de negocio (`RuntimeException`) devuelven **`400`**, no `404`:
   «recurso no encontrado» llega como `400` con `{ status, message, timestamp }`.
   `BE/exception/GlobalExceptionHandler.java`, `BE/README.md` §3.
6. **Hecho.** Los errores de validación devuelven `400` con un mapa `{ campo: mensaje }`,
   con una forma **distinta** del `ErrorResponse`. `BE/exception/GlobalExceptionHandler.java`.
7. **Hecho.** No hay *refresh token*, ni *logout* en servidor, ni revocación de tokens.
   `BE/README_security.md` (final), `BE/security/JwtTokenProvider.java`.
8. **Hecho (verificado).** Token ausente, inválido o de un usuario desactivado produce **`403`
   con cuerpo vacío**; `401` solo aparece en el login con credenciales incorrectas. Desde la
   actualización de H10/H11, una **denegación de permisos** también devuelve `403`, pero **con
   cuerpo** `{status,message:"Acceso denegado",timestamp}`. Ver §6.2, §6.3 y §12.5.
9. **Hecho.** El origen CORS `http://localhost:5173` ya está permitido y verificado (§2.2).
   Una ruta inexistente bajo `/api` **no** devuelve `404`: devuelve `403` (§6.5).
10. **Hecho (verificado el 14-12-2026).** Ya existen endpoints de Perfil (H10) y Datos de
    facturación (H11): `GET/PUT /api/perfil` y `GET/PUT /api/datos-facturacion`, **solo para el
    rol `USUARIO`**. Contrato completo en §5.8 y §5.9.
    `BE/controller/PerfilController.java`, `BE/controller/DatosFacturacionController.java`.
11. **Hecho (verificado).** `GET /api/datos-facturacion` devuelve **`404` con cuerpo vacío**
    cuando el usuario todavía no tiene datos: es el único `404` del flujo normal. Las rutas
    inexistentes y los métodos no soportados devuelven `403` vacío (§6.5).

---

## 2. Conexión y CORS

### 2.1 Parámetros de conexión

| Parámetro | Valor | Evidencia |
| --- | --- | --- |
| URL base (desarrollo) | `http://localhost:8080` | `BE/src/main/resources/application.properties` (`server.port=8080`), `BE/doc/API_REST_SPA.md` |
| Content-Type | `application/json` | `BE/doc/API_REST_SPA.md`, `BE/doc/COMANDOS_CURL.md` |
| Autenticación | `Authorization: Bearer <token>` | `BE/security/JwtAuthenticationFilter.java` (`bearerToken.startsWith("Bearer ")`, `substring(7)`) |
| Política de sesión | `STATELESS` (sin cookies de sesión) | `BE/security/SecurityConfig.java` |
| CSRF | Desactivado | `BE/security/SecurityConfig.java` |
| Consola H2 (solo desarrollo) | `http://localhost:8080/h2-console` | `BE/src/main/resources/application.properties`, `BE/controller/HomeController.java` |

### 2.2 CORS

| Dato | Valor | Evidencia |
| --- | --- | --- |
| Orígenes permitidos | `cors.allowed-origins`, por defecto `http://localhost:3000,http://localhost:5173` | `BE/src/main/resources/application.properties` línea 29 |
| Métodos permitidos | `GET, POST, PUT, PATCH, DELETE, OPTIONS` | `BE/security/SecurityConfig.java` |
| Cabeceras permitidas | `*` | `BE/security/SecurityConfig.java` |
| Credenciales | `allowCredentials = true` | `BE/security/SecurityConfig.java` |
| Preflight cache | 3600 s | `BE/security/SecurityConfig.java` |

**Hecho (corregido el 14-12-2026):** el valor original terminaba en `%`
(`http://localhost:5173%  `) y `SecurityConfig` compara orígenes de forma **exacta**
(`setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")))`), por lo que el preflight desde
`http://localhost:5173` devolvía `403`. El valor ya está corregido en el repositorio y
**verificado**: el preflight responde `200` con
`Access-Control-Allow-Origin: http://localhost:5173`.

- Si el backend se arranca en otro entorno, el origen se puede sobrescribir con la variable de
  entorno `CORS_ALLOWED_ORIGINS` (relaxed binding de Spring Boot).
- `vite.config.js` del frontend no define `server.port`, por lo que Vite usa su puerto por
  defecto **`5173`** (coincide con el origen permitido).
- **Inferencia:** para producción habrá que añadir el origen real de la SPA a
  `cors.allowed-origins`; el repositorio no incluye ese despliegue.

---

## 3. Autenticación

### 3.1 Inicio de sesión

`POST /api/auth/login` — público. Evidencia: `BE/controller/AuthController.java`,
`BE/dto/LoginDTO.java`, `BE/dto/AuthResponseDTO.java`, `BE/dto/UsuarioDTO.java`.

**Request**

```json
{ "login": "string", "password": "string" }
```

| Campo | Tipo | Obligatorio | Validación | Evidencia |
| --- | --- | --- | --- | --- |
| `login` | string | Sí | `@NotBlank` | `BE/dto/LoginDTO.java` |
| `password` | string | Sí | `@NotBlank` | `BE/dto/LoginDTO.java` |

**Response 200**

```json
{
  "token": "eyJ...",
  "tipo": "Bearer",
  "usuario": {
    "id": 2,
    "login": "user",
    "nombre": "Usuario Demo",
    "email": "user@facturaaas.com",
    "rol": "USUARIO",
    "activo": true,
    "fechaCreacion": "2026-01-01T10:00:00",
    "fechaUltimoAcceso": null
  }
}
```

- `tipo` **sí** se serializa: es un campo inicializado a `"Bearer"` en `AuthResponseDTO`.
  (La tabla de `BE/doc/API_REST_SPA.md` lo omite; `BE/doc/COMANDOS_CURL.md` lo incluye.)
- `usuario.rol` toma los valores `ADMINISTRADOR` o `USUARIO` (`BE/model/Usuario.java`).
- **Hecho (detalle sutil):** `AuthController` construye el `UsuarioDTO` **antes** de llamar a
  `usuarioService.actualizarFechaAcceso(...)`, por lo que `usuario.fechaUltimoAcceso` es el
  valor **anterior** al login (la primera vez, `null`).

### 3.2 Token

| Aspecto | Dato | Evidencia |
| --- | --- | --- |
| Biblioteca | JJWT `0.13.0` | `BE/pom.xml` |
| Algoritmo | HMAC con `jwt.secret` (`Keys.hmacShaKeyFor`) | `BE/security/JwtTokenProvider.java` |
| Contenido | `sub` = login, `iat`, `exp`. **No contiene roles** | `BE/security/JwtTokenProvider.java` |
| Expiración | `jwt.expiration`, por defecto `86400000` ms (24 h) | `BE/src/main/resources/application.properties` |
| Renovación | No existe *refresh token* | `BE/README_security.md` |
| Logout servidor | No existe: el logout es local (descartar token) | `BE/README_security.md` |
| Revocación | No existe revocación individual | `BE/README_security.md` |

- **Hecho:** en cada petición autenticada el filtro recarga el usuario desde la base de datos
  y comprueba que siga activo (`BE/security/JwtAuthenticationFilter.java`,
  `BE/security/CustomUserDetailsService.java`). Consecuencia (hecho): desactivar un usuario
  invalida de facto sus tokens, aunque el JWT siga vigente.
- **Inferencia:** el token base64 no es inspeccionable de forma fiable por el frontend para
  conocer caducidad (no hay endpoint de introspección); conviene tratarlo como opaco.

---

## 4. Roles y permisos

### 4.1 Roles

| Rol (JSON) | Autoridad Spring | Evidencia |
| --- | --- | --- |
| `ADMINISTRADOR` | `ROLE_ADMINISTRADOR` | `BE/model/Usuario.java` (`enum Rol`), `BE/security/CustomUserDetailsService.java` |
| `USUARIO` | `ROLE_USUARIO` | ídem |

No hay más roles en el modelo. El prefijo `ROLE_` es interno: el frontend usa
`ADMINISTRADOR` / `USUARIO` tal cual llegan en `usuario.rol`.

### 4.2 Dos mecanismos de autorización

1. **Por rol** con `@PreAuthorize("hasRole(...)")`.
2. **Por propiedad del recurso** con expresiones que invocan el bean `resourceSecurity`
   (`@resourceSecurity.canAccess(#usuarioId)`, `canAccessCliente(#id)`, `canAccessFactura(#id)`,
   `canAccessFormaPago(#id)`, `canAccessPago(#id)`).
   `BE/security/ResourceSecurityService.java`.

**Hecho (precedencia):** en Spring Security, una anotación de método **sustituye** a la de
clase (documentación oficial de Spring Security, «Declaring Annotations at the Class or
Interface Level»: *methods declaring the annotation override the class-level annotation*).
Consecuencia verificable en este backend: las clases `ClienteController`, `FacturaController`,
`FormaPagoController` y `PagoController` llevan `@PreAuthorize("hasRole('USUARIO')")` **a nivel
de clase**, pero **todos** sus métodos declaran su propio `@PreAuthorize`, por lo que la
restricción de clase nunca se aplica. En la práctica, un `ADMINISTRADOR` también puede usar
esos endpoints (porque `canAccess*` devuelve `true` para administradores).

> Esto contradice la lectura ingenua de `BE/README_security.md` («los controladores de
> clientes, facturas, formas de pago y pagos usan `resourceSecurity`; las anotaciones de
> método prevalecen sobre la de clase»), que es precisamente lo que se acaba de confirmar.
> La consecuencia práctica (admin con acceso total) es una **inferencia de alta confianza**.

**Hecho (nuevo, verificado).** `GlobalExceptionHandler` incorpora un
`@ExceptionHandler(AccessDeniedException.class)` que responde `403` con
`{status:403, message:"Acceso denegado", timestamp}`. Por tanto, las denegaciones de
`@PreAuthorize` **ya no devuelven `400`**: devuelven `403` con cuerpo (§6.3 y §12.5).
El `403` pasa a tener dos formas: **vacío** = sesión no válida o ruta/método inexistente;
**con `ErrorResponse`** = permisos insuficientes.

**Hecho (nuevo).** `PerfilController` y `DatosFacturacionController` solo declaran
`@PreAuthorize("hasRole('USUARIO')")` **a nivel de clase**, sin anotaciones de método. Como no
hay anotación de método que la sustituya, la restricción sí se aplica: un `ADMINISTRADOR`
recibe `403` «Acceso denegado» en ambos recursos (verificado, §12.5).

### 4.3 Matriz de permisos efectiva

| Recurso / operación | ADMINISTRADOR | USUARIO | Evidencia |
| --- | --- | --- | --- |
| `POST /api/auth/login`, `GET /`, `GET /health`, `/actuator/**`, `/h2-console/**` | Público | Público | `BE/security/SecurityConfig.java` (`permitAll`) |
| `/api/usuarios` (todas las operaciones) | Sí | No | `BE/controller/UsuarioController.java` |
| `GET /api/tipos-iva`, `GET /api/tipos-iva/{id}`, `POST`, `PUT`, `DELETE` | Sí | No | `BE/controller/TipoIVAController.java` |
| `GET /api/tipos-iva/activos` | Sí | Sí | ídem |
| `/api/clientes` (todas) | Sí | Solo propios | `BE/controller/ClienteController.java` |
| `/api/formas-pago` (todas) | Sí | Solo propias | `BE/controller/FormaPagoController.java` |
| `/api/facturas` (todas) | Sí | Solo propias | `BE/controller/FacturaController.java` |
| `/api/pagos` (todas) | Sí | Solo propios (vía factura) | `BE/controller/PagoController.java`, `BE/security/ResourceSecurityService.java` |
| `GET/PUT /api/perfil` | **No** | Solo el propio | `BE/controller/PerfilController.java` (clase `hasRole('USUARIO')`, sin anotación de método) |
| `GET/PUT /api/datos-facturacion` | **No** | Solo propios | `BE/controller/DatosFacturacionController.java` (ídem) |

«Solo propios» significa: el `usuarioId` del *query param* o del cuerpo (o el propietario del
recurso de la ruta) debe coincidir con el usuario autenticado. En Perfil y Datos de facturación
ni siquiera se envía: el backend resuelve el usuario desde el token (`Principal`).

**Hecho (nuevo, verificado).** El `ADMINISTRADOR` **no** tiene acceso a Perfil ni a Datos de
facturación: son recursos exclusivos de `USUARIO` (§12.5, V24).

**Hecho:** `resourceSecurity` resuelve el usuario autenticado por *login*
(`authentication.getName()`) contra `usuarioRepository`; si el recurso no existe, `canAccess*`
devuelve `false` → acceso denegado **antes** de llegar al servicio (para un no administrador hay
`403 «Acceso denegado»`, no un `400 «no encontrado»`).

**Hecho:** cualquier otro rol o usuario sin token no pasa. No hay permisos más finos que
rol + propiedad.

---

## 5. Catálogo de endpoints

Todas las rutas llevan el prefijo del servidor (`http://localhost:8080`).
`{...}` son variables de ruta; los *query params* se indican con `?`.

### 5.1 Públicos

| Método | Ruta | Respuesta | Evidencia |
| --- | --- | --- | --- |
| `GET` | `/` | `200` `{aplicacion, version, estado, timestamp, mensaje, endpoints{}}` — **solo perfil `!prod`** | `BE/controller/HomeController.java` (`@Profile("!prod")`) |
| `GET` | `/health` | `200` `{status:"UP", timestamp}` | `BE/controller/HomeController.java` |
| `POST` | `/api/auth/login` | Ver §3.1 | `BE/controller/AuthController.java` |

### 5.2 Usuarios — solo `ADMINISTRADOR`

Evidencia: `BE/controller/UsuarioController.java`, `BE/service/UsuarioService.java`,
`BE/dto/UsuarioCreateDTO.java`, `BE/dto/UsuarioDTO.java`.

| Método | Ruta | Request | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/usuarios` | — | `200` `UsuarioDTO[]` |
| `GET` | `/api/usuarios/{id}` | — | `200` `UsuarioDTO` · `400` «Usuario no encontrado» |
| `POST` | `/api/usuarios` | `UsuarioCreateDTO` | `201` `UsuarioDTO` · `400` mapa de validación · `400` «El login ya existe» / «El email ya existe» |
| `PUT` | `/api/usuarios/{id}` | `UsuarioDTO` | `200` `UsuarioDTO` · `400` «Usuario no encontrado» |
| `DELETE` | `/api/usuarios/{id}` | — | `204` sin cuerpo (borrado lógico: `activo=false`) |

**Request `POST` (único camino para crear usuarios):**

```json
{ "login": "juan", "password": "juan123", "nombre": "Juan Pérez", "email": "juan@example.com" }
```

- `password` mínimo 6 caracteres. `login` máx. 50, `nombre` máx. 100, `email` con `@Email` y
  máx. 100.
- **Hecho:** `rol` **no** se acepta en el alta: el servicio fuerza `USUARIO` y `activo=true`.
  Por la API no se pueden crear administradores (`BE/service/UsuarioService.java#crear`).

**Request `PUT`:** `UsuarioDTO` exige por validación `login`, `nombre`, `email` (`@Email`),
`rol` y `activo`. Sin embargo el servicio **solo aplica `rol` y `activo`**; `login`, `nombre`
y `email` se ignoran. `BE/service/UsuarioService.java#actualizar`.

**`UsuarioDTO` (respuesta):**

| Campo | Tipo | Origen |
| --- | --- | --- |
| `id` | number | entidad |
| `login` | string | entidad |
| `nombre` | string | entidad |
| `email` | string | entidad |
| `rol` | `ADMINISTRADOR`/`USUARIO` | entidad |
| `activo` | boolean | entidad |
| `fechaCreacion` | string ISO local (`YYYY-MM-DDTHH:mm:ss`) | entidad |
| `fechaUltimoAcceso` | string ISO local o `null` | entidad |

Nunca incluye `password` (`BE/README.md` §3, `BE/service/UsuarioService.java#convertirADTO`).

### 5.3 Tipos de IVA

Evidencia: `BE/controller/TipoIVAController.java`, `BE/service/TipoIVAService.java`,
`BE/dto/TipoIVADTO.java`.

| Método | Ruta | Rol | Request/params | Respuesta |
| --- | --- | --- | --- | --- |
| `GET` | `/api/tipos-iva` | `ADMINISTRADOR` | — | `200` `TipoIVADTO[]` |
| `GET` | `/api/tipos-iva/activos` | `ADMINISTRADOR` o `USUARIO` | — | `200` `TipoIVADTO[]` |
| `GET` | `/api/tipos-iva/{id}` | `ADMINISTRADOR` | — | `200` `TipoIVADTO` · `400` «Tipo de IVA no encontrado» |
| `POST` | `/api/tipos-iva` | `ADMINISTRADOR` | `TipoIVADTO` | `201` `TipoIVADTO` · `400` mapa de validación |
| `PUT` | `/api/tipos-iva/{id}` | `ADMINISTRADOR` | `TipoIVADTO` | `200` `TipoIVADTO` |
| `DELETE` | `/api/tipos-iva/{id}` | `ADMINISTRADOR` | — | `204` (lógico: `activo=false`) |

- `TipoIVADTO`: `descripcion` (obligatoria, máx. 100), `porcentaje` (obligatorio, 0–100),
  `activo` (obligatorio en el DTO).
- **Hecho:** `POST` fuerza `activo=true`; el `activo` enviado se ignora
  (`BE/service/TipoIVAService.java#crear`).
- **Hecho:** un `USUARIO` **no** puede listar los tipos inactivos; para el formulario de
  facturas debe usar `/activos`.

### 5.4 Clientes — propietario o `ADMINISTRADOR`

Evidencia: `BE/controller/ClienteController.java`, `BE/service/ClienteService.java`,
`BE/dto/ClienteDTO.java`, `BE/repository/ClienteRepository.java`.

| Método | Ruta | Params / body | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/clientes?usuarioId={id}` | `usuarioId` **obligatorio**, `patron` opcional | `200` `ClienteDTO[]` · `400` **cuerpo vacío** si falta `usuarioId` |
| `GET` | `/api/clientes/{id}` | — | `200` `ClienteDTO` |
| `POST` | `/api/clientes` | `ClienteDTO` | `201` `ClienteDTO` |
| `PUT` | `/api/clientes/{id}` | `ClienteDTO` | `200` `ClienteDTO` |

- **No existe `DELETE`** (coherente con H12: «no se contempla el borrado de Clientes»).
- Búsqueda por patrón: `LIKE %patron%` insensible a mayúsculas sobre **`nombre` o `localidad`**
  (`BE/repository/ClienteRepository.java`, JPQL).
- `400` con cuerpo vacío: `return ResponseEntity.badRequest().build()` (sin `ErrorResponse`).
  Matiz verificado: eso ocurre para un `ADMINISTRADOR`; para un `USUARIO` la denegación de
  `@PreAuthorize` salta antes y devuelve `403` con `message: "Acceso denegado"` (§6.3).
- **Hecho:** en el alta se ignora cualquier `id` del cuerpo; el propietario se toma de
  `usuarioId`. En la actualización **`usuarioId` se ignora**: no se puede transferir un cliente.

**`ClienteDTO`:**

| Campo | Tipo | Obligatorio (validación real) | Notas |
| --- | --- | --- | --- |
| `id` | number | — | Solo respuesta |
| `usuarioId` | number | **No anotado**, pero exigido por `@PreAuthorize` en `POST` | Propietario |
| `nombre` | string | Sí (`@NotBlank`), máx. 200 | |
| `nif` | string | Sí (`@NotBlank`), máx. 20 | Solo longitud: **no** se valida formato |
| `domicilio` | string | No, máx. 200 | |
| `localidad` | string | No, máx. 100 | |
| `codigoPostal` | string | No, máx. 10 | |
| `provincia` | string | No, máx. 100 | |
| `email` | string | No, `@Email`, máx. 100 | |
| `telefono` | string | No, máx. 20 | **No** se valida que sean dígitos |
| `cuentaBancaria` | string | No, máx. 50 | |

### 5.5 Formas de pago — propietario o `ADMINISTRADOR`

Evidencia: `BE/controller/FormaPagoController.java`, `BE/service/FormaPagoService.java`,
`BE/dto/FormaPagoDTO.java`.

| Método | Ruta | Params / body | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/formas-pago?usuarioId={id}` | `usuarioId` **obligatorio**, `soloActivas` opcional (def. `false`) | `200` `FormaPagoDTO[]` · `400` cuerpo vacío |
| `GET` | `/api/formas-pago/{id}` | — | `200` `FormaPagoDTO` |
| `POST` | `/api/formas-pago` | `FormaPagoDTO` | `201` `FormaPagoDTO` |
| `PUT` | `/api/formas-pago/{id}` | `FormaPagoDTO` | `200` `FormaPagoDTO` |
| `DELETE` | `/api/formas-pago/{id}` | — | `204` (lógico: `activa=false`) |

**`FormaPagoDTO`:**

| Campo | Tipo | Obligatorio | Restricción |
| --- | --- | --- | --- |
| `id` | number | — | Solo respuesta |
| `usuarioId` | number | Sí (`@NotNull`) | Se ignora en `PUT` |
| `descripcion` | string | Sí (`@NotBlank`), máx. 100 | |
| `numeroPagos` | integer | Sí (`@NotNull`, `@Min(1)`) | Nº de vencimientos |
| `periodicidadDias` | integer | Sí (`@NotNull`, `@Min(0)`) | Días entre vencimientos |
| `activa` | boolean | Sí (`@NotNull`) | `POST` fuerza `true` |

- **Hecho:** `POST` ignora `dto.activa` y pone `true`
  (`BE/service/FormaPagoService.java#crear`).
- **Hecho:** `DELETE` no borra la fila; pone `activa=false`. La forma de pago sigue existiendo
  y sigue siendo referenciable por facturas.

### 5.6 Facturas — propietario o `ADMINISTRADOR`

Evidencia: `BE/controller/FacturaController.java`, `BE/service/FacturaService.java`,
`BE/dto/FacturaDTO.java`, `BE/dto/LineaFacturaDTO.java`.

| Método | Ruta | Params / body | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/facturas?usuarioId={id}` | `usuarioId` **obligatorio**, `clienteId` opcional | `200` `FacturaDTO[]` · `400` cuerpo vacío |
| `GET` | `/api/facturas/{id}` | — | `200` `FacturaDTO` |
| `POST` | `/api/facturas` | `FacturaDTO` | `201` `FacturaDTO` |
| `PUT` | `/api/facturas/{id}` | `FacturaDTO` | `200` `FacturaDTO` |
| `POST` | `/api/facturas/{id}/generar-pagos` | — | `200` **sin cuerpo** |

- **No existe `DELETE`** de facturas.
- `400` cuerpo vacío si falta `usuarioId` (idem clientes).

**`FacturaDTO`:**

| Campo | Tipo | Obligatorio (validación) | Comportamiento real |
| --- | --- | --- | --- |
| `id` | number | — | Solo respuesta |
| `numeroFactura` | string | — | **Generado por el servidor**; el enviado se ignora |
| `ejercicio` | integer | Sí (`@NotNull`) | Se usa en `POST` para el número; **ignorado en `PUT`** |
| `usuarioId` | number | No anotado, pero necesario para `@PreAuthorize` | Ignorado en `PUT` |
| `clienteId` | number | Sí (`@NotNull`) | Usado en `POST`; **ignorado en `PUT`** |
| `clienteNombre` | string | — | Solo respuesta |
| `clienteNif` | string | — | Solo respuesta |
| `fechaEmision` | fecha `YYYY-MM-DD` | Sí (`@NotNull`) | Se aplica en `POST` y `PUT` |
| `formaPagoId` | number | Sí (`@NotNull`) | Se aplica en `POST` y `PUT` |
| `formaPagoDescripcion` | string | — | Solo respuesta |
| `estado` | enum `EstadoFactura` | Sí (`@NotNull`) | **En `POST` se fuerza `EMITIDA`**; en `PUT` se aplica |
| `comentarios` | string | No, máx. 500 | |
| `importeTotal` | decimal | — | Calculado: suma de importes de línea (tras descuento, sin IVA) |
| `ivaTotal` | decimal | — | Calculado: suma de `base × porcentajeIVA / 100` |
| `sumaTotal` | decimal | — | Calculado: `importeTotal + ivaTotal` |
| `lineas` | `LineaFacturaDTO[]` | No anotado | Se reescriben por completo en `POST`/`PUT` |

**`LineaFacturaDTO`:**

| Campo | Tipo | Obligatorio | Comportamiento |
| --- | --- | --- | --- |
| `id` | number | — | Solo respuesta (se descarta al guardar) |
| `facturaId` | number | — | Solo respuesta |
| `numeroLinea` | integer | — | Renumerado 1..N por el servidor |
| `concepto` | string | Sí (`@NotBlank`), máx. 300 | |
| `cantidad` | decimal | Sí (`@NotNull`, `@DecimalMin("0.0")`) | Acepta `0` aunque el mensaje diga «mayor que 0» |
| `precioUnitario` | decimal | Sí (`@NotNull`, `@DecimalMin("0.0")`) | Acepta `0` |
| `porcentajeDescuento` | decimal | No, rango 0–100 | `null` → `0` |
| `tipoIVAId` | number | Sí (`@NotNull`) | Debe existir |
| `tipoIVADescripcion` | string | — | Solo respuesta |
| `tipoIVAPorcentaje` | decimal | — | Solo respuesta |
| `importeTotal` | decimal | — | Calculado: `precioUnitario × cantidad × (1 − descuento/100)` |

**Request de ejemplo (`POST /api/facturas`):**

```json
{
  "ejercicio": 2026,
  "usuarioId": 2,
  "clienteId": 1,
  "fechaEmision": "2026-01-15",
  "formaPagoId": 1,
  "estado": "EMITIDA",
  "comentarios": "Factura de prueba",
  "lineas": [
    { "concepto": "Servicio", "cantidad": 2, "precioUnitario": 50, "porcentajeDescuento": 0, "tipoIVAId": 1 }
  ]
}
```

Evidencia: `BE/doc/peticiones_rest.sh` (`facturas_crear`), `BE/doc/COMANDOS_CURL.md`.

### 5.7 Pagos — propietario de la factura o `ADMINISTRADOR`

Evidencia: `BE/controller/PagoController.java`, `BE/service/PagoService.java`,
`BE/dto/PagoDTO.java`, `BE/model/Pago.java`.

| Método | Ruta | Params | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/pagos?usuarioId={id}` | `usuarioId` **obligatorio**, `clienteId` opcional | `200` `PagoDTO[]` · `400` cuerpo vacío |
| `GET` | `/api/pagos/{id}` | — | `200` `PagoDTO` |
| `PATCH` | `/api/pagos/{id}/estado?estado=PENDIENTE\|PAGADO\|ANULADO` | `estado` **obligatorio** (query) | `200` `PagoDTO` |

- **No existen** `POST`, `PUT` ni `DELETE` de pagos: solo se crean indirectamente con
  `POST /api/facturas/{id}/generar-pagos` (coherente con H16).
- El estado viaja por *query param*, no por cuerpo.
- **Hecho:** al pasar a `PAGADO`, si `fechaPago` es `null` se fija a la fecha del servidor.
  Al volver a `PENDIENTE`/`ANULADO` **no** se limpia `fechaPago`
  (`BE/service/PagoService.java#actualizarEstado`).
- **Hecho:** no se validan transiciones de estado: cualquier estado es aceptable en cualquier
  momento.

**`PagoDTO` (respuesta):**

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | number | |
| `facturaId` | number | |
| `numeroFactura` | string | Datos de la factura asociada |
| `clienteNombre` | string | Datos del cliente de la factura |
| `clienteNif` | string | ídem |
| `numeroPago` | integer | Secuencia 1..N |
| `fechaVencimiento` | fecha `YYYY-MM-DD` | Calculada |
| `importe` | decimal | Calculado |
| `estado` | `PENDIENTE`/`PAGADO`/`ANULADO` | |
| `fechaPago` | fecha o `null` | |

`PagoDTO` declara validaciones (`@NotNull`, `@DecimalMin`) pero **ningún endpoint recibe un
`PagoDTO` como cuerpo**: son irrelevantes para el frontend.

### 5.8 Perfil — solo `USUARIO` (H10)

Evidencia: `BE/controller/PerfilController.java`, `BE/service/UsuarioService.java#actualizarPerfil`,
`BE/dto/PerfilUpdateDTO.java`, `BE/dto/UsuarioDTO.java`.

| Método | Ruta | Request | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/perfil` | — | `200` `UsuarioDTO` del usuario autenticado |
| `PUT` | `/api/perfil` | `PerfilUpdateDTO` | `200` `UsuarioDTO` actualizado |

- **No** existen `POST` ni `DELETE`; `DELETE /api/perfil` devuelve `403` vacío por método no
  soportado (§6.5).
- No se envía `id` ni `usuarioId`: el backend resuelve el usuario desde el token
  (`Principal.getName()`).
- **Hecho (verificado).** Un `ADMINISTRADOR` recibe `403` `{"message":"Acceso denegado"}`
  (§4.3, §12.5 V2).

**Request `PUT`:**

```json
{
  "nombre": "Nombre actualizado",
  "email": "usuario@example.com",
  "password": "nueva-clave",
  "repetirPassword": "nueva-clave"
}
```

**`PerfilUpdateDTO`:**

| Campo | Tipo | Obligatorio | Validación |
| --- | --- | --- | --- |
| `nombre` | string | Sí | `@NotBlank`, máx. 100 |
| `email` | string | Sí | `@NotBlank`, `@Email`, máx. 100, único entre usuarios |
| `password` | string | No | Si se envía, mínimo 6 caracteres |
| `repetirPassword` | string | No | Debe coincidir con `password` |

**Reglas verificadas:**

1. `login`, `rol`, `activo` y las fechas **se ignoran** aunque se envíen: la respuesta conserva
   los valores originales (§12.5 V4).
2. Las contraseñas son opcionales, pero **se envían las dos o ninguna**: si solo llega una, o no
   coinciden, responde `400` «Las contraseñas no coinciden» (§12.5 V5, V8).
3. Contraseña de menos de 6 caracteres → `400` «El password debe tener al menos 6 caracteres»
   (§12.5 V6).
4. `email` ya usado por otra cuenta → `400` «El email ya existe» (§12.5 V7).
5. La nueva contraseña se codifica con BCrypt: el login antiguo deja de funcionar (`401`) y el
   nuevo funciona (`200`) (§12.5 V25).
6. `fechaUltimoAcceso` **no** cambia con el `PUT`; solo lo actualiza el login.
7. La respuesta nunca incluye `password`.

### 5.9 Datos de facturación — solo `USUARIO` (H11)

Evidencia: `BE/controller/DatosFacturacionController.java`,
`BE/service/DatosFacturacionService.java`, `BE/dto/DatosFacturacionDTO.java`,
`BE/model/DatosFacturacion.java`.

| Método | Ruta | Request | Respuesta |
| --- | --- | --- | --- |
| `GET` | `/api/datos-facturacion` | — | `200` `DatosFacturacionDTO` · **`404` vacío** si no hay datos |
| `PUT` | `/api/datos-facturacion` | `DatosFacturacionDTO` | `200` `DatosFacturacionDTO` (crea o sustituye) |

- **No** existen `POST` ni `DELETE`; `POST /api/datos-facturacion` devuelve `403` vacío por
  método no soportado (§6.5, §12.5 V17).
- No se envía `usuarioId`: el backend lo resuelve del token y lo fuerza en el registro.
- **Hecho (verificado).** Un `ADMINISTRADOR` recibe `403` «Acceso denegado» (§12.5 V24).
- **Hecho (verificado).** El `404` de «sin datos» es el **único `404`** del flujo normal y llega
  con cuerpo vacío (§12.5 V9).

**`DatosFacturacionDTO`:**

| Campo | Tipo | Obligatorio | Restricción |
| --- | --- | --- | --- |
| `id` | number | No | Solo debe enviarse si identifica el registro propio; si no coincide → `400` |
| `usuarioId` | number | No | Si se envía y no es el propio → `400` |
| `nombreComercial` | string | No | máx. 200 |
| `nif` | string | No | máx. 20 (sin validación de formato) |
| `domicilio` | string | No | máx. 200 |
| `localidad` | string | No | máx. 100 |
| `codigoPostal` | string | No | máx. 10 |
| `provincia` | string | No | máx. 100 |
| `telefono` | string | No | máx. 20 |
| `emailContacto` | string | No | `@Email`, máx. 100 |
| `cuentaBancaria` | string | No | máx. 50 |
| `tipo` | enum `TipoEntidad` | No | `PARTICULAR`, `AUTONOMO`, `SOCIEDAD_LIMITADA`, `SOCIEDAD_ANONIMA`, `COOPERATIVA`, `ONG`, `OTRO` |
| `tipoIVADefectoId` | number | No | Debe existir un `TipoIVA` con ese id |
| `formaPagoDefectoId` | number | No | Debe existir **y pertenecer al usuario** |

**Reglas verificadas:**

1. **`PUT` es sustitutivo, no parcial**: los campos omitidos se guardan como `null`. Enviar solo
   `nombreComercial` borra el NIF, la localidad, el tipo y las referencias por defecto
   (§12.5 V12). La UI debe enviar siempre el objeto completo.
2. **Crea si no existe**: el primer `PUT` de un usuario sin registro responde `200` y crea la
   fila con un `id` nuevo (§12.5 V10). No hay `201`.
3. Un `id` o `usuarioId` que no sean los propios → `400` «Los datos de facturación no pertenecen
   al usuario» (§12.5 V13).
4. `tipoIVADefectoId` inexistente → `400` «Tipo de IVA no encontrado» (§12.5 V15).
5. `formaPagoDefectoId` inexistente **o de otro usuario** → `400` «Forma de pago no encontrada
   para el usuario» (§12.5 V14). Es la única referencia del contrato que el backend valida por
   propiedad (§7.6).
6. Un valor de `tipo` fuera del enum → `400` con `ErrorResponse` de error de deserialización
   (§12.5 V16).
7. `emailContacto` inválido → `400` con mapa de campos.
8. La lectura solo devuelve el registro propio: si otro usuario tiene datos, `GET` responde
   `404` a quien no los tiene (§12.5, prueba de integración del backend).
9. Los desplegables se alimentan de `GET /api/tipos-iva/activos` y
   `GET /api/formas-pago?usuarioId={id}`.

---

## 6. Códigos de estado y formatos de error

### 6.1 Cuadro de respuestas

| Situación | Código | Cuerpo | Evidencia |
| --- | --- | --- | --- |
| Todo correcto | `200` | recurso / array / vacío en `generar-pagos` | controladores |
| Recurso creado | `201` | recurso creado | `POST` de usuarios, clientes, formas de pago, IVA, facturas |
| Borrado lógico correcto | `204` | vacío | `DELETE` de usuarios, formas de pago, IVA |
| Validación de DTO fallida (`@Valid`) | `400` | **mapa** `{ "campo": "mensaje", ... }` | `GlobalExceptionHandler#handleValidationExceptions` |
| Regla de negocio / no encontrado (`RuntimeException`) | `400` | `{ "status": 400, "message": "...", "timestamp": "..." }` | `GlobalExceptionHandler#handleRuntimeException` |
| Falta un *query param* obligatorio de negocio | `400` | **vacío** | `ResponseEntity.badRequest().build()` |
| Credenciales incorrectas en login | `401` | `{ "status": 401, "message": "Credenciales inválidas", "timestamp": "..." }` | `GlobalExceptionHandler#handleBadCredentialsException` |
| Usuario inexistente cargado fuera del login | `404` | `{ status:404, message, timestamp }` | `GlobalExceptionHandler#handleUsernameNotFoundException` |
| Token ausente o inválido | `403` | **vacío** | **Verificado** §12 (T1, T2) |
| Token de usuario desactivado | `403` | **vacío** | **Verificado** §12 (T20) |
| Sin permisos (rol o propiedad) | **`403`** | `{ "status": 403, "message": "Acceso denegado", "timestamp": "..." }` | **Verificado** §12.5 (V19–V22, V24) |
| Datos de facturación aún inexistentes | `404` | **vacío** | **Verificado** §12.5 (V9) |
| Método no soportado en una ruta existente | `403` | **vacío** | **Verificado** §12.5 (V17, V18) |
| JSON mal formado | `400` | `ErrorResponse` con el mensaje del parser | **Verificado** §12 (T16) |
| Valor de enum inválido en *query param* | `400` | `ErrorResponse` con el mensaje de conversión (incluye el nombre de la clase Java) | **Verificado** §12 (T14) |
| Ruta inexistente bajo `/api` | `403` | **vacío** | **Verificado** §6.5, §12 (T19) |
| Error no controlado | `500` | por defecto de Spring Boot | **Inferencia** (no provocado) |

**Hecho:** `ErrorResponse` tiene exactamente tres campos: `status` (int), `message` (string),
`timestamp` (`LocalDateTime` ISO local). `BE/exception/GlobalExceptionHandler.java`.

**Hecho:** el mapa de validación solo conserva **un mensaje por campo** (es un
`HashMap<String,String>`; si un campo incumple dos reglas se sobrescribe el mensaje).

**Hecho:** un mismo código tiene varios formatos de cuerpo: el `400` admite tres (mapa de
campos, `ErrorResponse` y vacío) y el `403` admite dos (vacío y `ErrorResponse`). El frontend no
puede asumir una forma única de error.

### 6.2 `401` frente a `403` — confirmado

- `BE/doc/API_REST_SPA.md` asigna `401` a «token inválido/expirado».
- `BE/doc/COMANDOS_CURL.md` espera **`403`** en «acceso sin token» y «token inválido».
- `BE/security/SecurityConfig.java` **no** configura `authenticationEntryPoint`.

**Hecho verificado.** Sin `authenticationEntryPoint`, Spring Security usa
`Http403ForbiddenEntryPoint`, que responde siempre `403`. En la instancia de prueba:

| Petición | Resultado |
| --- | --- |
| `GET /api/usuarios` sin cabecera | `403` con cuerpo **vacío** |
| `GET /api/usuarios` con `Bearer token_invalido` | `403` con cuerpo **vacío** |
| `POST /api/auth/login` con contraseña incorrecta | `401` `{"status":401,"message":"Credenciales inválidas",...}` |
| `POST /api/auth/login` con `login`/`password` vacíos | `400` `{"login":"El login es obligatorio","password":"El password es obligatorio"}` |

**Consecuencia para el frontend:** el interceptor de Axios **no puede** disparar el logout
únicamente con `401`. El `403` **vacío** es la señal real de «sin sesión» (y también la de ruta
o método inexistente), mientras que el `401` solo llega del login. El `403` **con cuerpo** es otra
cosa: permisos insuficientes (§6.3).

### 6.3 Denegaciones de `@PreAuthorize` — ahora `403` con cuerpo

**Cambio verificado el 14-12-2026.** Hasta esa fecha, `GlobalExceptionHandler` solo declaraba
`@ExceptionHandler(RuntimeException.class)`, que capturaba `AuthorizationDeniedException` y la
convertía en `400` `{"message":"Access Denied"}` (§12.1, T6–T11). El backend ha añadido un
manejador específico:

```java
@ExceptionHandler(AccessDeniedException.class)
public ResponseEntity<ErrorResponse> handleAccessDeniedException(AccessDeniedException ex) {
    ErrorResponse error = new ErrorResponse(HttpStatus.FORBIDDEN.value(), "Acceso denegado", LocalDateTime.now());
    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(error);
}
```

Como `AuthorizationDeniedException` extiende `AccessDeniedException`, el resultado actual es:

```http
HTTP/1.1 403
{"status":403,"message":"Acceso denegado","timestamp":"2026-12-14T10:53:52.680128307"}
```

Casos comprobados (§12.5, V19–V22 y V24): `USUARIO` → `GET /api/usuarios`,
`USUARIO` → `GET /api/clientes?usuarioId=1` (recurso ajeno), `USUARIO` → `GET /api/clientes` sin
`usuarioId`, `USUARIO` → `GET /api/tipos-iva`, y `ADMINISTRADOR` → `GET /api/perfil`.

**Consecuencias para el frontend (importante):**

1. El `403` ya **no** significa solo «sin sesión». Tiene dos formas y hay que distinguirlas por
   el **cuerpo**:
   - `403` con cuerpo vacío → sesión no válida (token ausente/caducado/desactivado) o ruta o
     método inexistente. **Cerrar sesión**.
   - `403` con `{status,message,timestamp}` → permisos insuficientes. **No cerrar sesión**;
     informar.
2. Un cliente que cierre sesión con cualquier `403` (como hacía la SPA antes de este cambio)
   expulsará a usuarios legítimos que pidan un recurso ajeno. Es un **cambio incompatible**:
   el interceptor debe comprobar `error.response.data` antes de decidir.
3. El `400` con `message` sigue existiendo para reglas de negocio, pero ya no se usa para
   denegar permisos.
4. La documentación `COMANDOS_CURL.md` sigue diciendo que un usuario normal en `/api/usuarios`
   «debe dar 403»: ahora acierta en el código, aunque el motivo documentado no sea el real.

### 6.4 Códigos frente a la documentación del backend

| Documento | Afirmación | Estado tras el análisis |
| --- | --- | --- |
| `API_REST_SPA.md` | `404` = «recurso no existe» | **Parcialmente correcto:** ya aparece un `404` real, pero solo para «datos de facturación aún inexistentes». Los «no encontrado» del resto siguen siendo `400`. |
| `API_REST_SPA.md` | `401` = token inválido | **Contradicho:** es `403` vacío (§6.2). |
| `API_REST_SPA.md` | `403` = sin permisos | **Correcto desde el 14-12-2026** para las denegaciones de método, pero incompleto: el `403` vacío sigue siendo «sin sesión» o ruta/método inexistente (§6.3). |
| `API_REST_SPA.md` | `500` = error de servidor | No provocado; sin evidencia. |
| `API_REST_SPA.md` | «Spring Boot 3.5.8, Java 17» | **Contradicho:** `BE/pom.xml` declara Spring Boot `4.1.2` y Java `17`. |
| `COMANDOS_CURL.md` | usuario normal en `/api/usuarios` → `403` | **Correcto en el código desde el 14-12-2026**, aunque el documento no explica que el cuerpo distingue permisos de sesión. |

### 6.5 Rutas inexistentes y métodos no soportados

**Hecho verificado.** Una ruta bajo `/api` que no tiene controlador **no devuelve `404`
estándar**: devuelve `403` con cuerpo vacío, incluso con un token válido. Lo mismo ocurre con un
método HTTP no soportado en una ruta que sí existe.

| Petición | Resultado |
| --- | --- |
| `GET /api/inexistente` (con token) | `403` vacío |
| `POST /api/datos-facturacion` (con token de `USUARIO`) | `403` vacío (§12.5 V17) |
| `DELETE /api/perfil` (con token de `USUARIO`) | `403` vacío (§12.5 V18) |

**Excepción:** el único `404` real del flujo normal lo produce
`GET /api/datos-facturacion` cuando el usuario aún no tiene registro (§5.9, §12.5 V9).

**Inferencia (alta) sobre el motivo:** el `404`/`405` original se reenvía internamente a
`/error`, ese *dispatch* `ERROR` vuelve a pasar por la cadena de seguridad sin contexto de
autenticación y `/error` no está en las rutas `permitAll`, por lo que termina en `403`.

**Consecuencia para el frontend:** un endpoint o método mal escrito es indistinguible de «sesión
inválida»; conviene no depender del `404` salvo para «datos de facturación sin crear» y validar
las rutas en desarrollo.

---

## 7. Reglas de negocio relevantes para el frontend

Evidencia principal: `BE/service/*.java`, `BE/model/*.java`, `BE/doc/historias.md`
(idéntico a `doc/historias.md` de este repositorio, comprobado con `diff`).

### 7.1 Numeración y estado de facturas

1. **Hecho (verificado).** El número de factura **lo genera el servidor** con
   `String.format("%d/%04d", ejercicio, facturaRepository.count() + 1)`, es decir
   `2026/0002` (barra, no guion), y es **único** a nivel global, no por ejercicio.
   `BE/service/FacturaService.java#generarNumeroFactura`, `BE/model/Factura.java`
   (`unique = true`). Observado: con la factura `DEMO-001` ya presente, la primera factura
   creada por API recibió `2026/0002`.
   - **Inferencia:** el correlativo no es por ejercicio ni atómico; dos altas simultáneas
     pueden colisionar con la restricción `unique` y provocar `500`.
   - **Contradicción:** `API_REST_SPA.md` lo documenta como `YYYY-NNNN` (con guion).
2. **Hecho.** Toda factura creada nace en estado `EMITIDA`; el `estado` enviado en el alta se
   ignora. `BE/service/FacturaService.java#crear`.
3. **Hecho.** Total de línea = `precioUnitario × cantidad × (1 − porcentajeDescuento/100)`.
   `BE/model/LineaFactura.java#calcularImporteTotal`.
4. **Hecho.** Totales de factura calculados en servidor:
   `importeTotal` = Σ importes de línea; `ivaTotal` = Σ (`importe línea` × `%IVA` / 100);
   `sumaTotal` = `importeTotal + ivaTotal`. `BE/model/Factura.java#calcularTotales`.
   Cualquier `importeTotal`/`ivaTotal`/`sumaTotal` enviado por el cliente **se ignora**.
5. **Hecho (verificado) — los totales cambian entre la respuesta del `POST` y un `GET`
   posterior.** El cálculo interno no redondea; la base de datos guarda las columnas con
   `precision=10, scale=2`. Observado con `3 × 33,33` al 21 %:

   | Momento | `importeTotal` | `ivaTotal` | `sumaTotal` |
   | --- | --- | --- | --- |
   | Respuesta del `POST /api/facturas` | `99.99` | `20.9979` | `120.9879` |
   | `GET /api/facturas/{id}` posterior | `99.99` | `21.0` | `120.99` |

   **Consecuencia para el frontend:** no mostrar los totales del cuerpo del `POST`/`PUT`
   directamente; recargar el recurso o redondear a 2 decimales en la UI.
6. **Hecho (verificado).** En `PUT /api/facturas/{id}` se reescriben **todas** las líneas
   (`clear()` + alta de las recibidas) y se renumera 1..N; los pagos existentes **no** se
   recalculan. `BE/service/FacturaService.java#actualizar`.
7. **Hecho (verificado).** `clienteId`, `usuarioId` y `ejercicio` **no** se pueden cambiar por
   `PUT`, aunque el DTO los exija por validación: enviando `clienteId: 999` y `ejercicio: 1999`
   la factura conservó `clienteId: 1` y `ejercicio: 2026`. La UI debe deshabilitarlos en modo
   edición.
8. **Hecho.** No hay transición automática de `EstadoFactura` al marcar pagos: cobrar pagos
   no pasa la factura a `PAGADA`. `BE/service/PagoService.java` (no toca `Factura`).
9. **Hecho.** Los estados de factura son `EMITIDA`, `ANULADA`, `PAGADA`, `RECLAMADA`,
   `ABONADA` (`BE/model/Factura.java`), y **se aceptan sin validar transiciones** en `PUT`.
   Las «transiciones recomendadas» de `API_REST_SPA.md` son una sugerencia de UI, **no** una
   regla del backend.
10. **Hecho (verificado).** Una línea con `cantidad: 0` se acepta (el `@DecimalMin("0.0")` es
    inclusivo, aunque el mensaje diga «mayor que 0») y produce `importeTotal: 0`.

### 7.2 Generación de pagos

`POST /api/facturas/{id}/generar-pagos` — evidencia `BE/service/FacturaService.java#generarPagos`
y `BE/service/PagoService.java#generarPagosParaFactura`.

1. **Hecho (verificado).** Borra **todos** los pagos previos de la factura (`pagos.clear()` con
   `orphanRemoval = true`) y genera nuevos. Es una operación **destructiva e idempotente en
   forma, no en datos**: en la prueba, un pago marcado `PAGADO` volvió a `PENDIENTE` con
   `fechaPago: null` y los IDs de pago se regeneraron (1,2,3 → 4,5,6).
2. **Hecho.** Nº de pagos = `formaPago.numeroPagos`.
3. **Hecho (verificado).** Importe por pago = `sumaTotal / numeroPagos`, redondeo `HALF_UP` a
   2 decimales; el **último pago absorbe el resto** (`sumaTotal − importe × (n−1)`). Observado:
   `sumaTotal 198.0` con 3 pagos → `66.0` cada uno.
4. **Hecho (verificado).** `fechaVencimiento(i)` = `fechaEmision + (i−1) × periodicidadDias`
   días (el primer vencimiento es la propia fecha de emisión). Observado con
   `fechaEmision 2026-02-10` y `periodicidadDias 30` → `2026-02-10`, `2026-03-12`, `2026-04-11`
   (suma de días naturales, no meses). **Sin IVA adicional ni recargo.**
5. **Hecho.** Todos los pagos nacen `PENDIENTE` y `fechaPago = null`.
6. **Hecho (verificado).** Responde `200` **sin cuerpo**; para ver el resultado hay que volver
   a pedir la factura o listar los pagos.
7. **Hecho.** Si la factura es de otro usuario → denegación por `canAccessFactura`.
8. **Hecho (verificado).** **No existe** regeneración automática al modificar la factura: en la
   prueba, tras `PUT` con nuevas líneas y forma de pago, los pagos generados conservaron los
   importes anteriores hasta volver a llamar al endpoint.

### 7.3 Pagos

1. **Hecho.** Estados: `PENDIENTE`, `PAGADO`, `ANULADO` (`BE/model/Pago.java`).
2. **Hecho (verificado).** Marcar `PAGADO` fija `fechaPago` a la fecha del servidor si estaba
   vacía (`2026-12-14` en la prueba); revertir a `PENDIENTE` **no** la limpia (mantuvo la
   fecha). La UI no puede deducir «no pagado» de `fechaPago`; debe mirar `estado`.
3. **Hecho.** Sin validación de transiciones (se permite `ANULADO → PAGADO`, etc.).
4. **Hecho.** Un pago no se puede crear, editar ni borrar por API; solo cambiar de estado.

### 7.4 Usuarios

1. **Hecho (verificado).** El alta fuerza `rol = USUARIO` y `activo = true`; no se pueden
   crear administradores por API: enviando `"rol": "ADMINISTRADOR"` el usuario se creó con
   `rol: "USUARIO"`. El campo desconocido se ignora sin error.
   `BE/service/UsuarioService.java#crear`.
2. **Hecho (verificado).** `login` y `email` son únicos; en duplicado se responde `400` con
   «El login ya existe» / «El email ya existe».
3. **Hecho.** La edición solo permite `rol` y `activo` (coherente con H4).
4. **Hecho (verificado).** El borrado es lógico (`activo=false`): tras `DELETE /api/usuarios/2`,
   reutilizar el token vigente de ese usuario devuelve `403` y un nuevo login devuelve
   `401` «Credenciales inválidas». El filtro recarga el usuario en cada petición
   (`BE/security/JwtAuthenticationFilter.java`).
5. **Hecho (verificado el 14-12-2026).** H10 y H11 **ya tienen soporte**: `GET/PUT /api/perfil`
   y `GET/PUT /api/datos-facturacion`, exclusivos del rol `USUARIO` (§5.8, §5.9). El cierre de
   sesión en servidor sigue sin existir (`POST /api/auth/logout` → `403` vacío).

### 7.5 Tipos de IVA y formas de pago

1. **Hecho (verificado para formas de pago).** Ambos usan borrado lógico
   (`activo`/`activa = false`): `DELETE /api/formas-pago/2` → `204` y la forma sigue en el
   listado con `activa: false`.
2. **Hecho.** Un `USUARIO` solo ve tipos de IVA **activos** (`/api/tipos-iva/activos`).
3. **Hecho.** Las formas de pago son **por usuario**; `usuarioId` es obligatorio en el alta y
   el listado.
4. **Hecho.** Borrar una forma de pago no afecta a las facturas que ya la referencian
   (sigue existiendo la fila).

### 7.6 Propiedad y aislamiento entre usuarios

1. **Hecho.** Todo se aísla por `usuarioId` (query param o campo del DTO) y por propiedad del
   recurso de la ruta.
2. **Hecho (advertencia explícita del backend).** La autorización **no** valida que las
   referencias internas del DTO pertenezcan al mismo usuario: un `USUARIO` puede enviar
   `clienteId` o `formaPagoId` de otro usuario y el backend no lo rechaza
   (`BE/README_security.md`: «No implican por sí solas una validación de propiedad de todas
   las referencias relacionadas incluidas en un DTO»).
   **Consecuencia para el frontend:** los desplegables de cliente/forma de pago/tipo de IVA
   deben cargarse **filtrados por el usuario autenticado**; la integridad depende de la UI.
3. **Hecho (verificado).** Si el usuario cambia de `usuarioId` en la URL por uno ajeno →
   `403` con `message: "Acceso denegado"` (§6.3), no `400` ni `404`.

**Matiz nuevo (verificado el 14-12-2026).** `PUT /api/datos-facturacion` **sí** valida la
propiedad de `formaPagoDefectoId`: si la forma de pago es de otro usuario, responde `400`
«Forma de pago no encontrada para el usuario» (§5.9, §12.5 V14). Es la única referencia del
contrato que el backend comprueba por propietario; el resto sigue dependiendo de la UI.

### 7.7 Datos iniciales y usuarios de demostración (solo desarrollo)

`BE/config/DataInitializer.java` (`@Profile("!prod")`), `BE/doc/peticiones_rest.sh`.

| Dato | Valor |
| --- | --- |
| Usuarios | `admin` / `admin123` (`ADMINISTRADOR`, id 1), `user` / `user123` (`USUARIO`, id 2) |
| Tipos de IVA | 21 %, 10 %, 4 %, 0 % (ids 1..4) |
| Formas de pago (del usuario `user`) | «Contado» (id 1), «Transferencia a 30 días» (id 2), «Transferencias a 30-60-90 días» (id 3) |
| Cliente | «Cliente de prueba», NIF `00000000T` (id 1, del usuario `user`) |
| Factura | `DEMO-001`, 3 líneas, IVA 21 % (id 1) |
| Pagos | **ninguno**: hay que ejecutar `generar-pagos` |

- **Hecho.** En perfil `prod` no se crean datos de demostración; solo un administrador
  `admin` con contraseña de la propiedad `admin.password` / variable `ADMIN_PASSWORD`
  (`BE/config/AdminInitializer.java`).
- **Hecho.** `peticiones_rest.sh` avisa de que los IDs son los de una base H2 nueva y de que
  los ejemplos de escritura **modifican** datos.

- **Hecho (verificado).** Los IDs son los esperados en una base H2 nueva: `admin` id 1,
  `user` id 2, cliente 1, factura 1, tipos de IVA 1..4, formas de pago 1..3. Coinciden con los
  valores por defecto de `peticiones_rest.sh`.
- **Hecho.** `ddl-auto=create-drop`: al reiniciar se recrea el esquema y los datos de
  demostración. Los tokens antiguos dejan de ser útiles porque el usuario se recrea con su
  estado inicial (y cualquier cambio hecho por API se pierde).
- **Pregunta abierta:** ¿son estables esos IDs en el entorno de prácticas si alguien arranca el
  backend con otro perfil o con una base persistente?

### 7.8 Perfil (H10)

1. **Hecho (verificado).** Es autoservicio: no se envía `usuarioId`; el backend usa el login del
   token. Un `ADMINISTRADOR` no puede usarlo (`403`).
2. **Hecho (verificado).** `nombre` y `email` son obligatorios en cada `PUT`; `login`, `rol`,
   `activo` y fechas son inmutables.
3. **Hecho (verificado).** La contraseña es opcional: si se envía, deben llegar las dos y
   coincidir, con mínimo 6 caracteres. Se guarda con BCrypt.
4. **Hecho (verificado).** El `email` debe ser único: si pertenece a otra cuenta, `400`.
5. **Inferencia (alta).** Cambiar la contraseña **no invalida los tokens ya emitidos**: el filtro
   JWT no comprueba la contraseña, solo que el usuario exista y esté activo. El token anterior
   sigue sirviendo hasta su `exp` (I17).

### 7.9 Datos de facturación (H11)

1. **Hecho (verificado).** Un registro por usuario; `PUT` crea si no existe (responde `200`, no
   `201`) y sustituye si existe.
2. **Hecho (verificado).** La sustitución es **completa**: los campos omitidos se guardan como
   `null`. La UI debe enviar siempre el objeto entero (§5.9, §12.5 V12).
3. **Hecho (verificado).** `id`/`usuarioId` ajenos → `400`; `tipoIVADefectoId` inexistente →
   `400`; `formaPagoDefectoId` inexistente **o de otro usuario** → `400`.
4. **Hecho (verificado).** `GET` devuelve `404` si el usuario aún no tiene datos; no es un error
   de sesión ni de permisos.
5. **Hecho.** No hay `DELETE`: los datos no se pueden borrar desde la API.

---

## 8. Resumen del contrato por dominio (para `src/api/`)

| Servicio propuesto | Endpoints | Notas |
| --- | --- | --- |
| `authService` | `POST /api/auth/login` | Devuelve `token`, `tipo`, `usuario`; no hay logout ni `/me` |
| `usuarioService` | `/api/usuarios` (CRUD) | Solo `ADMINISTRADOR`; el alta no admite `rol` |
| `tipoIVAService` | `/api/tipos-iva` (admin), `/api/tipos-iva/activos` | El formulario de factura usa `/activos` |
| `clienteService` | `/api/clientes` (listar/buscar/obtener/crear/actualizar) | Sin `DELETE`; `usuarioId` obligatorio en listado |
| `formaPagoService` | `/api/formas-pago` (CRUD + `soloActivas`) | `DELETE` = desactivar |
| `facturaService` | `/api/facturas` (listar/obtener/crear/actualizar) + `POST /{id}/generar-pagos` | Nº y totales los pone el servidor |
| `pagoService` | `/api/pagos` (listar/obtener) + `PATCH /{id}/estado?estado=` | Estado por *query param* |
| `perfilService` | `GET /api/perfil`, `PUT /api/perfil` | H10. Solo `USUARIO`; el `ADMINISTRADOR` recibe `403`. No usa `usuarioId` |
| `datosFacturacionService` | `GET /api/datos-facturacion`, `PUT /api/datos-facturacion` | H11. Solo `USUARIO`; `PUT` sustitutivo (los campos omitidos se borran); `404` si no hay datos |

Datos transversales que el frontend debe conocer:

- `usuarioId` propio ← `usuario.id` de la respuesta del login (persistirlo junto al token).
- `VITE_*` para la URL del backend (`http://localhost:8080` por defecto).
- Interceptor: `Authorization: Bearer <token>`.
  - `403` **con cuerpo vacío** → sin sesión (token ausente/inválido/usuario desactivado) o ruta
    o método inexistente. Cerrar sesión.
  - `403` **con `{status,message}`** → sin permisos para ese recurso («Acceso denegado»). **No**
    cerrar sesión; informar.
  - `401` → solo credenciales incorrectas en el login.
  - `404` → únicamente «datos de facturación aún no creados»; no es un error de sesión.
- Sin paginación: paginar/ordenar en cliente.

---

## 9. Inferencias: verificadas y pendientes

| # | Inferencia | Estado | Resultado observado |
| --- | --- | --- | --- |
| I1 | Token ausente/inválido → `403` (no `401`) | **Verificada** | `403` con cuerpo vacío |
| I2 | Denegación de `@PreAuthorize` → `400` «Access Denied» | **Verificada y luego superada** | En la 1.ª tanda: `400`. Desde el 14-12-2026: `403` «Acceso denegado» por el nuevo manejador (§6.3, §12.5) |
| I3 | `ADMINISTRADOR` puede usar clientes/facturas/pagos/formas de pago | **Verificada** | `200` en `/api/clientes?usuarioId=2` con token de admin |
| I4 | CORS rechaza `http://localhost:5173` | **Verificada y ya corregida** | Antes: preflight `403`. Tras la corrección: `200` + `Access-Control-Allow-Origin: http://localhost:5173` |
| I5 | Vite sirve en `5173` | Pendiente (no arrancado el frontend) | — |
| I6 | Fechas y timestamps en ISO local | **Verificada** | `"fechaEmision":"2026-12-14"`, `"fechaCreacion":"2026-12-14T00:46:11.301497"` (fracciones de segundo incluidas) |
| I7 | El correlativo puede colisionar en altas concurrentes | Pendiente | No provocado (requiere concurrencia) |
| I8 | `ivaTotal` puede arrastrar más de 2 decimales | **Verificada** | `POST`: `20.9979` / `120.9879`; `GET` posterior: `21.0` / `120.99` |
| I9 | Errores de tipo → `400` con formato por defecto de Spring Boot | **Verificada parcialmente y corregida** | Devuelve `ErrorResponse` (no el formato por defecto), con el mensaje de conversión y nombres de clase Java |
| I10 | Desactivar un usuario invalida sus tokens vigentes | **Verificada** | Token vigente → `403`; nuevo login → `401` |
| I11 | Ruta inexistente bajo `/api` → `403` (no `404`) | **Verificada** | `GET /api/datos-facturacion` y `POST /api/auth/logout` → `403` vacío |
| I12 | Los totales difieren entre la respuesta del `POST` y un `GET` | **Verificada** | Ver §7.1 punto 5 |
| I13 | Perfil y Datos de facturación son exclusivos del rol `USUARIO` | **Verificada** | `ADMINISTRADOR` → `403` «Acceso denegado» en ambos (§12.5 V2, V24) |
| I14 | `PUT /api/datos-facturacion` sustituye el registro completo | **Verificada** | Enviar solo `nombreComercial` deja el resto en `null` (§12.5 V12) |
| I15 | `PUT /api/perfil` ignora `login`, `rol` y `activo` | **Verificada** | Los valores enviados no cambian la respuesta (§12.5 V4) |
| I16 | El único `404` del flujo normal es «datos de facturación inexistentes» | **Verificada** | `GET /api/datos-facturacion` → `404` vacío (§12.5 V9) |
| I17 | Cambiar la contraseña no invalida los tokens ya emitidos | **Inferencia (alta)** | El filtro JWT recarga el usuario pero no comprueba la contraseña; los tokens siguen vigentes hasta `exp`. No probado |

---

## 10. Preguntas abiertas y huecos funcionales

1. **H10 «Perfil de usuario»**: **resuelta** el 14-12-2026. Contrato real en §5.8
   (`GET/PUT /api/perfil`, solo `USUARIO`). Pregunta residual: ¿debe el `ADMINISTRADOR` tener
   perfil propio? Hoy recibe `403` y su home (H2) no incluye esa opción.
2. **H11 «Datos de facturación»**: **resuelta** el 14-12-2026. Contrato real en §5.9. Pregunta
   residual: el `PUT` es sustitutivo y obliga a enviar el objeto completo; ¿se asume así en la
   UI o se pide al backend un `PATCH` parcial?
3. **H14/H15/H16** figuran como «Pendiente, Sprint 2» en `doc/historias.md`, pero el backend ya
   expone facturas y pagos. ¿Se consideran implementadas a efectos de la SPA?
4. **Número de factura**: el formato real es `EJERCICIO/NNNN` con contador global. ¿Se muestra
   tal cual (sin reformatear) y no se ofrece edición?
5. **Borrado de facturas**: no existe en la API (coherente con H14 «no se contempla»). ¿La UI
   debe ocultar la acción?
6. **Contraseña**: el alta de usuarios (H4) exige mínimo 6 caracteres y el cambio propio ya
   existe en `PUT /api/perfil` (§5.8). Sigue sin endpoint para que un administrador resetee la
   contraseña de otro usuario.
7. **Totales con más de 2 decimales**: el `POST`/`PUT` devuelve valores sin redondear.
   ¿El frontend redondea en presentación o recarga siempre el recurso tras guardar?
8. **Perfil `prod`**: usa MySQL con `ddl-auto=none` y exige `ADMIN_PASSWORD`. No hay
   información sobre despliegue; la SPA solo necesita la URL base.
9. **Datos de demostración**: los IDs (`user`=2, cliente 1, factura 1…) dependen de una base
   H2 recién creada. ¿Son estables en el entorno de prácticas?

---

## 11. Mapa de evidencia

| Afirmación | Archivo |
| --- | --- |
| Puerto, H2, JWT por defecto, CORS | `BE/src/main/resources/application.properties` |
| Versión Spring Boot 4.1.2, Java 17, JJWT 0.13.0 | `BE/pom.xml` |
| Rutas públicas, filtros, CORS, `STATELESS`, BCrypt | `BE/security/SecurityConfig.java` |
| Extracción del `Bearer`, recarga del usuario por petición | `BE/security/JwtAuthenticationFilter.java` |
| Firma/validación JWT, `sub` sin roles, expiración | `BE/security/JwtTokenProvider.java` |
| Carga de usuario activo y autoridad `ROLE_*` | `BE/security/CustomUserDetailsService.java` |
| `canAccess`, `canAccessCliente/Factura/FormaPago/Pago`, `isAdmin` | `BE/security/ResourceSecurityService.java` |
| Login, orden de actualización de `fechaUltimoAcceso` | `BE/controller/AuthController.java` |
| Endpoints y `@PreAuthorize` por método | `BE/controller/*.java` |
| Códigos y formatos de error | `BE/exception/GlobalExceptionHandler.java` |
| Campos, obligatoriedad y límites | `BE/dto/*.java` |
| Numeración de factura, totales, `generar-pagos`, `PUT` parcial | `BE/service/FacturaService.java` |
| Cálculo de vencimientos e importes de pago | `BE/service/PagoService.java` |
| `POST` fuerza `activo/activa=true`, borrado lógico | `BE/service/TipoIVAService.java`, `FormaPagoService.java` |
| Alta de usuario fuerza `USUARIO`; `PUT` solo `rol`/`activo` | `BE/service/UsuarioService.java` |
| Búsqueda por nombre/localidad insensible a mayúsculas | `BE/repository/ClienteRepository.java` |
| Enums y cálculo de importes de línea | `BE/model/Factura.java`, `LineaFactura.java`, `Pago.java`, `Usuario.java`, `DatosFacturacion.java` |
| Usuarios/datos de demostración | `BE/config/DataInitializer.java` |
| Administrador de producción | `BE/config/AdminInitializer.java` |
| Resumen funcional y decisiones de diseño | `BE/README.md` |
| Seguridad, roles, propiedad, limitaciones | `BE/README_security.md` |
| Guía para SPA (con errores señalados en §6.4) | `BE/doc/API_REST_SPA.md` |
| Curl de ejemplo y expectativas de `403` | `BE/doc/COMANDOS_CURL.md` |
| Peticiones ejecutables y IDs de demostración | `BE/doc/peticiones_rest.sh` |
| Historias de usuario (idénticas a `doc/historias.md`) | `BE/doc/historias.md` |
| Perfil propio: rutas, DTO y reglas | `BE/controller/PerfilController.java`, `BE/dto/PerfilUpdateDTO.java`, `BE/service/UsuarioService.java` |
| Datos de facturación: rutas, servicio y reglas | `BE/controller/DatosFacturacionController.java`, `BE/service/DatosFacturacionService.java` |
| Denegaciones de permisos como `403` | `BE/exception/GlobalExceptionHandler.java` |
| Pruebas de integración de H10 y H11 | `BE/src/test/java/es/uvigo/mei/facturaaas/PerfilYDatosFacturacionTests.java` |
| Reglas de perfil y datos de facturación en la documentación del backend | `BE/doc/COMANDOS_CURL.md` (sección «Perfil y datos de facturación»), `BE/doc/peticiones_rest.sh` |

---

## 12. Verificación en ejecución (14-12-2026)

**Método.** Copia del backend en `/tmp/opencode/be-verify` (el repositorio original no se ha
tocado), ejecutada con `mvn -o spring-boot:run --server.port=18080`, perfil de desarrollo
(H2 en memoria recreada por `DataInitializer`) y la corrección de CORS de §2.2. Tokens obtenidos
con los usuarios de demostración. Los datos de la base de prueba se han modificado durante las
comprobaciones (creación de facturas, borrado lógico de una forma de pago y del usuario `user`).

### 12.1 Matriz de respuestas observadas

> Resultados de la **primera tanda**, con el backend anterior a H10/H11. Las denegaciones de
> permisos de T6–T11 devolvían `400`; desde el cambio del 14-12-2026 devuelven `403` con cuerpo
> (§12.5, V19–V22).

| # | Petición | Resultado observado |
| --- | --- | --- |
| T1 | `GET /api/usuarios` sin token | `403`, cuerpo vacío |
| T2 | `GET /api/usuarios` con token inválido | `403`, cuerpo vacío |
| T3 | `POST /api/auth/login` correcto | `200` `{tipo:"Bearer", token, usuario{id,login,nombre,email,rol,activo,fechaCreacion,fechaUltimoAcceso}}` |
| T4 | `POST /api/auth/login` con contraseña incorrecta | `401` `{"status":401,"message":"Credenciales inválidas","timestamp":...}` |
| T5 | `POST /api/auth/login` con campos vacíos | `400` `{"login":"El login es obligatorio","password":"El password es obligatorio"}` |
| T6 | `GET /api/usuarios` con token de `USUARIO` | `400` `{"status":400,"message":"Access Denied",...}` |
| T7 | `GET /api/clientes?usuarioId=1` con token de `USUARIO` (id 2) | `400` «Access Denied» |
| T8 | `GET /api/clientes?usuarioId=2` con token de `ADMINISTRADOR` | `200` con el cliente del usuario 2 |
| T9 | `GET /api/clientes` sin `usuarioId`, token de admin | `400`, **cuerpo vacío** |
| T10 | `GET /api/clientes` sin `usuarioId`, token de `USUARIO` | `400` «Access Denied» (falla antes el `@PreAuthorize`) |
| T11 | `GET /api/tipos-iva` con token de `USUARIO` | `400` «Access Denied» |
| T12 | `GET /api/tipos-iva/activos` con token de `USUARIO` | `200` con los 4 tipos |
| T13 | `GET /api/facturas/999` con token de admin | `400` `{"status":400,"message":"Factura no encontrada",...}` |
| T14 | `PATCH /api/pagos/1/estado?estado=FOO` | `400` `ErrorResponse` con el mensaje de conversión y el nombre de la clase enum |
| T15 | `POST /api/clientes` sin `nombre`/`nif` y con email inválido | `400` `{"nif":"...","nombre":"...","email":"debe ser una dirección de correo electrónico con formato correcto"}` |
| T16 | `POST /api/clientes` con JSON mal formado | `400` `ErrorResponse` «JSON parse error: ...» |
| T17 | Preflight `OPTIONS` con `Origin: http://localhost:5173` | `200` + `Access-Control-Allow-Origin: http://localhost:5173`, `Allow-Credentials: true` |
| T18 | `POST /api/facturas` con `estado: "ANULADA"` | `201`, pero `estado: "EMITIDA"` y `numeroFactura: "2026/0002"` |
| T19 | `GET /api/datos-facturacion` (ruta inexistente en esa tanda) y `POST /api/auth/logout` | `403`, cuerpo vacío |
| T20 | Reutilizar token de un usuario recién desactivado | `403`; nuevo login → `401` |
| T21 | `POST /api/usuarios` con `"rol": "ADMINISTRADOR"` | `201` con `rol: "USUARIO"` |

### 12.2 Comprobaciones de negocio

| # | Comprobación | Resultado observado |
| --- | --- | --- |
| N1 | `POST /api/facturas/{id}/generar-pagos` | `200` sin cuerpo |
| N2 | Factura de `198.0` con forma de pago de 3 pagos y periodicidad 30 | 3 pagos de `66.0` con vencimientos `2026-02-10`, `2026-03-12`, `2026-04-11` |
| N3 | `PATCH` pago a `PAGADO` y vuelta a `PENDIENTE` | `fechaPago = 2026-12-14` en ambos casos (no se limpia) |
| N4 | Regenerar pagos tras marcar uno como `PAGADO` | Los 3 pagos se recrean (`PENDIENTE`, `fechaPago: null`) con nuevos IDs |
| N5 | `PUT` factura con `clienteId: 999` y `ejercicio: 1999` | Se conservan `clienteId: 1` y `ejercicio: 2026`; sí se aplican `estado`, `fechaEmision` y `formaPagoId` |
| N6 | `PUT` factura con nuevas líneas y forma de pago tras generar pagos | Los pagos existentes **no** se recalculan |
| N7 | Línea con `cantidad: 0` | Aceptada, `importeTotal: 0` |
| N8 | Línea `2 × 100` con 10 % de descuento e IVA 10 % | `importeTotal` línea `180`, `ivaTotal` factura `18.0` |
| N9 | `3 × 33,33` al 21 % | `POST`: `ivaTotal 20.9979`, `sumaTotal 120.9879`; `GET`: `21.0` y `120.99` |
| N10 | `DELETE /api/formas-pago/2` | `204`; después `activa: false` en el listado |
| N11 | `POST /api/usuarios` con `login` duplicado | `400` «El login ya existe» |
| N12 | `DELETE /api/usuarios/2` | `204`; el usuario queda inactivo y no puede autenticarse |

### 12.3 Formato de los datos observado

- Fechas: `"2026-02-10"` (LocalDate) y timestamps `"2026-12-14T00:46:11.301497"` (LocalDateTime,
  con microsegundos, sin zona horaria).
- Decimales: se serializan como **números JSON** (`190.0`, `39.9`, `229.9`), no como cadenas;
  los ceros finales pueden desaparecer.
- `tipo` aparece en la respuesta del login (`"tipo":"Bearer"`).
- Los mensajes de validación llegan en **español** (los anotados con `message`) y el de
  `@Email` con el texto localizado por defecto.
- Versiones observadas en el *classpath* de la copia en ejecución: Spring Boot `4.1.2`,
  Spring Framework `7.0.10`, Spring Security `7.1.2`, Hibernate `7.4.13`, Tomcat `11.0.27`,
  H2 `2.4.240`, JJWT `0.13.0`, Java `21` en la máquina de prueba (`pom.xml` fija Java `17`).

### 12.4 Qué **no** se ha verificado

- Comportamiento concurrente del correlativo de factura (I7).
- Respuestas `500` (no se han provocado).
- Permisos y flujo de un usuario `ADMINISTRADOR` recién creado por la API (no es posible: el
  alta fuerza `USUARIO`).
- Despliegue con perfil `prod` (MySQL, `ADMIN_PASSWORD`).
### 12.5 Segunda verificación: backend con H10 y H11 (14-12-2026)

**Método.** Copia nueva en `/tmp/opencode/be-verify2` del árbol actual (con los cambios de H10 y
H11 sin commitear), `mvn -o spring-boot:run --server.port=18080`, perfil de desarrollo, base H2
recreada. Tokens de `admin` y `user`. Las comprobaciones modifican datos de la base de prueba.

| # | Petición | Resultado observado |
| --- | --- | --- |
| V1 | `GET /api/perfil` (`USUARIO`) | `200` `UsuarioDTO` con `id`, `login`, `nombre`, `email`, `rol`, `activo`, `fechaCreacion`, `fechaUltimoAcceso`; sin `password` |
| V2 | `GET /api/perfil` (`ADMINISTRADOR`) | `403` `{"status":403,"message":"Acceso denegado",...}` |
| V3 | `GET /api/perfil` sin token | `403` vacío |
| V4 | `PUT /api/perfil` con `nombre`, `email`, `login:"admin"`, `rol:"ADMINISTRADOR"`, `activo:false` | `200`; cambian `nombre` y `email`; `login`, `rol` y `activo` intactos |
| V5 | `PUT /api/perfil` con `password` ≠ `repetirPassword` | `400` «Las contraseñas no coinciden» |
| V6 | `PUT /api/perfil` con `password` de 3 caracteres | `400` «El password debe tener al menos 6 caracteres» |
| V7 | `PUT /api/perfil` con el email de `admin` | `400` «El email ya existe» |
| V8 | `PUT /api/perfil` solo con `repetirPassword` | `400` «Las contraseñas no coinciden» |
| V9 | `GET /api/datos-facturacion` sin registro | `404` **vacío** |
| V10 | `PUT /api/datos-facturacion` mínimo (`nombreComercial`, `nif`, `localidad`, `tipo`, `tipoIVADefectoId`, `formaPagoDefectoId`) | `200`; crea el registro con `id: 1`, `usuarioId: 2` |
| V11 | `GET /api/datos-facturacion` tras crear | `200` con los datos guardados |
| V12 | `PUT /api/datos-facturacion` con solo `nombreComercial` | `200`; `nif`, `localidad`, `tipo`, `tipoIVADefectoId` y `formaPagoDefectoId` pasan a `null` |
| V13 | `PUT /api/datos-facturacion` con `usuarioId: 1` | `400` «Los datos de facturación no pertenecen al usuario» |
| V14 | `PUT /api/datos-facturacion` con `formaPagoDefectoId: 999` | `400` «Forma de pago no encontrada para el usuario» |
| V15 | `PUT /api/datos-facturacion` con `tipoIVADefectoId: 999` | `400` «Tipo de IVA no encontrado» |
| V16 | `PUT /api/datos-facturacion` con `tipo: "INVALIDO"` / `emailContacto: "invalido"` | `400` `ErrorResponse` de deserialización / `400` mapa de campos |
| V17 | `POST /api/datos-facturacion` | `403` vacío (método no soportado) |
| V18 | `DELETE /api/perfil` | `403` vacío (método no soportado) |
| V19 | `USUARIO` → `GET /api/usuarios` | `403` `{"message":"Acceso denegado"}` |
| V20 | `USUARIO` → `GET /api/clientes?usuarioId=1` | `403` «Acceso denegado» |
| V21 | `USUARIO` → `GET /api/clientes` sin `usuarioId` | `403` «Acceso denegado» |
| V22 | `USUARIO` → `GET /api/tipos-iva` | `403` «Acceso denegado» |
| V23 | `ADMINISTRADOR` → `GET /api/clientes?usuarioId=2` | `200` (sigue teniendo acceso a clientes) |
| V24 | `ADMINISTRADOR` → `GET /api/datos-facturacion` | `403` «Acceso denegado» |
| V25 | Cambio de contraseña real | `PUT 200`; login con la nueva `200`; login con la anterior `401` |

**Nota de compatibilidad:** V19–V22 sustituyen a T6–T11 de §12.1. El código de esas denegaciones
cambió de `400` a `403` y el mensaje de `"Access Denied"` a `"Acceso denegado"`. Cualquier
cliente que cierre sesión con cualquier `403` debe revisarse (§6.3).

**No verificado en esta tanda:** invalidación de tokens al cambiar la contraseña (I17), perfil de
un administrador (no existe) y comportamiento con datos de facturación de otro usuario mediante
dos sesiones simultáneas (solo se comprobó con la prueba de integración del backend).

## 13. Historial de cambios del contrato

| Fecha | Cambio | Efecto |
| --- | --- | --- |
| 14-12-2026 | Corrección de `cors.allowed-origins` (se eliminó un `%` final) | El preflight desde `http://localhost:5173` pasa de `403` a `200` (§2.2) |
| 14-12-2026 | Nuevos endpoints `GET/PUT /api/perfil` (H10) | Contrato en §5.8; exclusivo de `USUARIO` |
| 14-12-2026 | Nuevos endpoints `GET/PUT /api/datos-facturacion` (H11) | Contrato en §5.9; `PUT` sustitutivo; `404` si aún no hay datos |
| 14-12-2026 | `GlobalExceptionHandler` maneja `AccessDeniedException` | Las denegaciones pasan de `400` «Access Denied» a `403` «Acceso denegado»; afecta a clientes que cierran sesión con cualquier `403` (§6.3) |

La antigua sección «Contrato asumido» se ha eliminado: sus dos hipótesis quedaron verificadas
contra el backend real (§12.5). Las preguntas residuales están en §10.

---

*Documento basado en inspección estática del backend y en dos verificaciones contra copias en
ejecución (§12.1–§12.4 y §12.5). No se ha modificado ningún archivo del repositorio del backend.
Los puntos de §12.4 y la inferencia I17 siguen sin comprobar.*
