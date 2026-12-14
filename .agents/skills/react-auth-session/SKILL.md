---
name: react-auth-session
description: Implementa y revisa la autenticación JWT de una SPA React: AuthContext/AuthProvider, useAuth, persistencia de sesión, integración con el cliente Axios, ProtectedRoute (con roles opcionales) y logout. Úsala al tocar login, sesión o protección de rutas.
---

# React auth session

## Fuentes
`AGENTS.md` (autenticación y enrutado), el contrato de login del backend (documento, código o servicio de auth existente) y el código actual: `AuthContext`, `ProtectedRoute`, cliente Axios, `LoginPage`. Si falta el contrato, usa `react-project-discovery`.

## Contrato que hay que confirmar (no suponer)
- Endpoint y body del login (nombres de campos: `login`/`username`/`email`, `password`).
- Forma de la respuesta (p. ej. `{ token, usuario }`) y campos del usuario (`id`, nombre, rol...).
- Cabecera esperada (normalmente `Authorization: Bearer <token>`) y caducidad del token.
- Existencia (o no) de refresh token y de endpoint de logout. Si no existen, **no los inventes**: el logout es limpiar estado local.
- Roles posibles, si los hay.

## Arquitectura
1. El servicio de autenticación (en la capa de datos) solo hace la petición de login.
2. `AuthProvider`:
   - Estado: `user`, `accessToken`, `loading` (true hasta restaurar sesión) e `isAuthenticated = !!accessToken && !!user`.
   - `login(...)`: llama al servicio, guarda estado y persiste, devuelve el usuario (la página redirige).
   - `logout()`: limpia estado y almacenamiento.
   - `useEffect` de arranque: restaura la sesión guardada; si el JSON está corrupto, limpia.
   - `useEffect` de integración: registra en el cliente Axios `getAccessToken` y el manejador de `401` (→ `logout`).
3. `useAuth()` es `useContext(AuthContext)` y lanza error fuera del provider (`App` envuelve el router con `<AuthProvider>`). Es la única vía de acceso a la sesión y evita *prop drilling*.
4. `ProtectedRoute({ children, requiredRole? })`:
   - `loading` → indicador (evita redirigir antes de restaurar la sesión).
   - sin sesión → `<Navigate to="/login" state={{ from: location }} replace />`.
   - rol distinto del requerido (si hay roles) → redirige al home de su rol.
5. `LoginPage`: tras `login`, navega al home (del rol, si hay roles) o a la ruta protegida de la que venía (`location.state.from`) si es compatible; si ya hay sesión al entrar en `/login`, redirige con `navigate` dentro de un `useEffect` (efecto secundario). Muestra error de credenciales sin revelar cuál campo falló.
6. Logout («Desconectar» en el layout): `logout()` limpia estado y almacenamiento; sin sesión, `ProtectedRoute` redirige a `/login`. Es también lo que ejecuta el interceptor ante un `401`.

## Flujos
```
LOGIN      credenciales → login() → authService → { token, usuario }
           → estado (+ persistencia) → cliente Axios usa el token → redirección
PETICIÓN   página → hook → servicio → axiosClient (+ Authorization: Bearer) → backend
           → hook actualiza data/loading/error → página
LOGOUT     logout() → user=null, accessToken=null, almacenamiento limpio → /login
```

## Reglas de seguridad
- Persistencia simple y explícita en `localStorage` (token y usuario): es accesible desde JavaScript; no guardes contraseñas ni más datos. Si se propone otra opción (cookie HttpOnly, solo memoria), justifícala y revisa `withCredentials`, CORS y CSRF.
- No registrar token ni contraseña; no ponerlos en URLs.
- No secretos en variables `VITE_*`; no credenciales de prueba en el código.
- La protección de rutas es solo experiencia de usuario; el backend decide con 401/403.
- Un `401` de cualquier petición acaba en logout y vuelta a `/login` (vía interceptor); no duplicar esa lógica en páginas.
- Un `403` no es logout: informar de falta de permisos.

## Checklist de revisión
- [ ] Ninguna página/componente importa el servicio de auth ni toca el almacenamiento.
- [ ] `useAuth` es lo único que consumen páginas y hooks.
- [ ] El interceptor recibe token y manejador de 401 por inyección.
- [ ] Las rutas protegidas usan `ProtectedRoute` (con rol requerido si hay roles).
- [ ] `loading` inicial evita parpadeos y redirecciones erróneas.
- [ ] «Desconectar» llama a `logout` y vuelve a `/login`.
- [ ] Lint y build correctos.
