---

description: "Task list for client management"
---

# Tasks: Gestión de clientes

**Input**: Design documents from `specs/002-gestion-clientes/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`,
`quickstart.md`

**Tests**: se incluyen porque el Principio VI de la constitución exige probar servicios con mocks
y la interfaz por comportamiento observable, y `plan.md` fija seis ficheros de prueba.

**Organización**: por historia de usuario (H12/H13), para que cada una sea implementable, probable
y demostrable por separado.

**Nota previa**: el renombrado `AuthError`/`toAuthError` → `ApiError`/`toApiError` con `campos` ya
se aplicó el 14-12-2026 (32 pruebas en verde, lint y build limpios). No genera tareas; se asume
hecho.

## Format: `[ID] [P?] [Story] Descripción`

- **[P]**: ejecutable en paralelo (ficheros distintos, sin dependencias pendientes)
- **[Story]**: US1, US2 o US3; preparación y pulido no llevan etiqueta

## Path Conventions

SPA única: `src/` en la raíz. Pruebas colocadas junto al código (`*.test.ts(x)`).

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: confirmar la base y preparar estilos.

- [X] T001 [P] Ejecutar `npm test`, `npm run lint` y `npm run build` para confirmar la base en
      verde y anotar el resultado en `specs/002-gestion-clientes/plan.md`
- [X] T002 [P] Añadir en `src/styles/app.css` los estilos de tabla, filtro, formulario y avisos de
      la sección de clientes

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: tipos y capa de datos que usan las tres historias.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta completar esta fase.

- [X] T003 [P] Añadir en `src/api/types.ts` las interfaces `Cliente` y `ClienteInput` según
      `data-model.md`
- [X] T004 Crear `src/api/clienteService.ts` con `listarClientes(usuarioId, patron?)`,
      `obtenerCliente(id)`, `crearCliente(usuarioId, datos)` y `actualizarCliente(id, datos)`; el
      `patron` se omite si está vacío y la edición no envía `usuarioId`
- [X] T005 [P] Crear `src/api/clienteService.test.ts`: parámetros del listado, `patron` omitido,
      alta con propietario, edición sin propietario y propagación de errores
- [X] T006 Exportar el servicio desde `src/api/index.ts`

**Checkpoint**: tipos y servicio listos; las historias pueden empezar.

---

## Phase 3: User Story 1 - Ver y filtrar mis clientes (P1) — H12 🎯 MVP

**Goal**: la persona ve sus clientes ordenados y puede filtrarlos por nombre o localidad.

**Independent Test**: con `user`, abrir Clientes y comprobar que solo aparecen sus clientes,
ordenados por nombre, y que buscar por fragmento de nombre o de localidad reduce la lista y
limpiar la restaura.

- [X] T007 [US1] Crear `src/hooks/useClientes.ts`: carga desde el servicio con el `usuarioId` de
      `useAuth()`, estado `clientes/cargando/error`, orden con
      `localeCompare(..., 'es', { sensitivity: 'base' })` y operaciones `buscar`, `limpiar` y
      `recargar`
- [X] T008 [P] [US1] Crear `src/hooks/useClientes.test.tsx`: carga, orden alfabético, filtro,
      limpiar, error y lista vacía
- [X] T009 [US1] Crear `src/pages/usuario/ClientesPage.tsx`: formulario de filtro (`InputText`,
      «Buscar», «Limpiar»), `DataTable` sin paginador con nombre, NIF, localidad, provincia, email
      y teléfono, y los estados de carga, error, «sin clientes» y «sin resultados»
- [X] T010 [US1] Añadir la ruta `/usuario/clientes` en `src/router/AppRouter.tsx` y excluir
      `clientes` de las rutas generadas como no disponibles
- [X] T011 [US1] Crear `src/pages/usuario/ClientesPage.test.tsx`: estados, acciones de filtro,
      orden de la tabla y ausencia de acciones de borrado

**Checkpoint**: US1 funcional y demostrable sin el resto de historias.

---

## Phase 4: User Story 2 - Dar de alta un cliente (P2) — H12, H13

**Goal**: crear un cliente con validaciones visibles y volver al listado viéndolo.

**Independent Test**: crear un cliente con nombre y NIF, comprobar que aparece en la lista sin
filtro y con aviso; intentar guardar sin obligatorios o con email inválido y comprobar que no se
crea.

- [X] T012 [US2] Implementar en `src/hooks/useCliente.ts` el alta: `guardar(datos)` llama a
      `crearCliente` con el `usuarioId` de la sesión, expone `guardando` y traduce el fallo a
      `ApiError` con `campos`
