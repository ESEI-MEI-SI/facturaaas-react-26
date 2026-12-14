# Feature Specification: Administración de usuarios y catálogos

**Feature Branch**: `003-administracion-catalogos` (sin Git; directorio de especificación)

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Especifica la gestión administrativa de usuarios, tipos de IVA y formas de pago a partir de H3-H8. Separa las tres áreas funcionales si mejora la coherencia. Conserva roles, restricciones y criterios originales. Contrasta operaciones y permisos con el backend. No inventes borrado, estados ni validaciones."

## Clarifications

### Session 2026-12-14

- Q: ¿Cómo debe elegir la interfaz a qué usuario pertenecen las formas de pago que administra? →
  A: Con un selector de usuario; el administrador elige uno y gestiona las formas de pago de ese
  usuario. Las nuevas se crean para él y el propietario no cambia al editar.
- Q: ¿Debe la interfaz permitir que un administrador desactive su propia cuenta? → A: No; la
  acción se deshabilita y se explica, aunque el backend lo permita.
- Q: ¿Debe pedirse confirmación antes de desactivar un usuario, un tipo de IVA o una forma de pago?
  → A: Sí, con un diálogo que muestra el nombre del registro afectado.
- Q: ¿En qué orden deben mostrarse los listados de usuarios, tipos de IVA y formas de pago? → A:
  Orden fijo en la interfaz: usuarios por login, tipos de IVA por porcentaje ascendente y formas de
  pago por descripción.

## User Scenarios & Testing *(mandatory)*

Esta funcionalidad cubre las tres áreas de administración del menú de H2 y se organiza en tres
historias independientes, una por área, para que cada una pueda entregarse y probarse por
separado. Se apoya en seis historias de `doc/historias.md`:

- **H3** — Gestión de usuarios: listado, edición y borrado lógico.
- **H4** — Creación/edición de usuarios: datos editables, rol y estado.
- **H5** — Gestión de tipos de IVA: listado, edición y borrado lógico.
- **H6** — Creación/edición de tipos de IVA: descripción, porcentaje y estado.
- **H7** — Gestión de formas de pago: listado, edición y borrado lógico.
- **H8** — Creación/edición de formas de pago: descripción, número de pagos, periodicidad y estado.

El comportamiento del servidor se contrastó con `doc/backend-context.md` (§5.2, §5.3, §5.5 y
§12) y con el backend en ejecución el 14-12-2026. **Queda fuera de alcance** el área de usuario
final (perfil, datos de facturación, clientes, facturas y pagos), el cambio de contraseña por
parte del administrador y cualquier borrado físico: las tres áreas solo desactivan registros.

### User Story 1 - Administrar usuarios (Priority: P1) — H3, H4

Una persona con rol `ADMINISTRADOR` consulta la lista de usuarios registrados, crea usuarios
nuevos, cambia su rol o su estado y desactiva los que ya no deben acceder.

**Why this priority**: los usuarios son la base del acceso; sin esta área no se puede dar de alta a
nadie ni corregir un rol.

**Independent Test**: con `admin`, abrir Usuarios, comprobar la lista con sus datos y estado, crear
un usuario, cambiarle el rol, desactivarlo y comprobar que queda inactivo.

**Acceptance Scenarios**:

1. **Given** una persona autenticada como `ADMINISTRADOR`, **When** abre Usuarios, **Then** ve a
   todos los usuarios con login, nombre, email, fecha de creación, fecha de último acceso, rol y
   estado.
2. **Given** el listado, **When** elige crear un usuario y rellena login, contraseña inicial,
   nombre y email, **Then** el usuario se crea activo y con rol `USUARIO`, y aparece en la lista.
3. **Given** el formulario de alta, **When** intenta guardar con un login ya existente o un email
   ya usado, **Then** no se crea y se explica que ese dato ya existe.
4. **Given** el formulario de alta, **When** intenta guardar sin algún dato obligatorio, con una
   contraseña de menos de 6 caracteres o con un email mal formado, **Then** no se crea y se indica
   el campo afectado.
5. **Given** un usuario existente, **When** lo edita, **Then** solo puede cambiar su rol y su
   estado; login, nombre, email y contraseña no son editables desde esta área.
6. **Given** un usuario activo, **When** pulsa Borrar y confirma, **Then** el usuario pasa a
   inactivo y deja de poder acceder, pero sigue apareciendo en la lista.
