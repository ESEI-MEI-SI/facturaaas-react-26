# Implementation Plan: Gestión de clientes

**Branch**: `002-gestion-clientes` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-gestion-clientes/spec.md`

## Summary

Sección **Clientes** para el rol `USUARIO`: listado de los clientes propios con filtro por nombre
o localidad, alta y edición en un formulario único, sin borrado. La lista se ordena
alfabéticamente en el cliente porque el servidor no garantiza orden; el filtro se aplica con una
acción explícita y se limpia al volver de guardar, para que el cliente guardado siempre se vea.

Enfoque técnico: reutilizar la infraestructura de la funcionalidad 001 (cliente Axios, contexto de
sesión, layout y router), añadir un `clienteService` con cuatro operaciones, dos hooks de dominio
(`useClientes` y `useCliente`), dos páginas y tres rutas anidadas. Sin dependencias nuevas.

## Technical Context

**Language/Version**: TypeScript 5.9 en modo `strict`, React 19.3.1, Vite 8.4.

**Primary Dependencies**: `react`, `react-dom`, `react-router-dom` 7.18.7, `axios` 1.22,
`primereact` 10.9.9. Ninguna dependencia nueva.

**Storage**: ninguna nueva. La sesión sigue en `sessionStorage` (funcionalidad 001) y el
`usuarioId` se toma de `useAuth()`.

**Testing**: Vitest 4.1 + Testing Library + jsdom, ya instalados (D1 aprobada en la 001).

**Target Platform**: navegador de escritorio; Vite en el puerto 5173.

**Project Type**: SPA única en `src/`, backend externo.

**Performance Goals**: encontrar un cliente por nombre o localidad en menos de 15 s (SC-001). El
backend devuelve todos los clientes; no hay objetivos de volumen en este corte.

**Constraints**: sin borrado; sin paginación; la edición sustituye el registro completo; el NIF no
es único; el propietario se toma de la sesión; `403` con cuerpo es permiso y `403` vacío es sesión;
`400` con mapa son errores por campo.

**Scale/Scope**: 3 rutas, 2 páginas, 2 hooks, 1 servicio, 9 campos de cliente y 6 ficheros de
prueba.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Resultado | Cómo lo cumple el plan |
| --- | --- | --- |
| I. Backend externo e inmutable | PASS | Solo se consumen las cuatro operaciones verificadas de `/api/clientes`; no se añaden filtros, campos ni reglas |
| II. Trazabilidad H1–H16 | PASS | Cada requisito conserva H12/H13 y el plan lo propaga a ruta, fichero y prueba |
| III. Separación de capas | PASS | `clienteService` es el único que conoce las rutas; páginas y componentes no importan Axios ni URLs |
| IV. Tipado y estados completos | PASS | `Cliente`/`ClienteInput` explícitos, sin `any`; carga, error, vacío (dos clases), éxito y guardado definidos |
| V. Sesión JWT justificada | PASS | Sin cambios en la sesión; el `403` con cuerpo se trata como permiso y no cierra sesión |
| VI. Accesibilidad, pruebas, simplicidad | PASS | Validación manual, tabla accesible, seis ficheros de prueba y sin dependencias nuevas |

No hay violaciones que justificar. Resultado: **PASS**.

## Project Structure

### Documentation (this feature)

```text
specs/002-gestion-clientes/
├── plan.md              # Este fichero
├── research.md          # Fase 0: decisiones y alternativas
├── data-model.md        # Fase 1: entidades, validaciones y estados
├── quickstart.md        # Fase 1: guía de validación (20 escenarios)
├── contracts/
│   └── clientes-api.md  # Contrato del servicio frente al backend
├── checklists/
│   └── requirements.md  # Calidad de la especificación
└── tasks.md             # Fase 2 (/speckit.tasks, no lo crea este comando)
```

### Source Code (repository root)

```text
src/
├── api/
│   ├── apiErrors.ts          # NUEVO: sustituye a httpError.ts; ApiError con `campos`
│   ├── apiErrors.test.ts     # Renombrado desde httpError.test.ts
│   ├── clienteService.ts     # NUEVO: las cuatro operaciones
│   ├── clienteService.test.ts# NUEVO
│   ├── axiosClient.ts        # MOD: import del traductor
│   ├── types.ts              # MOD: Cliente, ClienteInput y ApiError
│   └── index.ts              # MOD: exporta el servicio y los tipos nuevos
├── context/
│   └── AuthProvider.tsx      # MOD: usa ApiError/toApiError (sin cambio de comportamiento)
├── hooks/                    # NUEVA carpeta
│   ├── useClientes.ts        # NUEVO: lista, filtro, orden, carga y error
│   ├── useCliente.ts         # NUEVO: ficha, alta, edición y errores por campo
│   └── index.ts              # NUEVO
├── pages/usuario/
│   ├── ClientesPage.tsx      # NUEVO: listado + filtro + acciones
│   ├── ClienteFormPage.tsx   # NUEVO: alta y edición compartidas
│   ├── ClientesPage.test.tsx # NUEVO
│   └── ClienteFormPage.test.tsx # NUEVO
├── router/
│   └── AppRouter.tsx         # MOD: tres rutas de clientes y exclusión del placeholder
├── components/layout/RoleNav.tsx  # sin cambios: «Clientes» ya está en el menú
└── styles/app.css            # MOD: estilos de tabla, filtro y formulario
```

Documentación de la funcionalidad 001 a actualizar por el renombrado de errores:
`specs/001-auth-role-navigation/data-model.md`, `plan.md` y `contracts/auth-service.md` (solo el
nombre del tipo).

**Structure Decision**: se mantiene la estructura por capas existente. Aparece `hooks/` porque por
fin hay datos de dominio reutilizables; en la 001 no había ninguno.

## Diseño

### Rutas

| Ruta | Guarda | Pantalla |
| --- | --- | --- |
| `/usuario/clientes` | `USUARIO` | `ClientesPage` |
| `/usuario/clientes/nuevo` | `USUARIO` | `ClienteFormPage` (alta) |
| `/usuario/clientes/:id` | `USUARIO` | `ClienteFormPage` (edición) |

Las rutas del resto de secciones pendientes se siguen generando desde `navigation.ts`, excluyendo
`clientes`.

### Servicio

```ts
listarClientes(usuarioId, patron?)
obtenerCliente(id)
crearCliente(usuarioId, datos)
actualizarCliente(id, datos)
```

Detalle y parámetros en `contracts/clientes-api.md`.

### Hooks

- `useClientes()`: `clientes` ordenados, `cargando`, `error`, `buscar(texto)`, `limpiar()`,
  `recargar()`. Guarda el **filtro aplicado**, no el texto que se escribe.
- `useCliente(id?)`: `cliente`, `cargando`, `guardando`, `errorCarga`, `errorGuardado`,
  `erroresCampo`, `guardar(datos)` y `recargar()`. En el alta añade el `usuarioId` de la sesión; en
  la edición envía el objeto completo sin propietario.

### Páginas y componentes

- **`ClientesPage`**: título, botón «Nuevo cliente», formulario de filtro (`InputText`, «Buscar»,
  «Limpiar»), aviso de éxito, y `DataTable` con columnas nombre, NIF, localidad, provincia, email,
  teléfono y acciones («Editar»). Sin `paginator`.
- **`ClienteFormPage`**: formulario manual con los nueve campos, errores por campo, botones
  «Guardar» y «Cancelar». En edición carga el cliente y muestra el progreso; si no hay acceso,
  avisa y vuelve al listado.

### Estados de interfaz

| Pantalla | Carga | Error | Vacío | Éxito |
| --- | --- | --- | --- | --- |
| Listado | `DataTable loading` | Aviso + reintentar | Sin clientes / sin coincidencias | Tabla + aviso de confirmación |
| Formulario | Progreso en edición | Aviso o mensajes por campo | — | Vuelta al listado con mensaje |

### Validaciones visibles

Obligatoriedad de `nombre` y `nif`; longitudes máximas del DTO; formato de email. **No** se valida
formato de NIF, teléfono ni cuenta bancaria, ni unicidad de NIF. Mensajes en español y foco en el
primer campo inválido.

### Manejo de errores

`toApiError` traduce: `400` con mapa → `validation` con `campos`; `400` con mensaje → `business`;
`403` con cuerpo → `permissions` (aviso y vuelta al listado); `403` vacío → lo gestiona el
interceptor (cierre de sesión); `5xx`/sin respuesta → `server`/`network` con reintento.

### Pruebas

| Fichero | Qué cubre |
| --- | --- |
| `api/clienteService.test.ts` | Parámetros, `patron` omitido, alta con propietario, edición sin él |
| `api/apiErrors.test.ts` | Mapa de errores y `campos` |
| `hooks/useClientes.test.tsx` | Carga, orden, filtro, limpiar, error, vacío |
| `hooks/useCliente.test.tsx` | Carga, permisos, alta, edición, errores por campo |
| `pages/usuario/ClientesPage.test.tsx` | Estados, filtro, navegación, aviso |
| `pages/usuario/ClienteFormPage.test.tsx` | Validaciones, cancelar, guardar, errores del servidor |

## Trazabilidad

| Historia | Requisito | Ruta / fichero | Verificación |
| --- | --- | --- | --- |
| H12 | FR-001, FR-002, FR-021, FR-022 | `pages/usuario/ClientesPage.tsx`, `hooks/useClientes.ts` | `ClientesPage.test.tsx`, quickstart 1–2 |
| H12 | FR-003, FR-004, FR-005 | `hooks/useClientes.ts`, `ClientesPage.tsx` | `useClientes.test.tsx`, quickstart 3–6 |
| H12 | FR-006 | `ClientesPage.tsx`, `ClienteFormPage.tsx` | quickstart 20 |
| H12, H13 | FR-007, FR-008, FR-009, FR-010, FR-011 | `api/clienteService.ts`, `ClienteFormPage.tsx`, `hooks/useCliente.ts` | `ClienteFormPage.test.tsx`, `clienteService.test.ts`, quickstart 7–11 |
| H13 | FR-012, FR-013, FR-014, FR-015, FR-019 | `hooks/useCliente.ts`, `ClienteFormPage.tsx`, `ClientesPage.tsx` | `useCliente.test.tsx`, quickstart 12–16 |
| H12, H13 | FR-016, FR-017, FR-018, FR-020 | `api/apiErrors.ts`, `hooks/*`, `pages/usuario/*` | `apiErrors.test.ts`, quickstart 17–19 |

## Complexity Tracking

Sin violaciones de la constitución. Decisión con impacto fuera de la funcionalidad:

| Decisión | Motivo | Alternativa descartada |
| --- | --- | --- |
| Renombrar `AuthError`/`toAuthError` a `ApiError`/`toApiError` y añadir `campos` | Un segundo dominio necesita el mismo mapa de errores y los mensajes por campo; duplicarlo crearía dos copias del contrato | Traductor paralelo `toClienteError` (R1) |

El resto de decisiones (orden en el hook, tabla sin paginación, formulario único) están en
`research.md` y no afectan a otras funcionalidades.

## Re-evaluación tras el diseño

| Principio | Resultado | Nota |
| --- | --- | --- |
| I | PASS | Cuatro operaciones verificadas; ningún campo ni filtro inventado |
| II | PASS | Tabla de trazabilidad completa |
| III | PASS | `api/` concentra rutas y transporte; las páginas solo usan hooks |
| IV | PASS | Tipos explícitos y estados de lista/formulario definidos |
| V | PASS | El `403` con cuerpo no cierra sesión |
| VI | PASS | Seis ficheros de prueba y sin dependencias nuevas |

## Preguntas pendientes

1. **Consulta previa**: el plan abre directamente el formulario editable al elegir un cliente, como
   describe H13. Si se quisiera una vista de solo lectura, sería una pantalla adicional (duda del
   spec).
2. **Cliente ajeno**: el aviso no mostrará el identificador solicitado, para no revelar si el
   cliente existe. Es la propuesta del spec.
3. **Renombrado de errores**: ejecutado antes de empezar la implementación; el `tasks.md` lo
   refleja en su nota previa.

## Resultado de la verificación (2026-12-14)

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores ni avisos |
| `npm run build` | Correcto; sin errores de tipos |
| `npm test` | 64 pruebas en verde en 12 ficheros |
| Escenarios manuales de `quickstart.md` | **Pendientes**: requieren navegador y backend en marcha |
| Prueba contra el backend real desde el navegador | **No realizada** |
