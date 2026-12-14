# Contrato: sesión del cliente y manejo de rechazo

**Feature**: `001-auth-role-navigation` | **Fase**: 1

Define cómo se guarda la sesión, cómo se restaura y qué ocurre cuando el backend la rechaza.
Complementa `contracts/auth-service.md` y justifica las decisiones R2, R3 y R4 de `research.md`.

---

## 1. Almacenamiento

| Aspecto | Valor |
| --- | --- |
| Mecanismo | `sessionStorage` del navegador |
| Clave | `facturaaas.sesion` |
| Contenido | `{ "accessToken": string, "usuario": Usuario }` |
| Escritura | Al completar un login correcto con rol válido |
| Lectura | Una vez al montar `AuthProvider` |
| Borrado | «Desconectar», `403` **vacío** del backend, JSON inválido y cierre de pestaña (implícito) |

**Justificación**: la aclaración del 2026-12-14 fija la sesión a la pestaña (sobrevive a la
recarga, muere al cerrar). `sessionStorage` es el único almacenamiento del navegador con ese
ciclo de vida exacto y es síncrono, lo que permite restaurar sin estado de carga.

**Riesgo asumido**: `sessionStorage` es accesible desde JavaScript, por lo que un XSS podría leer
el token. Se acepta porque el backend no ofrece cookies `HttpOnly`, no hay datos sensibles
adicionales en el almacenamiento y la alternativa (memoria) incumple FR-014. Mitigaciones: no
insertar HTML no confiable, no registrar el token y no ampliar el contenido guardado.

---

## 2. Restauración

```
montar AuthProvider
  ├── leer sessionStorage['facturaaas.sesion']
  ├── JSON inválido, clave ausente o campos obligatorios ausentes
  │     └── eliminar la clave y arrancar sin sesión
  ├── rol fuera de {ADMINISTRADOR, USUARIO}
  │     └── eliminar la clave y arrancar sin sesión (FR-022)
  └── válido
        └── estado inicial: sesión activa (sin parpadeo, sin loading)
```

No se valida el token contra el backend al arrancar: el cliente no lo interpreta (FR-021) y la
primera petición real confirmará o rechazará la sesión.

---

## 3. Inyección en el cliente HTTP

`AuthProvider` registra una sola vez, en un efecto:

| Función | Comportamiento |
| --- | --- |
| `setGetAccessToken(() => accessToken)` | El interceptor de petición añade `Authorization: Bearer <token>` si el valor no está vacío |
| `setOnSessionInvalid(() => logout())` | El interceptor invoca el cierre **solo** con `403` vacío; un `403` con cuerpo es permisos |

El interceptor **siempre** hace `Promise.reject(error)` después de notificar; no transforma el
error en un éxito ni lo silencia.

---

## 4. Señales de sesión y su significado (verificado)

| Señal | Significado real | Acción del cliente |
| --- | --- | --- |
| `403` **vacío** | Token ausente, inválido, caducado o usuario desactivado; también ruta o método inexistente | Cerrar sesión y volver a `/login` con el aviso de caducidad |
| `403` **con `{status,message,timestamp}`** | Sin permisos para ese recurso | Informar; **no** cerrar sesión |
| `401` | Credenciales incorrectas **en el login** | Mostrar mensaje de acceso no válido |
| `400` con `message: "Access Denied"` | Formato antiguo de las denegaciones, ya no se emite | Tratar como permisos si apareciera |
| `400` con mapa de campos | Validación | Mostrar por campo |
| `404` | «Datos de facturación aún no creados» | Tratar como «sin datos», no como error |
| `405`/ruta inexistente | Se manifiesta como `403` vacío | Revisar la ruta en desarrollo |

Evidencia: `doc/backend-context.md` §6.2, §6.3, §6.5 y §12.1.

El aviso de sesión rechazada es, literalmente, «Tu sesión ha caducado. Vuelve a identificarte.»
(FR-016).

**Riesgo asumido**: como una ruta inexistente o un método no soportado bajo `/api` devuelve
`403` **vacío**, un error de programación en una URL provocaría el cierre de sesión. Mitigación:
las rutas viven solo en `src/api/` y se contrastan con el contrato.

---

## 5. Cierre de sesión

```
logout()
  ├── eliminar sessionStorage['facturaaas.sesion']
  ├── accessToken = '', usuario = null
  └── la guarda de rutas redirige a /login
```

- **Sin llamada al backend**: no existe operación de cierre (SC-006).
- Idempotente: repetirlo no produce error (escenario 7 de US4).
- El aviso de «sesión no válida» se muestra una sola vez por rechazo, no en cada reintento.

---

## 6. Invariantes comprobables

1. Nunca hay sesión sin `accessToken` y `usuario`.
2. El almacenamiento no contiene contraseñas ni el objeto de respuesta completo.
3. Ninguna página ni componente importa `axiosClient` ni conoce la clave de almacenamiento.
4. Tras un `403` **vacío**, el almacenamiento queda vacío.
5. Tras cerrar el navegador, la clave ya no existe al volver a abrir.
6. Con sesión activa, `/login` no muestra el formulario: redirige al home del rol (FR-023).
7. Un `403` **con cuerpo** (permisos) no borra el almacenamiento ni cambia el estado de sesión.

---

## 7. Trazabilidad

| Requisito | Punto |
| --- | --- |
| FR-013, FR-014 | Restauración y vida de la sesión |
| FR-015 | Cierre sin backend |
| FR-016 | Reacción al `403` |
| FR-017 | Estado accesible por `useAuth` |
| FR-021 | Token opaco |
| SC-005, SC-006, SC-009 | Invariantes 4 y 5 |
