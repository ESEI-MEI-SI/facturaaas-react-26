---

description: "Task list for the administrative areas"
---

# Tasks: Administración de usuarios y catálogos

**Input**: Design documents from `specs/003-administracion-catalogos/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`,
`quickstart.md`

**Tests**: se incluyen porque el Principio VI de la constitución exige probar servicios con mocks
y la interfaz por comportamiento observable; `plan.md` fija quince ficheros de prueba.

**Organización**: una fase por área (usuarios, tipos de IVA, formas de pago), para que cada una sea
implementable, probable y demostrable por separado.

## Format: `[ID] [P?] [Story] Descripción`

- **[P]**: ejecutable en paralelo (ficheros distintos, sin dependencias pendientes)
- **[Story]**: US1, US2 o US3; preparación y pulido no llevan etiqueta

## Path Conventions

SPA única: `src/` en la raíz. Pruebas colocadas junto al código (`*.test.ts(x)`).

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: confirmar la base y preparar estilos comunes.

- [X] T001 [P] Ejecutar `npm test`, `npm run lint` y `npm run build` para confirmar la base en
      verde y anotar el resultado en `specs/003-administracion-catalogos/plan.md`
- [X] T002 [P] Añadir en `src/styles/app.css` los estilos de tabla de administración, formulario en
      dos columnas, selector de usuario y diálogo de confirmación

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: tipos de las tres áreas y diálogo compartido.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta completar esta fase.

- [X] T003 [P] Añadir en `src/api/types.ts` `UsuarioCreateInput`, `UsuarioUpdateInput`, `TipoIVA`,
      `TipoIVAInput`, `FormaPago`, `FormaPagoCreateInput` y `FormaPagoUpdateInput` según
      `data-model.md`
- [X] T004 [P] Crear `src/components/ui/ConfirmacionDesactivacion.tsx` con `Dialog` de PrimeReact:
      recibe `visible`, `nombre`, `onConfirmar` y `onCancelar`, y muestra el nombre del registro

**Checkpoint**: tipos y diálogo listos; las historias pueden empezar.

---

## Phase 3: User Story 1 - Administrar usuarios (P1) — H3, H4 🎯 MVP

**Goal**: listar usuarios, crear, cambiar rol y estado y desactivarlos.

**Independent Test**: con `admin`, abrir Usuarios, crear un usuario, cambiar su rol, desactivarlo y
comprobar que sigue en la lista como inactivo y que la propia cuenta no se puede desactivar.

- [X] T005 [US1] Crear `src/api/usuarioService.ts` con `listarUsuarios`, `obtenerUsuario`,
      `crearUsuario`, `actualizarUsuario` (DTO completo) y `desactivarUsuario`; exportarlo en
      `src/api/index.ts`
- [X] T006 [P] [US1] Crear `src/api/usuarioService.test.ts`: listar, obtener, crear, actualizar con
      el DTO completo y desactivar
- [X] T007 [US1] Crear `src/hooks/useUsuarios.ts`: carga al montar, orden por `login`, estado
      `cargando/error`, `recargar` y `desactivar(id)` con recarga posterior
- [X] T008 [P] [US1] Crear `src/hooks/useUsuarios.test.tsx`: carga, orden por login, error, vacío y
      desactivar
- [X] T009 [US1] Crear `src/hooks/useUsuario.ts`: carga por `id`, `guardando`, `errorCarga`,
      `errorGuardado` y `guardar(datos)` para alta o edición
- [X] T010 [P] [US1] Crear `src/hooks/useUsuario.test.tsx`: alta con `rol`/`activo` forzados,
      edición con `login`/`nombre`/`email` sin cambios y errores por campo
- [X] T011 [US1] Crear `src/pages/admin/UsuariosPage.tsx`: `DataTable` con login, nombre, email,
      rol (`Tag`), estado (`Tag`), fechas y acciones «Editar»/«Borrar»; «Borrar» abre
      `ConfirmacionDesactivacion` y se deshabilita en la fila de la propia cuenta
