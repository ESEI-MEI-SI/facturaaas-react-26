# Research: Gestión de clientes

**Feature**: `002-gestion-clientes` | **Fecha**: 2026-12-14 | **Fase**: 0

Decisiones técnicas que resuelven los huecos del contexto. Cada una indica la alternativa
descartada y el motivo.

---

## R1. Un solo modelo de error para toda la API

**Decision**: generalizar la traducción de errores existente: `AuthError`/`toAuthError` pasan a
`ApiError`/`toApiError` en `src/api/apiErrors.ts`, y `ApiError` incorpora `campos:
Record<string,string>` con los mensajes por campo del `400` de validación. `AuthProvider` y sus
pruebas se actualizan al nuevo nombre, sin cambiar comportamiento.

**Rationale**: la gestión de clientes necesita exactamente el mismo mapa de errores que el login
—`400` con mapa, `400` con mensaje, `403` con cuerpo, `403` vacío, `5xx` y sin respuesta— más los
mensajes por campo, que el login no usaba. Duplicar el traductor en un segundo dominio obligaría a
mantener dos copias del contrato de errores; renombrar es mecánico y las pruebas existentes
verifican que el comportamiento no cambia.

**Alternatives considered**:
- Mantener `toAuthError` y añadir `toClienteError`: dos copias del mismo mapa, riesgo de que una
  se quede atrás cuando cambie el backend.
- Traducir dentro de cada página: repite el mapa en cada pantalla y devuelve la lógica de
  transporte a la capa de presentación, justo lo que evita el Principio III.

**Alcance del renombrado** (sin cambios de comportamiento): `src/api/types.ts`,
`src/api/httpError.ts` → `src/api/apiErrors.ts`, `src/api/axiosClient.ts`, `src/api/index.ts`,
`src/context/AuthProvider.tsx`, `src/api/httpError.test.ts` → `apiErrors.test.ts`. Los documentos de
la funcionalidad 001 que citan `AuthError` se actualizan en la misma tarea.

---

## R2. Capa de datos: un servicio por dominio con cuatro operaciones

**Decision**: `src/api/clienteService.ts` con:

```ts
listarClientes(usuarioId: number, patron?: string): Promise<Cliente[]>
obtenerCliente(id: number): Promise<Cliente>
crearCliente(usuarioId: number, datos: ClienteInput): Promise<Cliente>
actualizarCliente(id: number, datos: ClienteInput): Promise<Cliente>
```

**Rationale**: son las cuatro operaciones que el contrato ofrece y que H12/H13 necesitan. El
`usuarioId` del listado y del alta se pasa como parámetro explícito (lo aporta el hook desde la
sesión), no se inventa. La actualización **no** envía `usuarioId`: el backend lo ignora y el
propietario no se transfiere.

**Alternatives considered**:
- Una función `guardar(cliente)` con lógica interna para decidir alta o edición: oculta la
  diferencia de contrato (el alta necesita propietario y devuelve `201`; la edición no) y complica
  las pruebas.
- Enviar `usuarioId` también en la edición: el backend lo ignora, pero sugiere una capacidad de
  transferencia que no existe.

**Query params**: se pasan como `params` de Axios, que codifica el texto libre; no se usa
`encodeURIComponent` manual para no codificar dos veces. `patron` se omite cuando está vacío.

---

## R3. Hooks de dominio: lista y ficha como responsabilidades separadas

**Decision**: dos hooks:

- `useClientes()`: lista, filtro aplicado, carga, error, orden alfabético y operaciones
  `buscar(texto)`, `limpiar()`, `recargar()`.
- `useCliente(id?)`: carga de un cliente para editar (o ninguno en alta), `guardar(datos)`,
  `cargando`, `guardando`, `errorCarga`, `errorGuardado` y `erroresCampo`.

Ambos obtienen el `usuarioId` de `useAuth()`; las páginas no lo conocen.

**Rationale**: listar y editar tienen ciclos de vida distintos y estados distintos. Un único hook
mezclaría el filtro con el formulario y multiplicaría las dependencias de `useEffect`.

**Alternatives considered**:
- Un `useClientes` que también guarde: estado enorme y re-renderizados innecesarios.
- Cargar en las páginas: incumple la separación de capas de `AGENTS.md`.

---

## R4. Orden alfabético en el hook

**Decision**: la lista se ordena en `useClientes` con
`localeCompare(otro.nombre, 'es', { sensitivity: 'base' })`, de forma ascendente.

**Rationale**: FR-021 exige orden por nombre sin distinguir mayúsculas y el backend no garantiza
orden. `sensitivity: 'base'` compara sin distinguir mayúsculas ni acentos; es coherente con lo que
la persona espera al buscar por nombre.

**Alternatives considered**:
- Ordenar en la página: la regla quedaría duplicada si otra pantalla reutiliza el hook.
- Ordenar en el servidor: no existe parámetro de orden y no se puede inventar.

---

## R5. Interfaz: `DataTable` sin paginación y estados explícitos

**Decision**: la lista usa `DataTable` de PrimeReact con `value`, `dataKey="id"`, `loading` y
`emptyMessage`, sin `paginator` (FR-022) y sin ordenación por cabeceras (el orden es fijo por
nombre). Columnas: nombre, NIF, localidad, provincia, email, teléfono y una columna de acciones con
«Editar». El alta se abre con un botón «Nuevo cliente».

