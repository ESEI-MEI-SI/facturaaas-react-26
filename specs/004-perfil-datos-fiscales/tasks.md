---

description: "Task list for the user profile and billing data"
---

# Tasks: Perfil y datos de facturación

**Input**: Design documents from `specs/004-perfil-datos-fiscales/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`,
`quickstart.md`

**Tests**: se incluyen porque el Principio VI de la constitución exige probar servicios con mocks y
la interfaz por comportamiento observable; `plan.md` fija siete ficheros nuevos y uno ampliado.

**Organización**: una fase por historia —perfil (P1) y datos de facturación (P2)— para que cada una
sea implementable, probable y demostrable por separado.

## Format: `[ID] [P?] [Story] Descripción`

- **[P]**: ejecutable en paralelo (ficheros distintos, sin dependencias pendientes)
- **[Story]**: US1 o US2; preparación y pulido no llevan etiqueta

## Path Conventions

SPA única: `src/` en la raíz. Pruebas colocadas junto al código (`*.test.ts(x)`).

---

## Phase 1: Setup (infraestructura compartida)

**Purpose**: confirmar la base y preparar los estilos comunes.

- [X] T001 [P] Ejecutar `npm test`, `npm run lint` y `npm run build` para confirmar la base en verde
      (127 pruebas) y anotar el resultado en `specs/004-perfil-datos-fiscales/plan.md`
- [X] T002 [P] Añadir en `src/styles/app.css` los estilos del bloque de solo lectura del perfil
      (`.app-perfil__datos`, `.app-perfil__etiqueta`, `.app-perfil__valor`) y del título de sección
      del formulario (`.app-formulario__seccion`)

---

## Phase 2: Foundational (prerrequisitos bloqueantes)

**Purpose**: tipos compartidos y validación del email.

**⚠️ CRITICAL**: ninguna historia puede empezar hasta completar esta fase.

- [X] T003 [P] Añadir en `src/api/types.ts` `TipoEntidad`, `PerfilUpdateInput`, `DatosFacturacion`
      y `DatosFacturacionInput` según `data-model.md`
- [X] T004 [P] Crear `src/api/validacion.ts` con `PATRON_EMAIL` y `esEmailValido(valor)`; migrar
      `src/pages/admin/UsuarioFormPage.tsx` y `src/pages/usuario/ClienteFormPage.tsx` para usarlo,
      sin cambiar el comportamiento

**Checkpoint**: tipos y validación listos; las historias pueden empezar.

---

## Phase 3: User Story 1 - Editar mi perfil (P1) — H10 🎯 MVP

**Goal**: consultar los datos de la cuenta, editar nombre, email y, opcionalmente, contraseña.

**Independent Test**: con `user`, abrir Perfil, cambiar nombre y email, guardar y recargar; repetir
cambiando la contraseña y comprobar el acceso con la nueva; repetir cancelando.

- [X] T005 [US1] Crear `src/api/perfilService.ts` con `obtenerPerfil()` (`GET /api/perfil`) y
      `actualizarPerfil(datos)` (`PUT /api/perfil`), ambos devolviendo `Usuario` y sin enviar `id`
      ni `usuarioId`; exportarlo en `src/api/index.ts`
- [X] T006 [P] [US1] Crear `src/api/perfilService.test.ts`: `GET`, `PUT` con contraseña, `PUT` sin
      ella (claves omitidas), propagación de un `400` con mapa y de un `400` con mensaje
- [X] T007 [US1] Crear `src/hooks/usePerfil.ts`: carga al montar, `perfil`, `cargando`,
      `errorCarga`, `guardando`, `errorGuardado`, `recargar` y `guardar(datos)`, que sustituye
      `perfil` con la respuesta del servidor
- [X] T008 [P] [US1] Crear `src/hooks/usePerfil.test.tsx`: carga, error de carga, guardado que
      actualiza el perfil y errores por campo del servidor
- [X] T009 [US1] Crear `src/pages/usuario/PerfilPage.tsx`: bloque de solo lectura (login, rol,
      estado, fecha de creación y último acceso) y formulario con nombre, email, contraseña y
      repetición; validación local, aviso de éxito sin salir de la pantalla, aviso general para
      errores de negocio y «Cancelar» a `/usuario`; las contraseñas vacías se omiten del `PUT`
- [X] T010 [US1] Añadir en `src/router/AppRouter.tsx` la ruta `/usuario/perfil` y retirar su
      marcador de `SectionUnavailablePage`
- [X] T011 [P] [US1] Crear `src/pages/usuario/PerfilPage.test.tsx`: solo lectura, obligatorios,
      email inválido, contraseña corta y no coincidente, guardado con aviso, error por campo del
      servidor, aviso de email duplicado y cancelación

**Checkpoint**: US1 funcional y demostrable sin US2.

---

## Phase 4: User Story 2 - Editar mis datos de facturación (P2) — H11

**Goal**: consultar y editar los datos fiscales, el tipo de entidad y los valores por defecto.

**Independent Test**: con `user` sin datos, abrir Datos de Facturación, rellenarlos, elegir tipo,
IVA y forma de pago, guardar y recargar; vaciar un campo opcional y comprobar que queda vacío.

- [X] T012 [P] [US2] Añadir en `src/api/tipoIVAService.ts` `listarTiposIVAActivos()`
      (`GET /api/tipos-iva/activos`) y exportarla en `src/api/index.ts`
