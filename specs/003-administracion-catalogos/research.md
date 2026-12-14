# Research: Administración de usuarios y catálogos

**Feature**: `003-administracion-catalogos` | **Fecha**: 2026-12-14 | **Fase**: 0

Decisiones técnicas que resuelven los huecos del contexto. Se apoya en la infraestructura ya
existente de las funcionalidades 001 y 002.

---

## R1. Un patrón repetido por área: servicio, dos hooks, dos páginas

**Decision**: cada área sigue la misma forma:

| Área | Servicio | Hook de lista | Hook de ficha | Páginas |
| --- | --- | --- | --- | --- |
| Usuarios | `usuarioService` | `useUsuarios` | `useUsuario(id?)` | `UsuariosPage`, `UsuarioFormPage` |
| Tipos de IVA | `tipoIVAService` | `useTiposIVA` | `useTipoIVA(id?)` | `TiposIVAPage`, `TipoIVAFormPage` |
| Formas de pago | `formaPagoService` | `useFormasPago(usuarioId)` | `useFormaPago(id?)` | `FormasPagoPage`, `FormaPagoFormPage` |

**Rationale**: es el mismo esquema que ya funciona en clientes (servicio + hook de lista + hook de
ficha + listado + formulario). Repetirlo tres veces es preferible a inventar una abstracción
genérica de CRUD: cada área tiene reglas propias (campos no editables, propietario, estado forzado
al crear) que una abstracción ocultaría.

**Alternatives considered**:
- Un hook genérico `useRecurso(url)`: mezcla transporte y dominio y obliga a excepciones por área.
- Una página genérica de tabla: no permite columnas, estados ni acciones distintas por área.

---

## R2. Rutas explícitas y desaparición de los marcadores de sección

**Decision**: el router declara las nueve rutas del área de administración y **elimina** el bucle
que generaba `SectionUnavailablePage` para las secciones de administración, porque ya no queda
ninguna pendiente.

| Ruta | Pantalla |
| --- | --- |
| `/admin/usuarios` | `UsuariosPage` |
| `/admin/usuarios/nuevo` | `UsuarioFormPage` (alta) |
| `/admin/usuarios/:id` | `UsuarioFormPage` (edición) |
| `/admin/tipos-iva` | `TiposIVAPage` |
| `/admin/tipos-iva/nuevo` | `TipoIVAFormPage` (alta) |
| `/admin/tipos-iva/:id` | `TipoIVAFormPage` (edición) |
| `/admin/formas-pago` | `FormasPagoPage` (con selector) |
| `/admin/formas-pago/nuevo` | `FormaPagoFormPage` (alta; `usuarioId` en la URL) |
| `/admin/formas-pago/:id` | `FormaPagoFormPage` (edición) |

**Rationale**: es la convención CRUD de `AGENTS.md` y la que ya usan los clientes. `nuevo` se
declara antes que `:id` aunque React Router prioriza rutas estáticas.

**Alternatives considered**:
- Formularios en diálogo: peor para enlaces directos y recarga.
- Mantener los marcadores: dejaría tres secciones sin implementar.

---

## R3. Desactivar desde el listado, con confirmación reutilizable

**Decision**: cada listado ofrece una acción «Borrar» que abre un componente compartido
`ConfirmacionDesactivacion` (PrimeReact `Dialog`) con el nombre del registro; al confirmar se llama
al servicio y se recarga la lista. En usuarios, la acción se deshabilita si la fila es la propia
cuenta, con el texto que lo explica.

**Rationale**: las tres áreas hacen exactamente la misma operación lógica; un componente evita
triplicar el diálogo. La protección de la propia cuenta es una salvaguarda de interfaz decidida en
la aclaración del 2026-12-14; el backend sigue permitiéndolo y sigue siendo la autoridad.

**Alternatives considered**:
- Diálogo propio en cada página: tres copias del mismo comportamiento.
- Botón con confirmación nativa (`window.confirm`): no encaja con la librería de UI ni con la
  accesibilidad del resto.

---

## R4. Formas de pago: usuario elegido en la URL

**Decision**: la sección incluye un `Dropdown` con los usuarios. El usuario elegido se guarda en el
query param `?usuarioId=`, de modo que sobrevive a la recarga y al botón atrás. «Nueva» enlaza a
`/admin/formas-pago/nuevo?usuarioId={id}`; el formulario de alta lee ese parámetro y lo envía como
propietario. En edición, el propietario se muestra como dato de solo lectura y no se envía.

**Rationale**: el backend exige `usuarioId` en el listado y en el alta, e ignora el propietario en
la edición. Guardarlo en la URL evita estado global y hace la pantalla enlazable.

**Alternatives considered**:
- Estado local del selector: se pierde al recargar y no permite enlazar a un usuario concreto.
- Selector dentro del formulario: el listado seguiría sin saber a quién consultar.

---

## R5. Edición de usuario con campos de solo lectura que sí se envían

**Decision**: en la edición de un usuario, `login`, `nombre` y `email` se muestran como campos
deshabilitados con sus valores actuales, y **se envían sin cambios** junto con `rol` y `activo`.

**Rationale**: el backend solo aplica `rol` y `activo`, pero valida el DTO completo (`login`,
`nombre`, `email`, `rol` y `activo` son obligatorios). Si el formulario no los enviara, la petición
fallaría con `400`. Enviarlos sin cambios conserva el contrato y deja claro en la interfaz qué no
se puede modificar.

**Alternatives considered**:
- No enviarlos: `400` de validación.
- Hacerlos editables: el backend los ignoraría y la persona creería que el cambio se guardó.

---

## R6. Estados forzados al crear se muestran, no se editan