- [X] T012 [US1] Crear `src/pages/admin/UsuarioFormPage.tsx`: alta con login, contraseña, nombre y
      email; edición con esos campos deshabilitados y `Dropdown` de rol y estado; validaciones y
      navegación con aviso al guardar
- [X] T013 [US1] Añadir en `src/router/AppRouter.tsx` las rutas `/admin/usuarios`,
      `/admin/usuarios/nuevo` y `/admin/usuarios/:id`, y retirar el marcador de sección de usuarios
- [X] T014 [P] [US1] Crear `src/pages/admin/UsuariosPage.test.tsx`: estados, columnas, confirmación
      y acción deshabilitada en la propia cuenta
- [X] T015 [P] [US1] Crear `src/pages/admin/UsuarioFormPage.test.tsx`: obligatorios, contraseña
      corta, email inválido, modo edición y guardado con aviso

**Checkpoint**: US1 funcional y demostrable sin el resto de historias.

---

## Phase 4: User Story 2 - Administrar tipos de IVA (P2) — H5, H6

**Goal**: listar, crear, editar y desactivar tipos de IVA.

**Independent Test**: crear un tipo con 15 %, editarlo y desactivarlo comprobando que sigue en la
lista completa como inactivo.

- [X] T016 [US2] Crear `src/api/tipoIVAService.ts` con `listarTiposIVA`, `obtenerTipoIVA`,
      `crearTipoIVA`, `actualizarTipoIVA` y `desactivarTipoIVA`; exportarlo en `src/api/index.ts`
- [X] T017 [P] [US2] Crear `src/api/tipoIVAService.test.ts`: listar, obtener, crear, actualizar y
      desactivar
- [X] T018 [US2] Crear `src/hooks/useTiposIVA.ts`: carga al montar, orden por `porcentaje`
      ascendente, `cargando/error`, `recargar` y `desactivar(id)`
- [X] T019 [P] [US2] Crear `src/hooks/useTiposIVA.test.tsx`: carga, orden, error, vacío y desactivar
- [X] T020 [US2] Crear `src/hooks/useTipoIVA.ts`: carga por `id`, `guardando`, errores y
      `guardar(datos)`
- [X] T021 [P] [US2] Crear `src/hooks/useTipoIVA.test.tsx`: alta con `activo` forzado, edición y
      errores por campo
- [X] T022 [US2] Crear `src/pages/admin/TiposIVAPage.tsx`: `DataTable` con descripción, porcentaje,
      estado y acciones; confirmación al desactivar
- [X] T023 [US2] Crear `src/pages/admin/TipoIVAFormPage.tsx`: descripción, `InputNumber` de
      porcentaje (0–100), estado deshabilitado en alta y editable en edición
- [X] T024 [US2] Añadir en `src/router/AppRouter.tsx` las rutas `/admin/tipos-iva`,
      `/admin/tipos-iva/nuevo` y `/admin/tipos-iva/:id`, y retirar su marcador
- [X] T025 [P] [US2] Crear `src/pages/admin/TiposIVAPage.test.tsx`: estados, columnas y
      confirmación
- [X] T026 [P] [US2] Crear `src/pages/admin/TipoIVAFormPage.test.tsx`: rangos, estado en edición y
      guardado con aviso

**Checkpoint**: US2 funcional sobre el diálogo y el patrón de US1.

---

## Phase 5: User Story 3 - Administrar formas de pago (P3) — H7, H8

**Goal**: elegir un usuario y gestionar sus formas de pago.

**Independent Test**: elegir `user` en el selector, crear una forma con 2 pagos cada 15 días,
editarla y desactivarla comprobando el propietario y el estado.

- [X] T027 [US3] Crear `src/api/formaPagoService.ts` con
      `listarFormasPago(usuarioId, soloActivas?)`, `obtenerFormaPago`, `crearFormaPago` (con
      propietario), `actualizarFormaPago` (sin él) y `desactivarFormaPago`; exportarlo en
      `src/api/index.ts`
- [X] T028 [P] [US3] Crear `src/api/formaPagoService.test.ts`: listado por usuario, alta con
      propietario, edición sin él y desactivar
