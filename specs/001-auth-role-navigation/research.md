# Research: Autenticación y navegación por rol

**Feature**: `001-auth-role-navigation` | **Fecha**: 2026-12-14 | **Fase**: 0

Decisiones técnicas que resuelven los huecos del contexto. Cada una indica la alternativa
descartada y el motivo, para que se pueda revisar sin reconstruir el razonamiento.

---

## R1. Lenguaje: TypeScript estricto con migración incremental

**Decision**: migrar la SPA a TypeScript (`strict: true`, `noUnusedLocals`, `noUnusedParameters`,
`noFallthroughCasesInSwitch`) y renombrar los ficheros de arranque (`main.jsx`, `App.jsx`) a
`.tsx`. El código nuevo se escribe directamente en TS.

**Rationale**: el Principio IV de la constitución prohíbe `any` y exige tipos explícitos en la
frontera del contrato. El andamiaje actual es JavaScript y una reescritura masiva no está pedida;
la migración se limita a los ficheros que esta funcionalidad toca.

**Alternatives considered**:
- Mantener JavaScript con JSDoc: descartado, incumple el Principio IV y no valida los DTO.
- Reconvertir todo el proyecto a la vez: descartado por riesgo y por coste sin valor inmediato.

---

## R2. Persistencia de la sesión: `sessionStorage`

**Decision**: guardar `{ accessToken, usuario }` en `sessionStorage` bajo la clave
`facturaaas.sesion`.

**Rationale**: la aclaración del 2026-12-14 fija la vida de la sesión en la pestaña: sobrevive a
la recarga y se descarta al cerrar la pestaña o el navegador. `sessionStorage` es exactamente ese
ciclo de vida, es síncrono (permite restaurar sin parpadeo) y no se comparte entre pestañas.

**Alternatives considered**:
- `localStorage`: sobrevive al cierre del navegador y se comparte entre pestañas; contradice la
  decisión y amplía la exposición del token (24 h, sin revocación).
- Solo memoria: incumple FR-014 y SC-004 (la sesión debe sobrevivir a la recarga).
- Cookie `HttpOnly`: exigiría que el backend la emitiera; no lo hace, y añadiría CSRF y
  `withCredentials` sin contrapartida.

**Nota de seguridad**: `sessionStorage` es accesible desde JavaScript, igual que `localStorage`.
Se acepta porque el token es de corta vida relativa, no hay datos sensibles adicionales y no se
guarda contraseña. Queda registrado como riesgo asumido en `contracts/session.md`.

---

## R3. Cliente HTTP único con inyección de token y de manejador de sesión

**Decision**: una instancia Axios en `src/api/axiosClient.ts` con `baseURL` desde
`VITE_API_URL` (valor por defecto `http://localhost:8080`), `timeout: 10000` y cabecera JSON.
Dos funciones de inyección: `setGetAccessToken(fn)` y `setOnSessionInvalid(fn)`, registradas por
`AuthProvider`. El interceptor de petición añade `Authorization: Bearer <token>` si existe. El de
respuesta, ante `403`, invoca `onSessionInvalid` y **siempre** rechaza la promesa.

**Rationale**: la capa `api/` no puede importar el contexto sin acoplarse a React; la inyección
mantiene el flujo `pages → hooks → services → axiosClient` y permite probar el cliente sin
montar la aplicación. el `403` es la señal verificada de sesión no válida.

**Alternatives considered**:
- Pasar el token por parámetro en cada servicio: repetitivo y fácil de olvidar.
- Importar `AuthContext` desde `api/`: acopla la capa de datos a React y rompe la regla de
  dependencias de la constitución (Principio III).

---

## R4. Mapa de errores basado en el contrato verificado (403 ≠ 401)

**Decision**: el interceptor trata `403` como «sesión no válida»; la traducción de errores
distingue:

| Situación real | Traducción |
| --- | --- |
| Sin respuesta HTTP | `network`: «No se pudo conectar con el servidor» |
| `401` en el login | `credentials`: mensaje único de acceso no válido |
| `400` con mapa de campos | `validation`: mensajes por campo (no debería ocurrir: se valida antes) |
| `400` con `message` (incluido «Access Denied») | `permissions` / `business`, no cierra sesión |
| `403` | sesión no válida: la gestiona el interceptor (logout + aviso) |
| `5xx` | `server`: mensaje genérico con reintento |

**Rationale**: el contrato verificado (`doc/backend-context.md` §6.2, §6.3, §12) demuestra que
`401` solo aparece en el login y que el `403` es la señal de token ausente, inválido o caducado;
las denegaciones de permisos llegan como `400` con `message: "Access Denied"`. Aplicar la regla
genérica «401 → logout» dejaría la sesión caducada sin cerrar.