**Decision**: en las altas, los controles de estado se muestran deshabilitados con el valor que
impone el servidor y una nota: usuario activo con rol `USUARIO`, tipo de IVA activo, forma de pago
activa. En las ediciones, el estado sí es editable.

**Rationale**: el backend fuerza esos valores al crear (`activo=true`, `rol=USUARIO`) e ignora lo
enviado. Mostrarlos deshabilitados evita prometer una capacidad inexistente y explica el
comportamiento.

**Alternatives considered**:
- Ocultarlos en el alta: la persona no entiende con qué estado nace el registro.
- Dejarlos editables: el valor se ignoraría en silencio.

---

## R7. Componentes de PrimeReact verificados en la versión instalada

**Decision**: `DataTable`/`Column` para listados (sin paginador, como en clientes), `Dialog` para la
confirmación, `Dropdown` para el selector de usuario y para rol/estado, `InputNumber` para
porcentaje, número de pagos y periodicidad, `InputText`/`Password` para los campos de texto,
`Tag` para estados y `Message` para avisos.

Props comprobadas en los `.d.ts` de PrimeReact 10.9.9: `Dropdown` (`value`, `options`,
`optionLabel`, `optionValue`, `onChange`, `inputId`, `placeholder`), `Dialog` (`visible`, `header`,
`footer`, `onHide`, `modal`), `InputNumber` (`value`, `onValueChange`, `min`, `max`, `showButtons`,
`inputId`), `Tag` (`value`, `severity`).

**Rationale**: no hay PrimeFlex ni PrimeIcons instalados; se mantiene el CSS propio y no se usan
clases ni iconos inexistentes.

**Alternatives considered**:
- `Calendar`/`InputMask`: no hay campos de fecha ni máscaras en estas áreas.
- Componentes nativos: romperían la coherencia visual con el resto de la aplicación.

---

## R8. Orden fijo en los hooks

**Decision**: cada hook de lista ordena antes de exponer los datos:
usuarios por `login`, tipos de IVA por `porcentaje` ascendente y formas de pago por `descripcion`,
con `localeCompare(..., 'es', { sensitivity: 'base' })` en los textos.

**Rationale**: FR-027 y el backend no garantiza orden. Ordenar en el hook mantiene la regla en un
único sitio y hace las pruebas deterministas.

**Alternatives considered**:
- Ordenar en cada página: la regla se duplicaría.
- Ordenar en el servidor: no hay parámetro de orden.

---

## R9. Errores, validaciones y mensajes

**Decision**: se reutiliza `toApiError` (`ApiError` con `campos`) y el patrón de las áreas
anteriores:

| Situación | Tratamiento |
| --- | --- |
| `400` con mapa | Mensajes por campo en el formulario |
| `400` con mensaje (login/email duplicados) | Aviso general del formulario |
| `403` con cuerpo | Aviso de permisos; no cierra sesión |
| `403` vacío | Lo gestiona el interceptor |
| `5xx` / sin respuesta | Aviso con reintento |

Los formularios validan obligatoriedad, longitudes y rangos del contrato; **no** se validan
formatos que el backend no impone (NIF no aplica aquí; login y email sí tienen reglas propias del
DTO).

**Rationale**: mantener el mismo mapa de errores en toda la aplicación y no duplicar reglas.

---

## R10. Pruebas

| Fichero | Qué cubre |
| --- | --- |
| `api/usuarioService.test.ts` | Listar, obtener, crear, actualizar con el DTO completo y desactivar |
| `api/tipoIVAService.test.ts` | Listar, obtener, crear, actualizar y desactivar |
| `api/formaPagoService.test.ts` | Listar por usuario, crear con propietario, actualizar sin él y desactivar |
| `hooks/useUsuarios.test.tsx` | Carga, orden por login, error, vacío y desactivar |
| `hooks/useUsuario.test.tsx` | Alta, edición con campos de solo lectura, errores por campo |
| `hooks/useTiposIVA.test.tsx` | Carga, orden por porcentaje, desactivar |
| `hooks/useTipoIVA.test.tsx` | Alta y edición, errores |
| `hooks/useFormasPago.test.tsx` | Carga por usuario, orden por descripción, desactivar |
| `hooks/useFormaPago.test.tsx` | Alta con propietario, edición sin él, errores |
| `pages/admin/UsuariosPage.test.tsx` | Estados, columnas, confirmación y autodesactivación bloqueada |
| `pages/admin/UsuarioFormPage.test.tsx` | Validaciones, modo edición y guardado |
| `pages/admin/TiposIVAPage.test.tsx` | Estados, columnas, confirmación |
| `pages/admin/TipoIVAFormPage.test.tsx` | Rangos, estado en edición y guardado |
| `pages/admin/FormasPagoPage.test.tsx` | Selector, listado, estados y confirmación |
| `pages/admin/FormaPagoFormPage.test.tsx` | Propietario en alta, rangos y guardado |

**Rationale**: las tres fronteras del sistema (servicio, hook, pantalla) se prueban por área; el
diálogo y el selector se cubren desde las páginas que los usan.

---

## Resumen de huecos resueltos

| Hueco | Resolución |
| --- | --- |
| Estructura por área | Servicio + dos hooks + dos páginas (R1) |
| Rutas | Nueve rutas y retirada de los marcadores (R2) |
| Borrado y confirmación | Acción en lista + diálogo compartido (R3) |
| Propietario de formas de pago | Selector con `usuarioId` en la URL (R4) |
| Campos no editables del usuario | Solo lectura, enviados sin cambios (R5) |
| Estados forzados al crear | Visibles y deshabilitados (R6) |
| Componentes de UI | Verificados en la versión instalada (R7) |
| Orden de listados | En los hooks (R8) |
| Errores y validaciones | Traductor común y reglas del contrato (R9) |
| Pruebas | Quince ficheros por frontera y área (R10) |