7. **Given** un usuario inactivo, **When** lo edita y lo activa, **Then** vuelve a poder acceder.
8. **Given** la lista de usuarios, **When** la consulta mientras carga o si falla la petición,
   **Then** ve un indicador de progreso o un aviso con opción de reintentar.
9. **Given** la propia cuenta del administrador en la lista, **When** intenta desactivarla,
   **Then** la acción está deshabilitada y se explica que no puede desactivar su propia cuenta.

---

### User Story 2 - Administrar tipos de IVA (Priority: P2) — H5, H6

Una persona con rol `ADMINISTRADOR` consulta los tipos de IVA, crea nuevos, edita descripción,
porcentaje y estado, y desactiva los que ya no se usan.

**Why this priority**: sin tipos de IVA no se pueden confeccionar líneas de factura; es el catálogo
del que dependen las facturas.

**Independent Test**: con `admin`, abrir Tipos de IVA, comprobar la lista, crear un tipo, editarlo
y desactivarlo comprobando que deja de aparecer entre los activos.

**Acceptance Scenarios**:

1. **Given** una persona autenticada como `ADMINISTRADOR`, **When** abre Tipos de IVA, **Then** ve
   todos los tipos con descripción, porcentaje y estado.
2. **Given** el listado, **When** crea un tipo con descripción y porcentaje entre 0 y 100, **Then**
   se crea activo y aparece en la lista.
3. **Given** el formulario, **When** guarda sin descripción, con porcentaje fuera de 0–100 o
   negativo, **Then** no se guarda y se indica el campo.
4. **Given** un tipo existente, **When** lo edita y cambia su estado, **Then** el cambio se refleja
   en la lista.
5. **Given** un tipo activo, **When** pulsa Borrar y confirma, **Then** pasa a inactivo y deja de
   aparecer entre los tipos activos, pero sigue en la lista completa.
6. **Given** dos tipos con la misma descripción, **When** guarda el segundo, **Then** se acepta: el
   sistema no exige descripciones únicas.
7. **Given** el listado, **When** carga o falla la petición, **Then** ve progreso o un aviso con
   reintento; si no hay tipos, ve un mensaje de lista vacía.

---

### User Story 3 - Administrar formas de pago (Priority: P3) — H7, H8

Una persona con rol `ADMINISTRADOR` consulta las formas de pago, crea nuevas, edita descripción,
número de pagos, periodicidad y estado, y desactiva las que ya no se usan.

**Why this priority**: las formas de pago determinan cómo se generan los vencimientos de una
factura; es el último catálogo necesario para facturar.

**Independent Test**: con `admin`, abrir Formas de Pago, comprobar la lista, crear una forma con
dos pagos cada 30 días, editarla y desactivarla comprobando el estado en la lista.

**Acceptance Scenarios**:

1. **Given** una persona autenticada como `ADMINISTRADOR`, **When** abre Formas de Pago y elige
   un usuario en el selector, **Then** ve las formas de pago de ese usuario con descripción,
   número de pagos, periodicidad y estado.
2. **Given** el listado, **When** crea una forma con descripción, número de pagos de al menos 1 y
   periodicidad de al menos 0 días, **Then** se crea activa y aparece en la lista.
3. **Given** el formulario, **When** guarda sin descripción, con 0 pagos o con periodicidad
   negativa, **Then** no se guarda y se indica el campo.
4. **Given** una forma existente, **When** la edita y cambia su estado, **Then** el cambio se
   refleja en la lista.
5. **Given** una forma activa, **When** pulsa Borrar y confirma, **Then** pasa a inactiva y sigue
   en la lista completa.
6. **Given** dos formas con la misma descripción, **When** guarda la segunda, **Then** se acepta: el
   sistema no exige descripciones únicas.
7. **Given** el listado, **When** carga o falla la petición, **Then** ve progreso o un aviso con
   reintento; si no hay formas, ve un mensaje de lista vacía.
8. **Given** un usuario elegido en el selector, **When** crea una forma de pago, **Then** la nueva
   pertenece a ese usuario y el propietario no se puede cambiar al editarla.

---

### Edge Cases

- **Sin registros**: cada área muestra un mensaje propio y una acción para crear el primero.
- **Lista con inactivos**: los registros desactivados siguen visibles con su estado, para poder
  reactivarlos.
