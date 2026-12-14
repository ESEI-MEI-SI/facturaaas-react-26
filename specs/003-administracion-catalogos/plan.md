# Implementation Plan: Administración de usuarios y catálogos

**Branch**: `003-administracion-catalogos` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-administracion-catalogos/spec.md`

## Summary

Tres áreas de administración para el rol `ADMINISTRADOR`, con la misma forma cada una: un
listado con estados y acciones, un formulario de alta/edición y un servicio propio. Usuarios
permite crear, cambiar rol y estado y desactivar; tipos de IVA y formas de pago permiten crear,
editar y desactivar. Las formas de pago se gestionan para un usuario elegido en un selector
guardado en la URL.

Enfoque: reutilizar la infraestructura existente (Axios, `ApiError`, contexto de sesión, layout,
router, `CampoTexto`, `DataTable`, patrón de aviso de éxito) y añadir tres servicios, seis hooks,
seis páginas y un diálogo de confirmación reutilizable. Sin dependencias nuevas.

## Technical Context

**Language/Version**: TypeScript 5.9 `strict`, React 19.3.1, Vite 8.4.

**Primary Dependencies**: `react`, `react-dom`, `react-router-dom` 7.18.7, `axios` 1.22,
`primereact` 10.9.9. Ninguna nueva.

**Storage**: ninguna nueva; sesión en `sessionStorage` (001). El usuario elegido en formas de pago
vive en el query param `usuarioId`.

**Testing**: Vitest 4.1 + Testing Library + jsdom.

**Target Platform**: navegador de escritorio; Vite en 5173.

**Project Type**: SPA única en `src/`, backend externo.

**Performance Goals**: listas de administración pequeñas; sin objetivos más allá de una respuesta
perceptible (sin paginación, como el resto).

**Constraints**: solo `ADMINISTRADOR`; borrado lógico exclusivamente; alta fuerza estado activo y
rol `USUARIO`; edición de usuario solo aplica rol y estado pero exige el DTO completo; formas de
pago requieren propietario; sin unicidad de descripciones.

**Scale/Scope**: 9 rutas, 6 páginas, 6 hooks, 3 servicios, 1 diálogo compartido y 15 ficheros de
prueba.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Resultado | Cómo lo cumple el plan |
| --- | --- | --- |
| I. Backend externo e inmutable | PASS | Solo operaciones verificadas de §5.2, §5.3 y §5.5; sin campos, estados ni borrados inventados |
| II. Trazabilidad H1–H16 | PASS | Cada requisito conserva H3–H8 y el plan lo propaga a ruta, fichero y prueba |
| III. Separación de capas | PASS | Los servicios concentran rutas y Axios; páginas y componentes solo usan hooks |
| IV. Tipado y estados completos | PASS | DTO explícitos; carga, error, vacío, éxito, confirmación y guardado definidos |
| V. Sesión JWT justificada | PASS | Sin cambios; `403` con cuerpo se trata como permisos y no cierra sesión |
| VI. Accesibilidad, pruebas, simplicidad | PASS | Formularios manuales, diálogo accesible, 15 ficheros de prueba, sin dependencias nuevas |

No hay violaciones que justificar. Resultado: **PASS**.

## Project Structure

### Documentation (this feature)

```text
specs/003-administracion-catalogos/
├── plan.md              # Este fichero
├── research.md          # Fase 0: decisiones y alternativas
├── data-model.md        # Fase 1: tipos, validaciones y estados
├── quickstart.md        # Fase 1: 26 escenarios de validación
├── contracts/
│   └── admin-api.md     # Contrato de los tres servicios
├── checklists/
│   └── requirements.md  # Calidad de la especificación
└── tasks.md             # Fase 2 (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── api/
│   ├── usuarioService.ts          # NUEVO: listar, obtener, crear, actualizar, desactivar
│   ├── tipoIVAService.ts          # NUEVO
│   ├── formaPagoService.ts        # NUEVO
│   ├── usuarioService.test.ts     # NUEVO
│   ├── tipoIVAService.test.ts     # NUEVO
│   ├── formaPagoService.test.ts   # NUEVO
│   ├── types.ts                   # MOD: entradas de usuario, TipoIVA y FormaPago
│   └── index.ts                   # MOD: exporta los servicios y tipos
├── hooks/
│   ├── useUsuarios.ts             # NUEVO: lista ordenada por login + desactivar
│   ├── useUsuario.ts              # NUEVO: alta/edición de usuario
│   ├── useTiposIVA.ts             # NUEVO: lista ordenada por porcentaje + desactivar
│   ├── useTipoIVA.ts              # NUEVO: alta/edición de tipo de IVA
│   ├── useFormasPago.ts           # NUEVO: lista por usuario + desactivar
│   ├── useFormaPago.ts            # NUEVO: alta/edición de forma de pago
│   └── (seis ficheros *.test.tsx)
├── components/ui/
│   └── ConfirmacionDesactivacion.tsx  # NUEVO: Dialog reutilizable
├── pages/admin/
│   ├── UsuariosPage.tsx           # NUEVO: tabla, confirmación y acciones
│   ├── UsuarioFormPage.tsx        # NUEVO: alta y edición
│   ├── TiposIVAPage.tsx           # NUEVO
│   ├── TipoIVAFormPage.tsx        # NUEVO
│   ├── FormasPagoPage.tsx         # NUEVO: selector de usuario + tabla
│   ├── FormaPagoFormPage.tsx      # NUEVO
│   └── (seis ficheros *.test.tsx)
├── router/AppRouter.tsx           # MOD: nueve rutas y fin de los marcadores de admin
└── styles/app.css                 # MOD: tabla de administración y diálogo
```

**Structure Decision**: se mantiene la estructura por capas; cada área repite el patrón ya probado
en clientes. No se crea una abstracción genérica de CRUD porque cada área tiene reglas distintas
(propietario, campos de solo lectura, estados forzados) que se perderían.

## Diseño

### Rutas

| Ruta | Pantalla |
| --- | --- |
| `/admin/usuarios` | `UsuariosPage` |
| `/admin/usuarios/nuevo` | `UsuarioFormPage` |
| `/admin/usuarios/:id` | `UsuarioFormPage` |
| `/admin/tipos-iva` | `TiposIVAPage` |
| `/admin/tipos-iva/nuevo` | `TipoIVAFormPage` |
| `/admin/tipos-iva/:id` | `TipoIVAFormPage` |
| `/admin/formas-pago` | `FormasPagoPage` (selector; `?usuarioId=`) |
| `/admin/formas-pago/nuevo` | `FormaPagoFormPage` (alta; `?usuarioId=`) |
| `/admin/formas-pago/:id` | `FormaPagoFormPage` (edición) |

Todas cuelgan de `ProtectedRoute rolRequerido="ADMINISTRADOR"` y del `MainLayout`. Los marcadores
`SectionUnavailablePage` del área de administración desaparecen.

### Servicios

Firmas y reglas en `contracts/admin-api.md`. Los tres devuelven datos del dominio, no
`AxiosResponse`, y no capturan errores.

### Hooks

- **Lista** (`useUsuarios`, `useTiposIVA`, `useFormasPago`): cargan al montar, ordenan (login,
  porcentaje, descripción), exponen `cargando`, `error`, `recargar` y `desactivar(id)`, que llama
  al servicio y recarga.
- **Ficha** (`useUsuario`, `useTipoIVA`, `useFormaPago`): cargan por `id` cuando lo hay, exponen
  `guardando`, `errorCarga`, `errorGuardado` y `guardar(datos)` para alta o edición.

### Páginas y componentes

- **Listados**: `DataTable` sin paginador + `Tag` para el estado + acciones «Editar» y «Borrar».
  «Borrar» abre `ConfirmacionDesactivacion` con el nombre; en usuarios se deshabilita para la propia
  cuenta.
- **Formularios**: campos controlados con `CampoTexto`, `Dropdown` (rol, estado), `InputNumber`
  (porcentaje, pagos, periodicidad) y `Password` en el alta de usuario. En edición de usuario,
  login/nombre/email son de solo lectura y se envían igualmente.
- **Formas de pago**: `Dropdown` de usuarios en el listado; el elegido viaja en `usuarioId` y el
  alta lo exige. En edición el propietario se muestra fijo.

### Estados de interfaz

| Pantalla | Carga | Error | Vacío | Éxito |
| --- | --- | --- | --- | --- |
| Listado | `DataTable loading` | Aviso + reintentar | Mensaje por área + crear | Tabla + aviso |
| Formulario | Progreso en edición | Aviso o campos | — | Vuelta al listado con mensaje |
| Confirmación | — | — | — | Diálogo con nombre y acciones |

### Validaciones visibles

Obligatoriedad, longitudes y rangos del contrato (ver `data-model.md`). En el alta, el estado y el
rol fijados por el servidor se muestran deshabilitados. No se validan reglas que el backend no
imponga ni se exige unicidad en los catálogos.

### Manejo de errores

`toApiError`: `400` con mapa → mensajes por campo; `400` con mensaje → aviso (duplicados, no
encontrado); `403` con cuerpo → permisos; `403` vacío → interceptor; `5xx`/red → reintento.

### Pruebas

Quince ficheros (ver `quickstart.md` §4): servicio, hooks y páginas de cada área; la confirmación,
el selector y la autodesactivación se cubren desde las páginas.

## Trazabilidad

| Historia | Requisitos | Ficheros | Verificación |
| --- | --- | --- | --- |
| H3, H4 | FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-026 | `usuarioService.ts`, `useUsuarios.ts`, `useUsuario.ts`, `UsuariosPage.tsx`, `UsuarioFormPage.tsx` | `usuarioService.test.ts`, `useUsuarios.test.tsx`, `useUsuario.test.tsx`, `UsuariosPage.test.tsx`, `UsuarioFormPage.test.tsx`, quickstart 1–10 |
| H5, H6 | FR-014, FR-015, FR-016, FR-017, FR-018, FR-019 | `tipoIVAService.ts`, `useTiposIVA.ts`, `useTipoIVA.ts`, `TiposIVAPage.tsx`, `TipoIVAFormPage.tsx` | `tipoIVAService.test.ts`, `useTiposIVA.test.tsx`, `useTipoIVA.test.tsx`, `TiposIVAPage.test.tsx`, `TipoIVAFormPage.test.tsx`, quickstart 11–16 |
| H7, H8 | FR-020, FR-021, FR-022, FR-023, FR-024, FR-025 | `formaPagoService.ts`, `useFormasPago.ts`, `useFormaPago.ts`, `FormasPagoPage.tsx`, `FormaPagoFormPage.tsx` | `formaPagoService.test.ts`, `useFormasPago.test.tsx`, `useFormaPago.test.tsx`, `FormasPagoPage.test.tsx`, `FormaPagoFormPage.test.tsx`, quickstart 17–23 |
| H3–H8 | FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-027 | `ConfirmacionDesactivacion.tsx`, `AppRouter.tsx`, hooks, `navigation.ts` | pruebas de páginas, quickstart 24–26 |

## Complexity Tracking

Sin violaciones de la constitución. Decisiones con impacto fuera de lo trivial:

| Decisión | Motivo | Alternativa descartada |
| --- | --- | --- |
| Repetir el patrón servicio + 2 hooks + 2 páginas por área | Cada área tiene reglas propias; una abstracción común las ocultaría (R1) | Hook genérico de recurso |
| Propietario de formas de pago en el query param | Sobrevive a recargas y permite enlaces directos (R4) | Estado local o selector dentro del formulario |
| Campos de solo lectura del usuario enviados sin cambios | El DTO del servidor los exige aunque no los aplique (R5) | Omitirlos (falla con `400`) |

## Re-evaluación tras el diseño

| Principio | Resultado | Nota |
| --- | --- | --- |
| I | PASS | Nueve rutas y tres servicios sobre operaciones verificadas |
| II | PASS | Trazabilidad completa H3–H8 → FR → ficheros → pruebas |
| III | PASS | `api/` concentra transporte; páginas solo usan hooks |
| IV | PASS | DTO explícitos y estados definidos por pantalla |
| V | PASS | Sin cambios de sesión; `403` con cuerpo no cierra sesión |
| VI | PASS | Diálogo accesible, 15 ficheros de prueba, sin dependencias nuevas |

## Resultado de la verificación (2026-12-14)

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores ni avisos |
| `npm run build` | Correcto; sin errores de tipos |
| `npm test` | 127 pruebas en verde en 27 ficheros (64 antes de esta funcionalidad) |
| Escenarios manuales de `quickstart.md` | **Pendientes**: requieren navegador y backend en marcha |
| Prueba contra el backend real desde el navegador | **No realizada** |

## Preguntas pendientes

No quedan dudas de producto: las cuatro del spec se cerraron en la aclaración del 2026-12-14
(selector de usuario, autodesactivación bloqueada, confirmación y orden fijo). Queda una decisión
de interfaz ya resuelta en el plan: en las altas, el estado y el rol que el servidor fuerza se
muestran deshabilitados con una nota (R6).