- [X] T013 [P] [US2] Añadir en `src/api/tipoIVAService.test.ts` el caso de
      `GET /api/tipos-iva/activos`
- [X] T014 [P] [US2] Crear `src/api/datosFacturacionService.ts` con `obtenerDatosFacturacion()`
      (`404` con cuerpo vacío → `null`; cualquier otro `404` se propaga) y
      `guardarDatosFacturacion(datos)` (`PUT` con el objeto completo); exportarlo en
      `src/api/index.ts`
- [X] T015 [P] [US2] Crear `src/api/datosFacturacionService.test.ts`: `GET` con datos, `404` vacío,
      `404` con cuerpo que se propaga, `PUT` completo con `null` y `400` de negocio
- [X] T016 [US2] Crear `src/hooks/useDatosFacturacion.ts`: carga al montar con `datos` a `null`
      cuando no hay registro, `cargando`, `errorCarga`, `guardando`, `errorGuardado`, `recargar` y
      `guardar(datos)`
- [X] T017 [P] [US2] Crear `src/hooks/useDatosFacturacion.test.tsx`: sin datos, carga, guardado y
      error de carga
- [X] T018 [US2] Crear `src/hooks/useCatalogosFacturacion.ts`: con el usuario de `useAuth()`,
      cargar en paralelo `listarTiposIVAActivos()` y `listarFormasPago(usuarioId, true)`; exponer
      `tiposIVA`, `formasPago`, `cargando`, `error` y `recargar`
- [X] T019 [P] [US2] Crear `src/hooks/useCatalogosFacturacion.test.tsx`: carga de ambos catálogos,
      error, reintento y ausencia de usuario
- [X] T020 [US2] Crear `src/pages/usuario/DatosFacturacionPage.tsx`: nueve campos de texto y tres
      `Dropdown` (tipo de entidad, IVA y forma de pago con `showClear`); todos opcionales, vacíos a
      `null`, aviso informativo si no hay datos, validación de longitudes y email, aviso de éxito
      sin salir y «Cancelar» a `/usuario`
- [X] T021 [US2] Añadir en `src/router/AppRouter.tsx` la ruta `/usuario/datos-facturacion` y retirar
      su marcador
- [X] T022 [P] [US2] Crear `src/pages/usuario/DatosFacturacionPage.test.tsx`: formulario vacío,
      longitudes, email, guardado completo con `null`, limpiar un valor por defecto, error de
      catálogos y cancelación

**Checkpoint**: las dos historias completas y verificables por separado.

---

## Phase 5: Polish y aspectos transversales

- [X] T023 [P] Revisión de accesibilidad en `src/pages/usuario/PerfilPage.tsx` y
      `src/pages/usuario/DatosFacturacionPage.tsx`: etiquetas, `aria-invalid`, `aria-describedby`,
      foco en el primer error y navegación por teclado
- [ ] T024 [P] Actualizar `specs/004-perfil-datos-fiscales/quickstart.md` con los resultados de los
      23 escenarios y cualquier ajuste
- [X] T025 Ejecutar `npm run lint`, `npm run build` y `npm test` y corregir lo que falle; anotar la
      evidencia en `specs/004-perfil-datos-fiscales/plan.md`
- [ ] T026 Revisión humana final: comprobar los seis principios de
      `.specify/memory/constitution.md`, validar las dos pantallas y decidir la enmienda
      **PATCH 1.0.1** propuesta en `plan.md` (H10/H11 ya verificadas)

---

## Dependencies y orden

```
T001,T002 → T003,T004
T003,T004 → US1 (T005..T011)  ← MVP
T003,T004 → US2 (T012..T022)
US1,US2 → Polish (T023..T026)
```

- T005 antes que T006; T007 antes que T008; T009 antes que T011.
- T012 y T014 son independientes entre sí; T016 depende de T014 y T018 de T012.
- T010 y T021 modifican el mismo fichero (`AppRouter.tsx`): no pueden ejecutarse en paralelo.
- T020 depende de T016 y T018; T022 de T020.
- US2 no depende de US1: puede implementarse en paralelo con otra persona.

## Parallel execution examples

```text
# Setup
T001 + T002
# Foundational
T003 + T004
# US1
T005 → T006 + T007 → T008 + T009 → T010 + T011
# US2
T012 + T014 → T013 + T015 + T016 + T018 → T017 + T019 → T020 → T021 + T022
# Cierre
T023 + T024 + T025 → T026
```

## Implementation strategy

- **MVP**: US1 (T001–T011). Es la única forma que tiene el usuario de corregir su cuenta y valida el
  patrón completo (servicio, hook, formulario, ruta y pruebas).
- **Incremento 2**: US2, que reutiliza el patrón y añade los desplegables, la sustitución completa y
  el caso «sin datos».
- **Cierre**: accesibilidad, verificación real, resultados manuales y revisión humana.

## Notes

- La constitución v1.0.0 aún describe H10/H11 como no verificadas; la enmienda PATCH 1.0.1 queda
  pendiente de aprobación humana (T026) y no debe aplicarse sin ella.
- Los escenarios manuales de `quickstart.md` requieren backend y navegador; no se dan por
  verificados hasta ejecutarlos.
- `[P]` exige ficheros distintos y ninguna dependencia pendiente; las tareas de prueba no se marcan
  como completadas si fallan. Siguiendo el patrón de 002 y 003, cada prueba se escribe junto a su
  implementación y debe fallar antes de darla por buena.