- **Borrado de uno mismo**: la acción de desactivar está deshabilitada para la propia cuenta del
  administrador, con un aviso; el backend no cambia.
- **Duplicados**: logins y emails de usuario son únicos; descripciones de tipos de IVA y de formas
  de pago no lo son.
- **Datos no editables**: en usuarios, login, nombre y email se muestran pero no se editan; el
  formulario los conserva al guardar.
- **Contraseña**: solo se pide al crear; no hay cambio de contraseña desde la administración.
- **Tipos de IVA activos**: un usuario final solo ve los activos; el administrador ve todos.
- **Formas de pago y propietario**: cada forma pertenece a un usuario; ver dudas abiertas.
- **Sesión caducada durante la operación**: se cierra la sesión y se pierde lo escrito.
- **Errores del servidor**: se muestran por campo o como aviso, sin perder lo introducido.

## Requirements *(mandatory)*

### Functional Requirements

**Comunes**

- **FR-001 (H3–H8)**: Las tres áreas MUST ser accesibles solo con rol `ADMINISTRADOR`; un usuario
  final MUST NOT ver sus opciones.
- **FR-002**: Cada listado MUST tratar carga, error con reintento, lista vacía y éxito.
- **FR-003**: Toda operación correcta MUST mostrar un mensaje de confirmación y reflejar el
  resultado en la lista sin recargar la página.
- **FR-004**: Toda validación fallida MUST mostrar un mensaje por campo, conservar lo escrito y
  situar el foco en el primer campo inválido.
- **FR-005**: Las acciones de desactivar MUST pedir confirmación antes de ejecutarse, mostrando el
  nombre del registro afectado.
- **FR-006**: Los textos MUST estar en español y usar el vocabulario de H3–H8 (usuarios, tipos de
  IVA, formas de pago, borrar, guardar, cancelar).

**Usuarios (H3, H4)**

- **FR-007 (H3)**: El listado MUST mostrar login, nombre, email, fecha de creación, fecha de último
  acceso, rol y estado de cada usuario.
- **FR-008 (H4)**: El alta MUST pedir login, contraseña inicial, nombre y email; la contraseña MUST
  tener al menos 6 caracteres y el email MUST tener formato válido.
- **FR-009 (H3, H4)**: El alta MUST crear siempre usuarios con rol `USUARIO` y estado activo; el rol
  no se elige en el alta y solo se cambia después, al editar.
- **FR-010 (H4)**: La edición MUST permitir cambiar únicamente el rol y el estado; login, nombre,
  email y contraseña MUST mostrarse sin posibilidad de edición.
- **FR-011 (H3)**: Borrar MUST ser lógico: el usuario pasa a inactivo, sigue en la lista y deja de
  poder acceder.
- **FR-012 (H3, H4)**: Un login o un email ya usados MUST impedir el alta y explicarse; la
  comprobación la hace el servidor.
- **FR-013**: La administración MUST NOT ofrecer cambio de contraseña de un usuario existente.
- **FR-026 (H3)**: La acción de borrar MUST estar deshabilitada cuando el usuario seleccionado sea
  la propia persona autenticada, con una explicación visible. El backend sigue siendo quien
  autoriza.
- **FR-027 (H3–H8)**: Cada listado MUST presentarse en un orden fijo en la interfaz: usuarios por
  login, tipos de IVA por porcentaje ascendente y formas de pago por descripción, sin distinguir
  mayúsculas.

**Tipos de IVA (H5, H6)**

- **FR-014 (H5)**: El listado MUST mostrar descripción, porcentaje y estado de cada tipo.
- **FR-015 (H6)**: El alta y la edición MUST pedir descripción (obligatoria) y porcentaje entre 0 y
  100 (obligatorio).
- **FR-016 (H5, H6)**: El alta MUST crear el tipo activo; el estado se cambia después, al editar.
- **FR-017 (H5)**: Borrar MUST ser lógico: el tipo pasa a inactivo, sigue en la lista completa y
  deja de aparecer entre los activos.
- **FR-018 (H5)**: La interfaz MUST permitir descripciones repetidas: el contrato no exige
  unicidad.