**Alternatives considered**:
- Regla estándar 401→logout / 403→permisos: descartada por contradecir el backend real.
- Cerrar sesión también con `400 Access Denied`: descartada, expulsaría a un usuario legítimo
  que simplemente pide un recurso ajeno.

**Riesgo asumido**: una ruta inexistente bajo `/api` también devuelve `403`, así que un error de
programación en una URL provocaría un cierre de sesión. Se mitiga manteniendo las rutas
exclusivamente en la capa `api/` y verificándolas contra el contrato.

---

## R5. Enrutado declarativo con React Router 7 y guardas por rol

**Decision**: `AppRouter` declara las rutas con `<BrowserRouter>`, `<Routes>` y `<Route>`;
layout principal con `<Outlet />`; `ProtectedRoute` como guarda. Rutas:

| Ruta | Acceso | Pantalla |
| --- | --- | --- |
| `/` | pública | redirección: sesión → home del rol; sin sesión → `/login` |
| `/login` | pública | `LoginPage` (con sesión → home del rol) |
| `/admin` | `ADMINISTRADOR` | `MainLayout` + `AdminHomePage` |
| `/admin/usuarios`, `/admin/tipos-iva`, `/admin/formas-pago` | `ADMINISTRADOR` | `SectionUnavailablePage` |
| `/usuario` | `USUARIO` | `MainLayout` + `UserHomePage` |
| `/usuario/perfil`, `/usuario/datos-facturacion`, `/usuario/clientes`, `/usuario/facturas`, `/usuario/pagos` | `USUARIO` | `SectionUnavailablePage` |
| `*` | pública | `NotFoundPage` |

**Rationale**: el modo declarativo es el que describe `AGENTS.md`, es el más legible para quien
empieza y no necesita loaders ni APIs de datos. Las rutas anidadas permiten compartir layout y
menú sin duplicar cabecera.

**Alternatives considered**:
- `createBrowserRouter` con objetos de ruta: más potente, pero innecesario para 13 rutas y añade
  una capa que el equipo no usa todavía.
- Rutas separadas por rol en ficheros distintos: duplicaría el layout.

---

## R6. Estado de sesión: Context + `useAuth`, sin librerías

**Decision**: `AuthContext` expone `usuario`, `accessToken`, `isAuthenticated` (derivado),
`login` y `logout`. La sesión se restaura de forma **síncrona** en el inicializador de `useState`
(lectura de `sessionStorage` con `try/catch`). No se añade un estado `loading`.

**Rationale**: con `sessionStorage` no hay restauración asíncrona, así que un `loading` solo
produciría un fotograma de espera sin trabajo detrás. El `try/catch` cubre el modo privado y el
JSON corrupto: se trata como «sin sesión» y se limpia la clave.

**Desviación consciente**: `AGENTS.md` propone `loading` para la restauración inicial. Se omite
porque presupone almacenamiento asíncrono; si más adelante se valida el token contra el backend,
se reintroduce. Queda anotado en `plan.md`.

**Alternatives considered**:
- `loading` artificial: parpadeo sin beneficio.
- Zustand/Redux: prohibido por la constitución sin justificación; el estado es mínimo.

---

## R7. UI: solo PrimeReact 10.9.9 instalado; CSS propio

**Decision**: usar `InputText`, `Password`, `Button`, `Tag`, `Card`, `Message`,
`ProgressSpinner` y `Toast` de PrimeReact, con el tema
`primereact/resources/themes/lara-light-blue/theme.css` y `primereact/resources/primereact.min.css`
importados en `main.tsx`. La maqueta y el menú lateral se resuelven con CSS propio y `NavLink`.

**Rationale**: PrimeFlex y PrimeIcons **no están instalados** (comprobado en `node_modules`), así
que no se pueden usar sus clases ni iconos. Los componentes citados existen en la versión
instalada y sus props (`invalid`, `feedback`, `toggleMask`, `loading`) se han verificado en los
`.d.ts` del paquete. El proyecto no requiere un sistema de utilidades para dos pantallas.

**Alternatives considered**:
- Instalar PrimeFlex y PrimeIcons: dependencias nuevas no autorizadas.
- Menú con `Menubar`: pensado para barras horizontales; para navegación lateral `Menu` o una
  lista de `NavLink` es más accesible y más simple. Se elige `NavLink` con `aria-current`.

---

## R8. Formularios manuales

**Decision**: `LoginPage` usa `useState` para `login`, `password`, `errors` y `submitting`, un
único `handleChange` por `name` y una función `validate()` explícita que se ejecuta antes del
envío.

**Rationale**: regla de la constitución y de `AGENTS.md`; dos campos no justifican una librería.

