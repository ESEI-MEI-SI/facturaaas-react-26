# Implementation Plan: Autenticación y navegación por rol

**Branch**: `001-auth-role-navigation` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-auth-role-navigation/spec.md`

## Summary

Acceso con login y contraseña contra el endpoint público verificado (`POST /api/auth/login`),
sesión en memoria y `sessionStorage` por pestaña, y navegación diferenciada por rol con un layout
común: `/admin` para `ADMINISTRADOR` (Usuarios, Tipos de IVA, Formas de Pago) y `/usuario` para
`USUARIO` (Perfil, Datos de Facturación, Clientes, Facturas, Pagos), ambos con «Desconectar».
La cabecera identifica a la persona con su nombre y su rol. El cliente trata el token como opaco,
no renueva ni cierra sesión en el servidor (no existen), y considera el `403` como la única señal
de sesión no válida; en ese caso vuelve al acceso con el aviso «Tu sesión ha caducado. Vuelve a
identificarte.». Si alguien con sesión activa abre `/login`, se le redirige a su home. Las ocho
secciones de menú aún sin backend muestran una pantalla con el título y el aviso de no
disponible.

Enfoque técnico: React 19 + TypeScript estricto + React Router 7 declarativo + una instancia
Axios con interceptores inyectados + PrimeReact 10.9.9 (sin PrimeFlex ni PrimeIcons, no
instalados). Sin dependencias de aplicación nuevas.

## Technical Context

**Language/Version**: TypeScript 5 (modo `strict`), React 19.3.1, Vite 8.4.

**Primary Dependencies**: `react`, `react-dom`, `react-router-dom` 7.18.7, `axios` 1.22,
`primereact` 10.9.9. Ninguna dependencia de aplicación nueva.

**Storage**: `sessionStorage`, clave `facturaaas.sesion` (`{ accessToken, usuario }`). Sesión por
pestaña, justificada en R2 y `contracts/session.md`.

**Testing**: Vitest + `@testing-library/react` + `jsdom` como dependencias de desarrollo
(**pendiente de aprobación**, R9). Sin ellas no se puede cumplir el Principio VI.

**Target Platform**: navegador de escritorio moderno; servidor de desarrollo Vite en el puerto
5173, que el backend ya permite por CORS.

**Project Type**: SPA de una sola aplicación (`src/` único), backend externo.

**Performance Goals**: SC-001, acceso completo en menos de 30 s sin ayuda; sin otros objetivos
medibles en esta funcionalidad.

**Constraints**: token opaco (sin decodificar, sin caducidad calculada, sin refresh); cierre de
sesión solo local; `403` = sesión no válida; `400 Access Denied` = permisos; `401` solo en el
login; sin paginación ni listados en este corte.

**Scale/Scope**: 2 roles, 1 endpoint consumido, 13 rutas (incluidas `/`, `/login` y comodín),
~20 ficheros de código, 2 pantallas funcionales y 1 pantalla reutilizable para las 8 secciones sin
backend.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Resultado | Cómo lo cumple el plan |
| --- | --- | --- |
| I. Backend externo e inmutable | PASS | Se consume solo `POST /api/auth/login`, verificado en `doc/backend-context.md` §3 y §12. No se modifica el backend ni se inventan operaciones |
| II. Trazabilidad H1–H16 | PASS | Cada requisito conserva su historia y el plan la propaga a ruta, fichero y prueba (ver «Trazabilidad») |
| III. Separación de capas | PASS | `api/` es el único lugar con Axios y URLs; páginas y componentes no los conocen; el layout no accede a datos |
| IV. Tipado y estados completos | PASS | TS `strict` sin `any`; login con carga, error y éxito; secciones sin datos con aviso explícito (estado «no disponible»); vacío no aplica a formularios |
| V. Sesión JWT justificada | PASS | `sessionStorage` justificado; token opaco; sin refresh ni logout remoto; `403` mapeado; sin secretos en `VITE_*` |
| VI. Accesibilidad, pruebas, simplicidad | PASS | Accesibilidad y simplicidad cubiertas; herramientas de prueba aprobadas (D1) y pruebas escritas |

No hay violaciones que justificar. Resultado: **PASS**.

## Project Structure

### Documentation (this feature)

```text
specs/001-auth-role-navigation/
├── plan.md              # Este fichero
├── research.md          # Fase 0: decisiones y alternativas
├── data-model.md        # Fase 1: entidades, tipos y transiciones
├── quickstart.md        # Fase 1: guía de validación
├── contracts/
│   ├── auth-service.md  # Contrato de la capa api/ frente al backend
│   └── session.md       # Persistencia y manejo del rechazo de sesión
├── checklists/
│   └── requirements.md  # Calidad de la especificación
└── tasks.md             # Fase 2 (/speckit.tasks, no lo crea este comando)
```

### Source Code (repository root)

```text
src/
├── api/
│   ├── axiosClient.ts        # Instancia única, interceptores, inyección
│   ├── types.ts              # DTO del contrato (LoginRequest, AuthResponse, Usuario, Rol)
│   ├── authService.ts        # login()
│   ├── apiErrors.ts          # Traducción de errores a ApiError
│   └── index.ts
├── context/
│   ├── AuthContext.tsx       # createContext + useAuth
│   ├── AuthProvider.tsx      # Estado, restauración, login, logout, inyección
│   └── index.ts
├── router/
│   ├── AppRouter.tsx         # Rutas públicas, protegidas y comodín
│   ├── ProtectedRoute.tsx    # Guarda de sesión y de rol
│   ├── navigation.ts         # Secciones por rol (menú + rutas)
│   └── index.ts
├── components/
│   ├── layout/
│   │   ├── MainLayout.tsx    # Cabecera + menú + <Outlet />
│   │   ├── AppHeader.tsx     # Identidad y «Desconectar»
│   │   └── RoleNav.tsx       # Navegación con NavLink
│   └── ui/
│       ├── ErrorNotice.tsx   # Aviso accesible (role="alert")
│       └── UnavailableNotice.tsx
├── pages/
│   ├── LoginPage.tsx
│   ├── NotFoundPage.tsx
│   ├── SectionUnavailablePage.tsx
│   ├── admin/
│   │   └── AdminHomePage.tsx
│   └── usuario/
│       └── UserHomePage.tsx
├── styles/
│   └── app.css               # Maqueta propia (sin PrimeFlex)
├── App.tsx                   # AuthProvider + AppRouter
├── main.tsx                  # CSS de PrimeReact + tema + montaje
└── vite-env.d.ts
```

Configuración y pruebas (colocadas junto al código):

```text
package.json                  # devDeps de TS/pruebas (R9, R11); build con tsc -b
tsconfig.json                 # Referencias a app y node
tsconfig.app.json             # strict, noUnusedLocals, noUnusedParameters
tsconfig.node.json            # Configuración de Vite
vite.config.ts                # Sustituye vite.config.js; test.environment jsdom
eslint.config.js              # Añade **/*.{ts,tsx}
src/**/*.test.ts(x)           # Pruebas de apiErrors, AuthProvider, ProtectedRoute, LoginPage
```

**Structure Decision**: SPA única en `src/` por capas, siguiendo `AGENTS.md` y la constitución.
No se crea `hooks/` en este corte porque no hay datos de dominio reutilizables: el login lo
resuelve `AuthProvider` y el estado del formulario es de pantalla. `hooks/` aparecerá con el
primer dominio de datos (clientes, facturas…).

## Diseño

### Rutas

| Ruta | Guarda | Pantalla | Menú |
| --- | --- | --- | --- |
| `/` | — | Redirección según sesión | — |
| `/login` | Pública (con sesión redirige) | `LoginPage` | — |
| `/admin` | `ADMINISTRADOR` | `AdminHomePage` | Sí |
| `/admin/usuarios` | `ADMINISTRADOR` | `SectionUnavailablePage` | Sí |
| `/admin/tipos-iva` | `ADMINISTRADOR` | `SectionUnavailablePage` | Sí |
| `/admin/formas-pago` | `ADMINISTRADOR` | `SectionUnavailablePage` | Sí |
| `/usuario` | `USUARIO` | `UserHomePage` | Sí |
| `/usuario/perfil` | `USUARIO` | `SectionUnavailablePage` | Sí |
| `/usuario/datos-facturacion` | `USUARIO` | `SectionUnavailablePage` | Sí |
| `/usuario/clientes` | `USUARIO` | `SectionUnavailablePage` | Sí |
| `/usuario/facturas` | `USUARIO` | `SectionUnavailablePage` | Sí |
| `/usuario/pagos` | `USUARIO` | `SectionUnavailablePage` | Sí |
| `*` | — | `NotFoundPage` | — |

Las rutas de sección y el menú se generan desde `navigation.ts` (R10).

### Flujos

```
LOGIN    LoginPage.validate() → useAuth().login() → authService.login()
         → AuthProvider traduce errores y guarda estado + sessionStorage
         → navega al destino recordado o al home del rol
