# Contrato: servicio de autenticación

**Feature**: `001-auth-role-navigation` | **Fase**: 1 | **Tipo**: contrato de la capa `api/`
frente a un backend externo inmutable.

Todo lo que sigue procede del contrato verificado en `doc/backend-context.md` §3, §6 y §12. No se
documenta ninguna operación que el backend no ofrezca.

---

## Interfaz del servicio

```ts
// src/api/authService.ts
import type { AuthResponse, LoginRequest } from './types';

/** Autentica contra el backend y devuelve la credencial y los datos del usuario. */
export async function login(credenciales: LoginRequest): Promise<AuthResponse>;
```

- Devuelve `response.data`; nunca expone `AxiosResponse`.
- No captura errores: los propaga como `AxiosError` para que `AuthProvider` los traduzca a
  `ApiError` y los relance (R12). La página solo consume `kind` y `message`.
- No guarda nada: la persistencia es responsabilidad del contexto (R2).

---

## Operación única

### `POST /api/auth/login`

| Aspecto | Valor | Evidencia |
| --- | --- | --- |
| Autenticación | Pública (sin `Authorization`) | `BE/security/SecurityConfig.java`, §5.1 |
| Cuerpo | `{ "login": string, "password": string }` | `BE/dto/LoginDTO.java`, §3.1 |
| Respuesta `200` | `{ "token": string, "tipo": "Bearer", "usuario": Usuario }` | `BE/dto/AuthResponseDTO.java`, §12.3 |
| Tiempo de espera | 10 s en el cliente | R3 |

Ejemplo de respuesta verificada (datos recortados):

```json
{
  "tipo": "Bearer",
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "usuario": {
    "id": 2,
    "login": "user",
    "nombre": "Usuario Demo",
    "email": "user@facturaaas.com",
    "rol": "USUARIO",
    "activo": true,
    "fechaCreacion": "2026-12-14T00:46:11.427222",
    "fechaUltimoAcceso": null
  }
}
```

---

## Respuestas y traducción en el cliente

| Código | Cuerpo real | Se muestra | Efecto |
| --- | --- | --- | --- |
| `200` | `AuthResponse` | — | Sesión creada y navegación (FR-004) |
| `400` | mapa `{ "campo": "mensaje" }` | Mensajes por campo | No se envía si el formulario está vacío (FR-002) |
| `401` | `{ status, message: "Credenciales inválidas", timestamp }` | Mensaje único de acceso no válido (FR-006) | Sin sesión |
| `403` | Cuerpo vacío | — | No aplica al login: el interceptor lo trataría como sesión inválida |
| `5xx` | — | Mensaje genérico de servidor | Reintento |
| Sin respuesta | — | Mensaje de conexión | Reintento |

Notas verificadas que condicionan el comportamiento:

1. Login inexistente, contraseña incorrecta y usuario desactivado devuelven **el mismo** `401`
   con el mismo mensaje (§12, T4 y T20). La interfaz no debe intentar distinguirlos.
2. El mensaje del backend no se muestra tal cual: se usa el texto propio de la interfaz. El
   mensaje del `400` de validación sí puede mostrarse por campo, porque es texto de negocio.
3. No existe endpoint de perfil, ni de renovación, ni de cierre de sesión: no se invocan.

---

## Prohibiciones explícitas

- No inventar `claims` del token, su caducidad ni su algoritmo: el cliente lo trata como opaco
  (FR-021).
- No añadir `refresh`, `logout` remoto, `GET /me` ni `register`.
- No enviar el token en la URL ni registrarlo en consola.
- No codificar credenciales de demostración en el código.

---

## Trazabilidad

| Requisito | Punto del contrato |
| --- | --- |
| FR-003, FR-004 | Operación única y respuesta `200` |
| FR-005, FR-006 | `401` único e indistinguible |
| FR-007 | Distinción `401` / sin respuesta / `5xx` |
| FR-019, FR-021 | Prohibiciones |
| SC-006 | Ausencia de operación de cierre |