**Alternatives considered**: Formik o React Hook Form: prohibidos sin justificación.

---

## R9. Pruebas: Vitest + Testing Library (pendiente de aprobación)

**Decision**: proponer `vitest`, `@testing-library/react`, `@testing-library/jest-dom` y `jsdom`
como **dependencias de desarrollo**, con `environment: 'jsdom'`. Cobertura mínima:

- `apiErrors`: los nueve casos del mapa de errores, incluidos los campos del `400` (R4).
- `AuthProvider`: restauración desde `sessionStorage`, JSON corrupto, login y logout.
- `ProtectedRoute`: sin sesión, rol correcto y rol incorrecto.
- `LoginPage`: validación de campos vacíos, estado de carga, mensaje de credenciales y
  navegación al home (servicio simulado).

**Rationale**: el Principio VI exige probar servicios con mocks y la interfaz por comportamiento
observable. Sin un ejecutor de pruebas no se puede cumplir; Vitest es el compañero natural de
Vite y no añade runtime a la aplicación.

**Pendiente de aprobación**: el usuario pidió no añadir librerías no autorizadas. Estas son de
desarrollo, no de aplicación, pero requieren confirmación explícita. Si se rechazan, la
alternativa es verificación manual de `quickstart.md` y asumir el incumplimiento del
Principio VI, que debe registrarse como excepción.

**Alternatives considered**: `node:test` + `react-dom/server`: sin DOM no se pueden probar
estados ni interacción, y habría que escribir aserciones sobre HTML a mano.

---

## R10. Modelo único de navegación para menú y rutas

**Decision**: `router/navigation.ts` declara las secciones por rol (id, etiqueta, ruta) y tanto
el menú como las rutas se generan desde ahí.

**Rationale**: evita que el menú y las rutas se desincronicen (una opción que lleva a un 404) y
concentra en un fichero la trazabilidad con H2 y H9.

**Alternatives considered**: declarar el menú en el layout y las rutas en el router por
separado: dos listas que hay que mantener en paralelo.

---

## R11. Herramientas de lint para TypeScript (pendiente de aprobación)

**Decision**: añadir `typescript` (obligado por la constitución) y `typescript-eslint` (necesario
para que ESLint entienda `.ts`/`.tsx`), actualizando `eslint.config.js` con los ficheros
`**/*.{ts,tsx}` y los globals de navegador.

**Rationale**: la configuración actual solo cubre `js`/`jsx`; sin el parser de TS, `npm run lint`
ignoraría el código nuevo o fallaría.

**Alternatives considered**: dejar el lint solo para JavaScript: el código nuevo quedaría sin
analizar.

---

## R12. Traducción de errores en `AuthProvider`, no en la página

**Decision**: `authService` propaga el error original; `AuthProvider.login()` lo convierte con
`toApiError` en un `ApiError` (`kind` + `message`) y lo relanza. `LoginPage` captura, pinta
`error.message` y decide el detalle visual, pero no importa nada de `src/api/`.

**Rationale**: había tres artefactos con dos diseños distintos (contrato decía `AuthProvider`, el
plan y las tareas decían la página). Traducir en el contexto deja un único punto que probar,
mantiene las páginas sin dependencias de transporte —coherente con el Principio III y con el flujo
`pages → context → api`— y permite que cualquier pantalla futura reciba el mismo `ApiError`.

**Alternatives considered**:
- Traducir en cada página: repetiría el mapa de errores en cada formulario y obligaría a importar
  `api/apiErrors` desde `pages/`, justo lo que la arquitectura evita.
- Devolver un resultado en lugar de lanzar: obliga a comprobar un campo extra en cada llamada para
  un caso que es excepcional.

**Nota**: `ApiErrorKind` incluye `business` para el `400` con `message` que no es denegación de
permisos; la unión y el mapa quedan alineados (ver `data-model.md`).

---

## Resumen de huecos resueltos

| Hueco | Resolución |
| --- | --- |
| Lenguaje | TypeScript estricto, migración incremental (R1) |
| Persistencia | `sessionStorage` por pestaña (R2) |
| Manejo de sesión inválida | Interceptor con `403` (R3, R4) |
| Rutas y guardas | React Router 7 declarativo + `ProtectedRoute` (R5) |
| Estado | Context + `useAuth`, sin `loading` (R6) |
| UI | PrimeReact instalado + CSS propio, sin PrimeFlex (R7) |
| Traducción de errores | En `AuthProvider`, páginas sin dependencias de `api/` (R12) |
| Secciones pendientes | Pantalla con aviso para todas (FR-018) |
| Pruebas | Vitest + Testing Library (pendiente) (R9) |
| Herramientas de lint | `typescript-eslint` (pendiente) (R11) |