ACCESO   /login con sesión activa → redirección directa al home del rol (FR-023)
SESIÓN   sesión inválida (403) → interceptor → logout() → /login con aviso (FR-016)
LOGOUT   AppHeader «Desconectar» → logout() → /login
```

### Gestión de errores

| Origen | Tratamiento |
| --- | --- |
| Campos vacíos | Validación local; no hay petición (FR-002) |
| `401` del login | `ApiError` de tipo `credentials`; mensaje único (FR-005, FR-006) |
| Sin respuesta / `5xx` | `network` / `server`; mensaje técnico con reintento (FR-007) |
| `403` **vacío** | Interceptor: cierre de sesión y aviso de caducidad (FR-016) |
| `403` **con cuerpo** | Permisos insuficientes: aviso, **sin** cerrar sesión |
| `400 Access Denied` | `permissions`; aviso sin cerrar sesión (no aparece en este corte) |

**Dónde se traduce**: lo hace `AuthProvider`, que convierte el fallo del servicio en un `ApiError`
con `kind` y `message`, y lo relanza. La página solo pinta `error.message`; no importa nada de
`api/`. Así la lógica de traducción se prueba en un único punto y las páginas quedan libres de
dependencias de transporte.

### Estrategia JWT (según el backend real)

1. El token se obtiene del login y se guarda con el usuario en `sessionStorage` (R2).
2. Se envía como `Authorization: Bearer <token>` mediante inyección en Axios (R3).
3. No se decodifica ni se calcula su caducidad (FR-021).
4. No hay refresh ni revocación: la sesión termina cuando el backend responde `403` **sin
   cuerpo** (FR-016) o cuando la persona desconecta (FR-015). Un `403` con cuerpo es una
   denegación de permisos y no cierra la sesión.
5. `VITE_API_URL` es la única variable de entorno y no contiene secretos.

### Layout y navegación

- `MainLayout` es el elemento de las rutas protegidas: cabecera, navegación lateral y `<Outlet />`.
- `AppHeader` muestra el nombre y el rol de la persona autenticada junto a «Desconectar» (FR-024).
- `RoleNav` pinta solo las secciones del rol de la sesión (FR-011) y marca la activa con
  `aria-current="page"`.
- Toda sección sin backend abre `SectionUnavailablePage` con su título y el aviso de no
  disponible, sin peticiones (FR-018).

### Pruebas

| Nivel | Qué se prueba | Herramienta |
| --- | --- | --- |
| Unidad | `apiErrors`: nueve casos del mapa | Vitest |
| Cliente | `axiosClient`: `403` con cuerpo vs vacío y cabecera `Bearer` | Vitest |
| Contexto | Traducción de errores, restauración, JSON corrupto, login, logout, `403` | Vitest + Testing Library |
| Ruta | `ProtectedRoute` sin sesión, rol correcto, rol incorrecto | Vitest + Testing Library |
| Pantalla | Validación, carga, mensaje de error, navegación y redirección con sesión | Vitest + Testing Library |
| Manual | `quickstart.md` (19 escenarios) | Navegador |

## Trazabilidad

| Historia | Requisito | Ruta / fichero | Verificación |
| --- | --- | --- | --- |
| H1 | FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007, FR-008 | `pages/LoginPage.tsx`, `api/authService.ts`, `api/apiErrors.ts`, `context/AuthProvider.tsx` | `LoginPage.test.tsx`, `apiErrors.test.ts`, quickstart 1–7 |
| H1, H2, H9 | FR-004, FR-011, FR-012, FR-013 | `router/AppRouter.tsx`, `router/ProtectedRoute.tsx`, `router/navigation.ts` | `ProtectedRoute.test.tsx`, quickstart 10–12 |
| H1 | FR-023 | `router/AppRouter.tsx`, `pages/LoginPage.tsx` | `LoginPage.test.tsx`, quickstart 17 |
| H2 | FR-009, FR-018, FR-024 | `router/navigation.ts`, `pages/admin/AdminHomePage.tsx`, `components/layout/AppHeader.tsx` | quickstart 2, 18, 19 |
| H9 | FR-010, FR-018 | `router/navigation.ts`, `pages/usuario/UserHomePage.tsx`, `SectionUnavailablePage.tsx` | quickstart 3, 15 |
| H1, H2, H9 | FR-014, FR-015, FR-016 | `context/AuthProvider.tsx`, `api/axiosClient.ts` | `AuthProvider.test.tsx`, quickstart 8, 9, 13, 14, 16 |
| H1, H2, H9 | FR-017, FR-019, FR-020, FR-022 | `context/AuthProvider.tsx`, `components/layout/*`, `context/sessionStorage.ts` | `AuthProvider.test.tsx`, `LoginPage.test.tsx`, quickstart 2–3, 18 |

## Complexity Tracking

Sin violaciones de la constitución. Desviación consciente registrada para revisión:

| Desviación | Motivo | Alternativa descartada |
| --- | --- | --- |
| `AuthProvider` sin estado `loading` | `sessionStorage` es síncrono; no hay restauración asíncrona que esperar | `loading` artificial con parpadeo (R6) |

El uso de `SectionUnavailablePage` para todas las secciones pendientes dejó de ser una desviación:
la aclaración del 2026-12-14 lo convirtió en FR-018.

## Re-evaluación tras el diseño

| Principio | Resultado | Nota |
| --- | --- | --- |
| I | PASS | El diseño consume una única operación verificada |
| II | PASS | La tabla de trazabilidad cubre historia → requisito → fichero → prueba |
| III | PASS | `api/` concentra Axios y URLs; `context/` solo sesión; páginas sin transporte |
| IV | PASS | Tipos en `api/types.ts`; estados de carga, error y no disponible definidos |
| V | PASS | Estrategia JWT explícita y sin invención |
| VI | PASS | Herramientas aprobadas (D1) y pruebas verdes; accesibilidad revisada |

## Preguntas pendientes

Ninguna. D1 (dependencias de desarrollo) se aprobó el 2026-12-14 y D5 (`build` con
`tsc -b && vite build`) se aplicó en el mismo momento. Las demás decisiones de producto se
cerraron en la aclaración del 2026-12-14 (FR-016, FR-018, FR-023, FR-024).

## Resultado de la verificación (2026-12-14)

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores ni avisos |
| `npm run build` (`tsc -b && vite build`) | Correcto; sin errores de tipos |
| `npm test` (Vitest) | 32 pruebas en verde en 7 ficheros, incluido el cliente ante `403` con y sin cuerpo |
| Escenarios manuales de `quickstart.md` | **Pendientes**: requieren navegador y backend en marcha |
| Prueba contra el backend real desde el navegador | **No realizada** |