**Rationale**: `DataTable` es el componente de tabla instalado y ya usado por el proyecto; permite
mostrar carga y vacío sin inventar estados. No se ofrece borrado (H12, FR-006).

**Alternatives considered**:
- Lista de tarjetas: peor para comparar datos de varios clientes.
- Paginación en cliente: descartada en la aclaración del 2026-12-14.

**Props comprobadas** en los `.d.ts` de PrimeReact 10.9.9: `DataTable` (`value`, `dataKey`,
`loading`, `emptyMessage`), `Column` (`field`, `header`, `body`), `InputText` (`invalid`),
`Message` (`severity`, `text`), `Button` (`label`, `loading`, `severity`, `text`).

---

## R6. Formulario manual único para alta y edición

**Decision**: una sola página `ClienteFormPage` decide el modo con `useParams`: sin `id` es alta y
con `id` es edición. Estado `formData`, `errors`, `guardando`; `handleChange` por `name`;
`validar()` explícita antes de enviar. En edición se envía **el objeto completo**, incluidos los
campos vacíos.

**Rationale**: `AGENTS.md` exige formularios manuales y una sola página para alta y edición. Enviar
el objeto completo es obligatorio porque el backend sustituye el registro: omitir un campo
opcional lo borra (comprobado en el contrato y en ejecución).

**Alternatives considered**:
- Enviar solo los campos modificados: el servidor los interpretaría como nulos y se perderían
  datos.
- Dos páginas casi iguales: duplicación sin valor.

---

## R7. Rutas anidadas bajo el layout de usuario

**Decision**: añadir en `AppRouter` tres rutas dentro del bloque `USUARIO`:
`/usuario/clientes` (listado), `/usuario/clientes/nuevo` (alta) y `/usuario/clientes/:id`
(edición). La entrada de menú «Clientes» ya existe en `navigation.ts`. Las rutas de sección
pendientes se generan excluyendo `clientes`.

**Rationale**: la convención de CRUD de `AGENTS.md` es `/<recurso>`, `/<recurso>/nuevo` y
`/<recurso>/:id`. El `NavLink` de «Clientes» queda activo también en las subrutas.

**Alternatives considered**:
- Ruta modal para el formulario: pierde el enlace directo y complica la recarga.
- Mantener la sección como no disponible: no cumple H12.

---

## R8. Confirmación y filtro tras guardar

**Decision**: al guardar con éxito se navega al listado con un mensaje de confirmación en el estado
de navegación; el listado arranca **sin filtro** y muestra el mensaje una vez, limpiándolo del
estado para que no reaparezca al volver atrás.

**Rationale**: FR-014 exige que el cliente guardado sea visible; con el filtro anterior podría no
aparecer y parecer un fallo. Limpiar el estado evita mensajes fantasma.

**Alternatives considered**:
- Mantener el filtro: contradice la aclaración del 2026-12-14.
- Un *toast* global: más infraestructura para un mensaje que solo aplica al listado.

---

## R9. Errores por pantalla

| Situación | Traducción | Dónde se muestra |
| --- | --- | --- |
| `400` con mapa | `ApiError` con `campos` | Mensaje por campo en el formulario |
| `400` con `message` | `ApiError` de negocio | Aviso general del formulario |
| `403` con cuerpo | `permissions` | Aviso y vuelta al listado (ficha ajena) |
| `403` vacío | Sesión no válida | Lo gestiona el interceptor: cierre y aviso |
| `5xx` / sin respuesta | `server` / `network` | Aviso con opción de reintentar |

**Rationale**: replica el contrato verificado y evita cerrar sesión por un problema de permisos
(§6.3 de `doc/backend-context.md`).

---

## R10. Pruebas

| Fichero | Qué cubre |
| --- | --- |
| `src/api/clienteService.test.ts` | Parámetros del listado, `patron` omitido si vacío, alta con propietario, edición sin propietario, propagación de errores |
| `src/api/apiErrors.test.ts` | Mapa completo de errores, incluidos `campos` del `400` |
| `src/hooks/useClientes.test.tsx` | Carga, orden alfabético, filtro, limpiar, error y lista vacía |
| `src/hooks/useCliente.test.tsx` | Carga en edición, error de permisos, alta y edición, errores por campo |
| `src/pages/usuario/ClientesPage.test.tsx` | Estados, filtro, navegación a alta y edición, aviso de éxito |
| `src/pages/usuario/ClienteFormPage.test.tsx` | Obligatorios, longitudes, email, cancelar, guardar y errores del servidor |

**Rationale**: cubre servicio, hook y pantalla, que son las tres fronteras donde puede romperse la
funcionalidad. Se usan mocks del servicio; no se simula HTTP en las pantallas.

---

## Resumen de huecos resueltos

| Hueco | Resolución |
| --- | --- |
| Traducción de errores para un segundo dominio | `ApiError` con `campos` (R1) |
| Operaciones y parámetros | Cuatro funciones; `usuarioId` explícito solo donde el contrato lo usa (R2) |
| Estado de datos | Dos hooks separados (R3) |
| Orden de la lista | `localeCompare` con `sensitivity: base` (R4) |
| Tabla y estados | `DataTable` sin paginación (R5) |
| Alta y edición | Página única, objeto completo al guardar (R6) |
| Rutas | Tres rutas anidadas y exclusión en las secciones pendientes (R7) |
| Filtro tras guardar | Listado sin filtro y mensaje de una sola vez (R8) |
| Errores por pantalla | Mapa explícito (R9) |
| Pruebas | Seis ficheros por frontera (R10) |