- [X] T029 [US3] Crear `src/hooks/useFormasPago.ts`: carga por `usuarioId`, orden por
      `descripcion`, `cargando/error`, `recargar` y `desactivar(id)`
- [X] T030 [P] [US3] Crear `src/hooks/useFormasPago.test.tsx`: carga por usuario, orden, error,
      vacío y desactivar
- [X] T031 [US3] Crear `src/hooks/useFormaPago.ts`: carga por `id`, `guardando`, errores y
      `guardar(datos)` con propietario solo en el alta
- [X] T032 [P] [US3] Crear `src/hooks/useFormaPago.test.tsx`: alta con propietario, edición sin él
      y errores por campo
- [X] T033 [US3] Crear `src/pages/admin/FormasPagoPage.tsx`: `Dropdown` de usuarios con
      `usuarioId` en el query param, tabla con descripción, pagos, periodicidad y estado, enlace
      «Nueva» y confirmación al desactivar
- [X] T034 [US3] Crear `src/pages/admin/FormaPagoFormPage.tsx`: alta leyendo `usuarioId` de la URL;
      edición con propietario de solo lectura; `InputNumber` de pagos (≥1) y periodicidad (≥0)
- [X] T035 [US3] Añadir en `src/router/AppRouter.tsx` las rutas `/admin/formas-pago`,
      `/admin/formas-pago/nuevo` y `/admin/formas-pago/:id`, y retirar su marcador
- [X] T036 [P] [US3] Crear `src/pages/admin/FormasPagoPage.test.tsx`: selector, listado por
      usuario, estados y confirmación
- [X] T037 [P] [US3] Crear `src/pages/admin/FormaPagoFormPage.test.tsx`: propietario en alta,
      rangos y guardado con aviso

**Checkpoint**: las tres áreas completas y verificables por separado.

---

## Phase 6: Polish y aspectos transversales

- [X] T038 [P] Revisión de accesibilidad en las seis páginas de `src/pages/admin/`: etiquetas,
      `aria-invalid`, `aria-describedby`, foco, diálogo accesible y navegación por teclado
- [ ] T039 [P] Actualizar `specs/003-administracion-catalogos/quickstart.md` con los resultados de
      los 26 escenarios y cualquier ajuste
- [X] T040 Ejecutar `npm run lint`, `npm run build` y `npm test` y corregir lo que falle; anotar la
      evidencia en `specs/003-administracion-catalogos/plan.md`
- [ ] T041 Revisión humana final: comprobar los seis principios de
      `.specify/memory/constitution.md` y validar los estados forzados en las altas

---

## Dependencies y orden

```
T001,T002 → T003 → T004
T003,T004 → US1 (T005..T015)  ← MVP
US1 → US2 (T016..T026)
US2 → US3 (T027..T037)
US3 → Polish (T038..T041)
```

- T005 va antes que T006; T007 antes que T008; T009 antes que T010.
- Las rutas T013, T024 y T035 modifican el mismo fichero (`AppRouter.tsx`): no pueden ejecutarse en
  paralelo entre historias.
- US2 reutiliza el diálogo y el patrón de US1; US3 añade el selector de usuario.
- Las tareas de prueba requieren las devDependencies ya instaladas (D1 de la 001).

## Parallel execution examples

```text
# Setup
T001 + T002
# Foundational
T003 + T004
# US1
T005 → T006 + T007 → T008 + T009 → T010 + T011 + T012 → T013 → T014 + T015
# US2
T016 → T017 + T018 → T019 + T020 → T021 + T022 + T023 → T024 → T025 + T026
# US3
T027 → T028 + T029 → T030 + T031 → T032 + T033 + T034 → T035 → T036 + T037
```

## Implementation strategy

- **MVP**: US1 (T001–T015). Entrega el área que gobierna el acceso y valida el patrón completo
  (servicio, hooks, tabla, formulario, confirmación).
- **Incremento 2**: US2, que reutiliza el patrón y añade los rangos numéricos.
- **Incremento 3**: US3, que añade el selector de usuario y el propietario en la URL.
- **Cierre**: accesibilidad, verificación real y revisión humana.