- **FR-019 (H6)**: El porcentaje MUST aceptar cualquier valor entre 0 y 100; los ejemplos de la
  historia (21, 10, 4, 0) no son una lista cerrada.

**Formas de pago (H7, H8)**

- **FR-020 (H7)**: El listado MUST mostrar descripción, número de pagos, periodicidad y estado.
- **FR-021 (H8)**: El alta y la edición MUST pedir descripción (obligatoria), número de pagos de al
  menos 1 y periodicidad en días de al menos 0.
- **FR-022 (H7, H8)**: El alta MUST crear la forma activa; el estado se cambia después, al editar.
- **FR-023 (H7)**: Borrar MUST ser lógico: la forma pasa a inactiva y sigue en la lista completa.
- **FR-024 (H7)**: La interfaz MUST permitir descripciones repetidas: el contrato no exige
  unicidad.
- **FR-025 (H7, H8)**: La sección MUST incluir un selector de usuario. Al elegir uno, MUST listarse
  y gestionarse las formas de pago de ese usuario, y las nuevas MUST crearse para él. El
  propietario MUST NOT cambiarse al editar.

### Key Entities

- **Usuario administrado**: cuenta de acceso con login, nombre, email, rol, estado, fecha de
  creación y fecha de último acceso. La contraseña solo se aporta al crear y nunca se muestra.
- **Tipo de IVA**: descripción, porcentaje (0–100) y estado.
- **Forma de pago**: descripción, número de pagos, periodicidad en días, estado y usuario
  propietario.
- **Estado**: activo o inactivo en las tres áreas. Desactivar es el único borrado disponible.
- **Rol**: `ADMINISTRADOR` o `USUARIO`; determina el acceso a esta área y a los menús de H2 y H9.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: el 100 % de las altas y ediciones válidas se refleja en la lista sin recargar la
  página.
- **SC-002**: el 100 % de los envíos inválidos muestra un mensaje por campo y no guarda nada.
- **SC-003**: tras desactivar un usuario, el 100 % de sus intentos de acceso se rechaza, y el
  usuario sigue visible con estado inactivo.
- **SC-004**: tras desactivar un tipo de IVA, el 100 % de las consultas de tipos activos lo omite y
  la lista completa lo conserva.
- **SC-005**: tras desactivar una forma de pago, el 100 % de los listados la conserva con estado
  inactivo.
- **SC-006**: un usuario final no puede alcanzar ninguna de las tres áreas (0 accesos).
- **SC-007**: el 100 % de los duplicados permitidos (descripciones de IVA y de formas de pago) se
  acepta sin mensajes de duplicado.
- **SC-008**: las tres áreas se pueden operar solo con teclado, con etiquetas asociadas y foco
  visible.
- **SC-009**: una persona administradora completa el alta de un usuario en menos de 1 minuto sin
  ayuda.
- **SC-010**: el 100 % de los listados aparece en el orden fijado para su área, sea cual sea el
  orden en que lleguen los datos.

## Assumptions

- Las tres áreas viven en el menú de administración de H2 y comparten el layout ya existente.
- El listado de usuarios incluye a los inactivos, porque su estado se muestra y se puede revertir.
- El alta de usuario no permite elegir rol: el servidor crea siempre `USUARIO` y el rol se cambia
  al editar (así se conserva el criterio de H4 para usuarios existentes).
- La edición de usuario conserva login, nombre y email actuales; el formulario los envía sin
  cambios porque el servidor los valida aunque no los modifique.
- El alta de tipos de IVA y de formas de pago crea registros activos; el estado se gestiona
  editando.
- No hay unicidad de descripción en tipos de IVA ni en formas de pago, ni de porcentaje.
- No existe borrado físico ni cambio de contraseña desde la administración.
- Los porcentajes admiten cualquier valor entre 0 y 100, no solo los ejemplos de la historia.
- La confirmación antes de desactivar es una decisión de interfaz, no una regla del servidor.
- La sección de formas de pago incluye un selector con los usuarios registrados; el administrador
  gestiona las de un usuario cada vez (aclaración del 2026-12-14).

## Dudas abiertas

Ninguna pendiente. Las cuatro dudas de la primera versión (propietario de las formas de pago,
desactivar la propia cuenta, confirmación al desactivar y orden de los listados) se resolvieron en
la sesión de aclaración del 2026-12-14 y quedan documentadas en «Clarifications».