- [X] T013 [US2] Crear `src/pages/usuario/ClienteFormPage.tsx` en modo alta: nueve campos
      controlados, `validar()` con obligatorios, longitudes y email, mensajes por campo, foco en el
      primero inválido, botones «Guardar» y «Cancelar»
- [X] T014 [US2] Añadir en `src/pages/usuario/ClientesPage.tsx` el botón «Nuevo cliente» y el
      aviso de confirmación de una sola vez recibido por el estado de navegación, limpiando el
      filtro al volver
- [X] T015 [US2] Añadir la ruta `/usuario/clientes/nuevo` en `src/router/AppRouter.tsx`
- [X] T016 [P] [US2] Ampliar `src/hooks/useCliente.test.tsx` con el alta, el propietario de la
      sesión y los errores por campo
- [X] T017 [US2] Ampliar `src/pages/usuario/ClienteFormPage.test.tsx` con obligatorios, longitudes,
      email, cancelar y guardado correcto

**Checkpoint**: US2 funcional sobre el listado de US1.

---

## Phase 5: User Story 3 - Consultar y editar un cliente (P3) — H12, H13

**Goal**: abrir un cliente, ver sus datos, modificarlos, guardar o cancelar.

**Independent Test**: abrir un cliente, comprobar que el formulario muestra sus datos, cambiar el
nombre y guardar; repetir vaciando un campo opcional; repetir cancelando; abrir un cliente ajeno y
comprobar el aviso y la vuelta al listado.

- [X] T018 [US3] Implementar en `src/hooks/useCliente.ts` la carga por `id` y el estado
      `cargando/errorCarga`, con `recargar()`
- [X] T019 [US3] Completar `src/pages/usuario/ClienteFormPage.tsx` en modo edición: precarga de
      datos, envío del **objeto completo** con conversión de cadenas vacías a `null`, y
      `actualizarCliente`
- [X] T020 [US3] Añadir en `src/pages/usuario/ClientesPage.tsx` la acción «Editar» por fila
- [X] T021 [US3] Añadir la ruta `/usuario/clientes/:id` en `src/router/AppRouter.tsx`
- [X] T022 [US3] Gestionar en `src/pages/usuario/ClienteFormPage.tsx` el rechazo por permisos:
      aviso de que no hay acceso y vuelta al listado sin cerrar sesión
- [X] T023 [US3] Ampliar `src/hooks/useCliente.test.tsx` y
      `src/pages/usuario/ClienteFormPage.test.tsx` con edición, cancelación, conservación de
      campos opcionales y permisos

**Checkpoint**: las tres historias completas y verificables por separado.

---

## Phase 6: Polish y aspectos transversales

- [X] T024 [P] Revisión de accesibilidad en `src/pages/usuario/ClientesPage.tsx` y
      `src/pages/usuario/ClienteFormPage.tsx`: etiquetas asociadas, foco, `aria-invalid`,
      `aria-describedby`, anuncio de avisos y navegación por teclado
- [ ] T025 [P] Actualizar `specs/002-gestion-clientes/quickstart.md` con los resultados de los 20
      escenarios y cualquier ajuste
- [X] T026 Ejecutar `npm run lint`, `npm run build` y `npm test` y corregir lo que falle; anotar la
      evidencia en `specs/002-gestion-clientes/plan.md`
- [ ] T027 Revisión humana final: comprobar los seis principios de
      `.specify/memory/constitution.md` y cerrar las dudas pendientes del spec

---

## Dependencies y orden

```
T001,T002 → T003 → T004 → T005,T006
T004..T006 → US1 (T007..T011)  ← MVP
US1 → US2 (T012..T017)
US2 → US3 (T018..T023)
US3 → Polish (T024..T027)
```

- T005 y T006 dependen de T004; T003 debe ir antes que T004.
- En US1, T008 puede ejecutarse en paralelo con T009; T010 depende de T009.
- En US2, T016 depende de T012 y T017 de T013; T014 y T015 dependen de T013.
- US3 reutiliza la página y el hook creados en US2: no puede adelantarse.
- Las tareas de prueba requieren las devDependencies ya instaladas (D1 de la 001).

## Parallel execution examples

```text
# Setup
T001 + T002
# Foundational
T003 → T004 → T005 + T006
# US1
T007 → T008 + T009 → T010 → T011
# US2
T012 + T013 → (T016)(T017) ; T014 + T015 tras T013
# US3
T018 → T019 → T020 + T021 → T022 → T023
```

## Implementation strategy

- **MVP**: US1 (T001–T011). Entrega el listado y el filtro, que es la puerta a toda la sección.
- **Incremento 2**: US2, porque sin alta no hay datos que gestionar.
- **Incremento 3**: US3, que completa H12/H13 con la edición y el tratamiento de clientes ajenos.
- **Cierre**: accesibilidad, verificación con los scripts reales y revisión humana.
