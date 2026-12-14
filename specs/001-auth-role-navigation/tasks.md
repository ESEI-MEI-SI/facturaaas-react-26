---

description: "Task list for authentication and role-based navigation"
---

# Tasks: Autenticación y navegación por rol

**Input**: Design documents from `specs/001-auth-role-navigation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`,
`quickstart.md`

**Tests**: se incluyen porque el Principio VI de la constitución exige probar servicios con mocks
y la interfaz por comportamiento observable, y porque `plan.md` fija la estrategia de pruebas.
Cada historia cierra con sus pruebas: no se marca completada sin ellas.

**Organización**: por historia de usuario para que cada una sea implementable, probable y
demostrable por separado.

## Decisiones pendientes que condicionan tareas

| # | Decisión | Bloquea | Valor propuesto en `plan.md` |
| --- | --- | --- | --- |
| D1 | Autorizar devDependencies (`typescript-eslint`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`) | T004 y todas las tareas de prueba | Autorizar |
| D5 | `npm run build` con `tsc -b && vite build` | T004 | Sí |

Las decisiones D2 (identidad en cabecera), D3 (aviso de sesión) y D4 (secciones pendientes)
quedaron resueltas en la aclaración del 2026-12-14 y son requisitos: FR-024, FR-016 y FR-018.

## Format: `[ID] [P?] [Story] Descripción`

- **[P]**: ejecutable en paralelo (ficheros distintos, sin dependencias pendientes)
- **[Story]**: US1, US2, US3 o US4; las fases de preparación y pulido no llevan etiqueta

## Path Conventions

SPA única: `src/` en la raíz del repositorio. Pruebas colocadas junto al código (`*.test.ts(x)`).

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: preparar TypeScript, configuración de build y estilo base.

- [X] T001 Resolver y registrar D1 y D5 en la sección «Preguntas pendientes» de
      `specs/001-auth-role-navigation/plan.md` antes de tocar código
- [X] T002 [P] Añadir `tsconfig.json`, `tsconfig.app.json` y `tsconfig.node.json` con `strict`,
      `noUnusedLocals`, `noUnusedParameters` y `noFallthroughCasesInSwitch`
- [X] T003 [P] Renombrar `vite.config.js` a `vite.config.ts` y añadir la configuración de pruebas
      (`test.environment: 'jsdom'`) en `vite.config.ts`
- [X] T004 [P] Actualizar `package.json`: scripts `build` (`tsc -b && vite build`) y `test`, y las
      devDependencies autorizadas en D1
- [X] T005 [P] Actualizar `eslint.config.js` para incluir `**/*.{ts,tsx}` con `typescript-eslint` y
      los globals de navegador
- [X] T006 [P] Migrar el punto de entrada: renombrar `src/main.jsx` a `src/main.tsx` y
      `src/App.jsx` a `src/App.tsx`, actualizar `index.html`, crear `src/vite-env.d.ts`, vaciar
      `src/App.css` y retirar los assets de demostración de `src/assets/`
- [X] T007 Crear `src/styles/app.css` con la maqueta base (cabecera, menú lateral, contenido) e
      importar en `src/main.tsx` los CSS de PrimeReact (`primereact/resources/primereact.min.css` y
      el tema `lara-light-blue`)

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: tipos, transporte, sesión, navegación y armazón visual que usan todas las historias.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta completar esta fase.

- [X] T008 [P] Definir los tipos en `src/api/types.ts`: `Rol`, `Usuario`, `LoginRequest`,
      `AuthResponse`, `Sesion`, `ApiErrorKind` (con `business`), `ApiError` y
      `SeccionNavegacion`, según `data-model.md`
- [X] T009 Crear `src/api/axiosClient.ts`: instancia única con `baseURL` desde
      `import.meta.env.VITE_API_URL ?? 'http://localhost:8080'`, `timeout: 10000`, interceptor de
      petición con `Bearer` y interceptor de respuesta que invoca `onSessionInvalid` ante `403` y
      siempre rechaza; exportar `setGetAccessToken` y `setOnSessionInvalid`
- [X] T010 [P] Crear `src/api/apiErrors.ts` con `toApiError(error)`, que clasifica en
      `credentials`, `validation`, `permissions`, `business`, `network`, `server` y `unknown`
      (este último recoge `403` y los códigos no previstos), con mensajes propios en español
- [X] T011 [P] Crear `src/api/authService.ts` con `login(credenciales)` contra
      `POST /api/auth/login` y exportarlo desde `src/api/index.ts`
- [X] T012 Crear `src/context/AuthContext.tsx` (contexto, `AuthContextValue` y `useAuth` que lanza
      error fuera del provider), `src/context/AuthProvider.tsx` (estado `usuario`, `accessToken`,
      `isAuthenticated`, `login` que traduce con `toApiError`, valida que el rol sea
      `ADMINISTRADOR` o `USUARIO` (FR-022) y relanza `ApiError`, `logout`, y registro de
      `setGetAccessToken`/`setOnSessionInvalid`) y `src/context/index.ts`
- [X] T013 [P] Crear `src/router/navigation.ts` con las secciones de H2 y H9 (id, etiqueta, ruta,
      roles), `homePorRol(rol)` y la comprobación de si una ruta pertenece a un rol
- [X] T014 [P] Crear `src/components/ui/ErrorNotice.tsx` (contenedor `role="alert"` y
      `aria-live="assertive"`) y `src/components/ui/UnavailableNotice.tsx`
- [X] T015 Crear `src/pages/SectionUnavailablePage.tsx` (título de sección y aviso de no
      disponible, sin peticiones, usando `UnavailableNotice`) y `src/pages/NotFoundPage.tsx`
      (enlace al inicio)
- [X] T016 Crear `src/components/layout/MainLayout.tsx` (cabecera, navegación y `<Outlet />`),
      `src/components/layout/AppHeader.tsx` (nombre y rol desde `useAuth` y botón «Desconectar»
      que llama a `logout`, FR-024) y `src/components/layout/RoleNav.tsx` (lista de `NavLink` con
      `aria-current`)
- [X] T017 Crear `src/router/ProtectedRoute.tsx` (sin sesión → `/login` con `state.from`; de momento
      solo comprueba sesión, el rol se añade en T032) y `src/router/AppRouter.tsx` con rutas
      pública, protegidas de home y comodín; las rutas de sección llegan en T033
- [X] T018 Montar `AuthProvider` y `AppRouter` en `src/App.tsx` y ajustar `src/main.tsx` (imports de
      CSS y `StrictMode`)

**Checkpoint**: la aplicación arranca, muestra la pantalla de acceso y el armazón está listo.

---

## Phase 3: User Story 1 - Iniciar sesión y llegar al home del rol (P1) 🎯 MVP

**Goal**: una persona con credenciales válidas aterriza en el home de su rol.

**Independent Test**: acceder con `admin`/`admin123` y con `user`/`user123` en pestañas nuevas,
comprobar que cada uno llega a un home distinto con su menú y «Desconectar», y que con sesión
abierta `/login` no muestra el formulario.

- [X] T019 [P] [US1] Crear `src/pages/admin/AdminHomePage.tsx` con el título del home de
      administración y un resumen de las secciones disponibles
- [X] T020 [P] [US1] Crear `src/pages/usuario/UserHomePage.tsx` con el título del home de usuario y
      un resumen de las secciones disponibles
- [X] T021 [US1] Implementar `src/pages/LoginPage.tsx`: formulario controlado con `login` y
      `password` (PrimeReact `InputText`/`Password`/`Button`), envío que llama a `useAuth().login`
      y navegación en caso de éxito
- [X] T022 [US1] Implementar el destino tras el acceso en `src/pages/LoginPage.tsx` y
      `src/router/navigation.ts`: volver a `location.state.from` si pertenece al rol; en caso
      contrario, `homePorRol`
- [X] T023 [US1] Redirigir al home del rol cuando una persona con sesión activa abre `/login`
      (FR-023) en `src/pages/LoginPage.tsx`
- [X] T024 [US1] Pruebas de `src/pages/LoginPage.test.tsx`: acceso correcto navega al home del rol,
      el botón deja de estar en carga y con sesión activa se redirige sin mostrar el formulario

**Checkpoint**: US1 funcional y demostrable sin depender del resto de historias.

---

## Phase 4: User Story 2 - Rechazo de credenciales y errores de acceso (P2)

**Goal**: la persona entiende por qué no puede entrar y puede reintentar.

**Independent Test**: probar contraseña incorrecta, login inexistente, campos vacíos y backend
detenido, comprobando mensajes distintos y ausencia de sesión.

- [X] T025 [US2] Implementar `validate()` y el estado `errors` en `src/pages/LoginPage.tsx`:
      obligatoriedad de ambos campos, recorte del login, foco en el primer campo inválido y
      `aria-invalid`/`aria-describedby`
- [X] T026 [US2] Añadir el estado `submitting` en `src/pages/LoginPage.tsx`: `Button` con `loading`
      y deshabilitado, y bloqueo de envíos duplicados
- [X] T027 [US2] Renderizar el `ApiError` capturado de `login()` en `src/pages/LoginPage.tsx` con
      `src/components/ui/ErrorNotice.tsx`: mensaje único para `credentials`, mensaje de conexión
      para `network` y genérico para `server`; la página no importa nada de `src/api/` (R12)
- [X] T028 [P] [US2] Pruebas de `src/api/apiErrors.test.ts`: `401`, `400` con mapa, `400` con
      `message`, denegación de permisos, `5xx`, sin respuesta y `403` como `unknown`
- [X] T029 [US2] Ampliar `src/pages/LoginPage.test.tsx`: campos vacíos sin petición, credenciales
      rechazadas con mensaje único, error de red y reintento

**Checkpoint**: US2 funcional de forma independiente sobre el formulario existente.

---

## Phase 5: User Story 3 - Navegación diferenciada y home por rol (P3)

**Goal**: cada rol ve exactamente sus opciones y no puede alcanzar las del otro.

**Independent Test**: iniciar sesión con cada rol, comprobar el conjunto exacto de opciones, la
identidad de la cabecera y forzar rutas del rol contrario en la barra de direcciones.

- [X] T030 [US3] Completar `src/router/navigation.ts` con las etiquetas exactas de H2 y H9
      (`Usuarios`, `Tipos de IVA`, `Formas de Pago`; `Perfil`, `Datos de Facturación`, `Clientes`,
      `Facturas`, `Pagos`), sus rutas y sus roles
- [X] T031 [US3] Implementar `src/components/layout/RoleNav.tsx` con `NavLink`, `aria-current` en
      la opción activa y título accesible del `nav`
- [X] T032 [US3] Implementar la comprobación de rol en `src/router/ProtectedRoute.tsx` y su uso en
      `src/router/AppRouter.tsx` (redirección al home propio si el rol no coincide)
- [X] T033 [US3] Añadir en `src/router/AppRouter.tsx` las rutas de sección generadas desde
      `src/router/navigation.ts`, renderizando `src/pages/SectionUnavailablePage.tsx` (FR-018)
- [X] T034 [P] [US3] Pruebas de `src/router/ProtectedRoute.test.tsx`: sin sesión, rol correcto y
      rol incorrecto
- [X] T035 [US3] Pruebas de `src/components/layout/RoleNav.test.tsx`: opciones por rol, ausencia de
      las del otro y `aria-current` en la activa
- [X] T036 [US3] Pruebas de `src/components/layout/AppHeader.test.tsx`: nombre y rol visibles junto
      a «Desconectar», y que el botón cierra la sesión

**Checkpoint**: US3 funcional; los menús de H2 y H9 y la cabecera coinciden con la especificación.

---

## Phase 6: User Story 4 - Sesión, recarga y desconexión local (P4)

**Goal**: la sesión sobrevive a la recarga, muere al cerrar la pestaña y se cierra sin backend.

**Independent Test**: dentro de una sesión, recargar; después cerrar y reabrir el navegador;
finalmente desconectar y comprobar que no hay petición al backend.

- [X] T037 [US4] Crear `src/context/sessionStorage.ts` con `leerSesion()`, `guardarSesion()` y
      `borrarSesion()` sobre la clave `facturaaas.sesion`, con `try/catch` y validación de campos
      obligatorios y de rol
- [X] T038 [US4] Integrar la persistencia en `src/context/AuthProvider.tsx`: restauración síncrona
      en el inicializador de `useState`, escritura al iniciar sesión y borrado al desconectar
- [X] T039 [US4] Implementar en `src/api/axiosClient.ts` y `src/context/AuthProvider.tsx` el cierre
      por `403` (inyección de `onSessionInvalid`) y el aviso al volver a `/login` con el texto
      «Tu sesión ha caducado. Vuelve a identificarte.» (FR-016)
- [X] T040 [P] [US4] Pruebas de `src/context/AuthProvider.test.tsx`: restauración, JSON corrupto,
      rol inválido, login, logout y traducción a `ApiError`
- [X] T041 [US4] Prueba del cierre por `403` en `src/context/AuthProvider.test.tsx` con el cliente
      simulado: almacenamiento vacío y redirección al acceso con el aviso

**Checkpoint**: las cuatro historias completas y verificables por separado.

---

## Phase 7: Polish y aspectos transversales

- [X] T042 [P] Revisión de accesibilidad y textos en `src/pages/LoginPage.tsx`,
      `src/components/layout/AppHeader.tsx` y `src/components/layout/RoleNav.tsx`: etiquetas
      asociadas, foco visible, orden de tabulación, `role="alert"`, contraste y vocabulario de
      H1/H2/H9 (FR-020)
- [ ] T043 [P] Actualizar `specs/001-auth-role-navigation/quickstart.md` con los resultados
      obtenidos en los 19 escenarios y cualquier ajuste necesario
- [X] T044 Ejecutar `npm run lint`, `npm run build` y `npm test` y corregir lo que falle; registrar
      la evidencia en `specs/001-auth-role-navigation/plan.md`
- [ ] T045 Revisión humana final: comprobar los seis principios de
      `.specify/memory/constitution.md` y confirmar el cierre de D1 y D5

---

## Dependencies y orden

```
T001 → T004 (y resto de Setup)
Setup → Foundational (T008..T018)
Foundational → US1 (T019..T024)  ← MVP
US1 → US2 (T025..T029)
US1 → US4 (T037..T041)
Foundational → US3 (T030..T036)
US3,US4 → Polish (T042..T045)
```

- T014 precede a T015: `SectionUnavailablePage` usa `UnavailableNotice`.
- T017 no incluye rutas de sección; las añade T033.
- T022 y T023 tocan el mismo fichero que T021: van en serie.
- US3 puede ejecutarse en paralelo con US2 una vez completada la fase Foundational.
- US4 necesita US1 para que exista una sesión que persistir.
- Las tareas de prueba requieren las devDependencies de D1.

## Parallel execution examples

```text
# Setup, tras T001
T002 + T003 + T004 + T005 + T006   (ficheros distintos)
# Foundational
T008 + T010 + T011 + T013 + T014   → T015 → T016/T017 → T018
# US1
T019 + T020   → T021 → T022 → T023 → T024
# US2
T025 → T026 → T027 → T028 + T029
# US3
T030 → T031 + T032 → T033 → T034 + T035 + T036
# US4
T037 → T038 → T039 → T040 + T041
```

## Implementation strategy

- **MVP**: US1 (T001–T024). Entrega acceso real, home por rol, identidad en cabecera y
  redirección con sesión activa; el resto de historias añaden robustez.
- **Incremento 2**: US2, porque protege el caso de fallo más frecuente sin tocar otras capas.
- **Incremento 3**: US3 y US4 en paralelo; la primera cierra los menús de H2/H9 y las rutas de
  sección, la segunda la continuidad de sesión.
- **Cierre**: pulido, accesibilidad, verificación con los scripts reales y revisión humana.
