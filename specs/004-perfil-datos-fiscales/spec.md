# Feature Specification: Perfil y datos de facturación

**Feature Branch**: `004-perfil-datos-fiscales` (sin Git; directorio de especificación)

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Especifica edición del perfil y datos de facturación a partir de H10-H11. Conserva criterios originales. Aclara campos, validaciones, tratamiento de contraseñas y relación entre usuario y datos fiscales según el backend. No inventes reglas."

## Clarifications

### Session 2026-12-14

- Q: ¿Qué campos de los datos de facturación deben ser obligatorios en la interfaz? → A: Ninguno;
  solo se valida el formato del email de contacto y las longitudes del contrato.
- Q: Cuando el servidor rechaza el guardado con un mensaje único (por ejemplo «El email ya
  existe» o «Las contraseñas no coinciden»), ¿dónde lo mostramos? → A: Como aviso general sobre
  el formulario; los mensajes junto al campo se reservan a la validación local y a los mapas de
  campos que devuelve el servidor.
- Q: Tras guardar el perfil con un nombre o email nuevos, ¿actualizamos la sesión en memoria para
  que la cabecera muestre los datos nuevos? → A: No; la cabecera conserva el usuario de la sesión
  iniciada hasta volver a entrar.
- Q: Tras guardar con éxito, ¿nos quedamos en la pantalla o volvemos al home? → A: Nos quedamos,
  con aviso de confirmación y los datos releídos del servidor.
- Q: Si el tipo de IVA o la forma de pago guardados como predeterminados ya no están activos, ¿qué
  ofrecemos en su desplegable? → A: Solo los activos; el desplegable aparece vacío y el guardado
  deja el predeterminado sin valor.

## User Scenarios & Testing *(mandatory)*

Dos áreas del home de usuario (H9), una por historia:

- **H10** — Edición del perfil: cambiar nombre, email y contraseña; login y fechas no editables.
- **H11** — Edición de los datos de facturación: datos fiscales del usuario, tipo de entidad, tipo
  de IVA y forma de pago por defecto.

El comportamiento se contrastó con `doc/backend-context.md` §5.8, §5.9 y §12.5, y con el backend en
ejecución el 14-12-2026. **Fuera de alcance**: el alta de usuarios (área de administración,
H3/H4), la gestión de clientes, facturas y pagos, y cualquier cambio de rol o estado del propio
usuario.

### User Story 1 - Editar mi perfil (Priority: P1) — H10

Una persona con rol `USUARIO` consulta sus datos de cuenta, cambia su nombre o su email y,
opcionalmente, su contraseña, o cancela sin aplicar cambios.

**Why this priority**: es la única forma que tiene el usuario final de corregir su nombre, su email
o su contraseña: la administración no puede hacerlo por él (no hay cambio de contraseña desde H4).

**Independent Test**: con `user`, abrir Perfil, cambiar el nombre y el email, guardar, recargar y
comprobar que se mantienen; repetir cambiando la contraseña y verificar que el acceso funciona con
la nueva; repetir cancelando y comprobar que no cambia nada.

**Acceptance Scenarios**:

1. **Given** una persona autenticada como `USUARIO`, **When** abre Perfil, **Then** ve su login,
   nombre, email, fecha de creación y fecha de último acceso, sin contraseña.
2. **Given** el formulario de perfil, **When** cambia el nombre y el email y guarda, **Then** los
   cambios se guardan, permanece en la pantalla con los datos releídos y ve un mensaje de
   confirmación.
3. **Given** el formulario de perfil, **When** deja vacío el nombre o el email, o escribe un email
   mal formado, **Then** no se guarda y se indica el campo afectado.
4. **Given** el formulario de perfil, **When** introduce un email que ya usa otra cuenta, **Then**
   no se guarda y se explica que ese email no está disponible.
5. **Given** el formulario de perfil, **When** escribe una contraseña nueva y su repetición y
   guarda, **Then** la contraseña cambia y el acceso con la anterior deja de funcionar.
6. **Given** el formulario de perfil, **When** escribe una contraseña de menos de 6 caracteres o
   una repetición distinta, **Then** no se guarda y se explica el problema.
7. **Given** el formulario de perfil con la contraseña vacía, **When** guarda, **Then** la
   contraseña actual se conserva.
8. **Given** el formulario de perfil, **When** pulsa Cancelar, **Then** vuelve al home sin aplicar
   cambios.
9. **Given** una persona autenticada como `ADMINISTRADOR`, **When** intenta abrir Perfil, **Then**
   no tiene acceso a esa pantalla.

---

### User Story 2 - Editar mis datos de facturación (Priority: P2) — H11

Una persona con rol `USUARIO` consulta sus datos fiscales, los completa o modifica, elige su tipo
de entidad, su tipo de IVA y su forma de pago por defecto, o cancela sin aplicar cambios.

**Why this priority**: sin datos fiscales no se pueden emitir facturas correctas; es el último
bloque necesario para que el usuario final pueda facturar.

**Independent Test**: con `user`, abrir Datos de Facturación, rellenar los datos, elegir tipo,
IVA y forma de pago, guardar y comprobar que se conservan al recargar; repetir vaciando un campo
opcional; repetir cancelando.

**Acceptance Scenarios**:

1. **Given** una persona autenticada como `USUARIO` sin datos guardados, **When** abre Datos de
   Facturación, **Then** ve el formulario vacío preparado para crearlos, no un error.
2. **Given** una persona con datos guardados, **When** abre la pantalla, **Then** ve todos sus
   datos actuales.
3. **Given** el formulario, **When** rellena los datos y guarda, **Then** se guardan, permanece en
   la pantalla con los datos releídos y ve un mensaje de confirmación.
4. **Given** el formulario, **When** elige un tipo de entidad, un tipo de IVA activo y una forma de
   pago propia activa, **Then** se guardan como valores por defecto.
5. **Given** el formulario, **When** escribe un email de contacto mal formado, **Then** no se
   guarda y se explica el formato.
6. **Given** el formulario, **When** supera la longitud admitida de un campo, **Then** se indica y
   no se guarda.
7. **Given** el formulario con un dato guardado, **When** vacía un campo opcional y guarda,
   **Then** ese campo queda vacío.
8. **Given** el formulario, **When** pulsa Cancelar, **Then** vuelve al home sin aplicar cambios.
9. **Given** una persona autenticada como `ADMINISTRADOR`, **When** intenta abrir la pantalla,
   **Then** no tiene acceso.

---

### Edge Cases

- **Sin datos de facturación**: la ausencia de registro no es un error; se ofrece un formulario
  vacío para crearlos.
- **Contraseña vacía**: si no se escribe contraseña, se conserva la actual; si se escribe una, es
  obligatorio repetirla.
- **Email duplicado**: lo rechaza el servidor con un mensaje único; la interfaz lo muestra como
  aviso general sobre el formulario.
- **Sesión caducada**: se cierra la sesión y se pierde lo escrito, con el aviso habitual.
- **Datos por defecto desactivados**: si el tipo de IVA o la forma de pago guardados se desactivan,
  el formulario no los ofrece, el desplegable aparece vacío y el siguiente guardado deja el
  predeterminado sin valor.
- **Forma de pago de otro usuario**: el servidor la rechaza; la interfaz solo ofrece las propias y
  un rechazo se muestra como aviso general.
- **Cambio de contraseña**: los tokens ya emitidos siguen siendo válidos hasta su caducidad; la
  persona no se ve obligada a volver a entrar.
- **Recarga tras guardar**: los datos se leen de nuevo del servidor, no de la copia local.
- **Campos largos**: se respetan las longitudes del contrato; no se truncan en silencio.
- **Registro vacío**: guardar sin ningún dato es válido para el contrato; la pantalla lo permite y
  no lo trata como error.

## Requirements *(mandatory)*

### Functional Requirements

**Comunes**

- **FR-001 (H10, H11)**: Ambas pantallas MUST ser accesibles solo con rol `USUARIO`; la identidad
  MUST proceder de la sesión, sin pedirla ni permitir elegirla.
- **FR-002**: Cada pantalla MUST tratar carga, error con reintento, éxito y el caso sin datos.
- **FR-003**: Toda validación local o de bean validation MUST mostrar un mensaje junto al campo
  afectado, conservar lo escrito y situar el foco en el primer campo inválido. Los errores de
  negocio sin campo asociado (email duplicado, contraseñas que no coinciden, referencias no
  válidas) MUST mostrarse como aviso general sobre el formulario.
- **FR-004**: Tras guardar MUST permanecerse en la pantalla, mostrarse una confirmación y releerse
  los datos del servidor.
- **FR-005**: «Cancelar» MUST volver al home sin aplicar cambios.
- **FR-006**: Los textos MUST estar en español y usar el vocabulario de H10 y H11.

**Perfil (H10)**

- **FR-007 (H10)**: El perfil MUST mostrar login, nombre, email, fecha de creación y fecha de
  último acceso; el login y las fechas MUST ser de solo lectura.
- **FR-008 (H10)**: El nombre y el email MUST ser editables y obligatorios; el email MUST tener
  formato válido y ser único entre usuarios.
- **FR-009 (H10)**: La contraseña MUST ser opcional: si se escribe, MUST pedirse su repetición y
  ambas MUST coincidir, con un mínimo de 6 caracteres.
- **FR-010 (H10)**: Si la contraseña se deja vacía, la actual MUST conservarse.
- **FR-011 (H10)**: El cambio de contraseña MUST aplicarse en el servidor; el acceso con la
  contraseña anterior MUST dejar de funcionar.
- **FR-012 (H10)**: La pantalla MUST NOT mostrar la contraseña actual ni permitir cambiarla sin
  escribir una nueva.
- **FR-013 (H10)**: El rol y el estado del usuario MUST NOT ser editables desde el perfil.

**Datos de facturación (H11)**

- **FR-014 (H11)**: La pantalla MUST mostrar y permitir editar: nombre comercial, NIF, domicilio,
  localidad, código postal, provincia, teléfono, email de contacto, cuenta bancaria, tipo de
  entidad, tipo de IVA por defecto y forma de pago por defecto. Ningún campo es obligatorio: el
  contrato no impone obligatoriedad.
- **FR-015 (H11)**: El tipo de entidad MUST elegirse entre los valores del contrato: particular,
  autónomo, sociedad limitada, sociedad anónima, cooperativa, ONG y otro.
- **FR-016 (H11)**: El tipo de IVA por defecto MUST elegirse entre los tipos activos; la forma de
  pago por defecto MUST elegirse entre las formas propias activas. Si el valor guardado ya no está
  activo, no se ofrece, el desplegable aparece vacío y el siguiente guardado lo deja sin valor.
- **FR-017 (H11)**: Si no hay datos guardados, la pantalla MUST ofrecer el formulario vacío para
  crearlos, sin tratarlo como error.
- **FR-018 (H11)**: Al guardar MUST enviarse el formulario completo: los campos que se dejen vacíos
  MUST quedar vacíos en el servidor.
- **FR-019 (H11)**: El email de contacto, si se escribe, MUST tener formato válido; las longitudes
  MUST respetar el contrato.
- **FR-020 (H11)**: Los datos de facturación MUST pertenecer siempre a la persona autenticada; no
  se elige ni se transfiere propietario.

### Key Entities

- **Perfil**: datos de la cuenta del usuario. Editables: nombre, email y contraseña. Solo lectura:
  login, rol, estado, fecha de creación y fecha de último acceso.
- **Datos de facturación**: registro fiscal del usuario, uno por usuario. Campos de la historia más
  tipo de entidad, tipo de IVA por defecto y forma de pago por defecto.
- **Tipo de IVA por defecto**: referencia a un tipo activo del catálogo administrado.
- **Forma de pago por defecto**: referencia a una forma de pago propia y activa del usuario.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: el 100 % de los cambios válidos de perfil se conservan tras recargar la página.
- **SC-002**: el 100 % de los cambios de contraseña válidos permite entrar con la nueva y rechaza
  la anterior.
- **SC-003**: el 100 % de los envíos inválidos muestra un mensaje que identifica el problema y no
  guarda nada.
- **SC-004**: el 100 % de los usuarios sin datos de facturación ve el formulario vacío y puede
  crear su registro en el primer intento.
- **SC-005**: tras vaciar un campo opcional y guardar, el 100 % de los casos lo conserva vacío.
- **SC-006**: cancelar no modifica ningún dato en el 100 % de los casos.
- **SC-007**: ambas pantallas se pueden operar solo con teclado, con etiquetas asociadas y foco
  visible.
- **SC-008**: una persona completa la edición de su perfil en menos de 1 minuto sin ayuda.

## Assumptions

- Ambas pantallas viven en el menú de usuario de H9 y comparten el layout existente.
- La identidad se toma de la sesión; no se envía ni se elige identificador de usuario.
- Guardar el perfil no refresca la sesión en memoria: la cabecera conserva el nombre de la sesión
  iniciada hasta volver a entrar, aunque el formulario muestre los datos nuevos del servidor.
- El perfil no permite cambiar login, rol ni estado: eso corresponde a la administración (H4).
- No se pide la contraseña actual para cambiarla, porque el contrato no lo exige.
- Los tokens ya emitidos siguen siendo válidos tras cambiar la contraseña (comportamiento del
  servidor, no una regla de la interfaz).
- Los datos de facturación se guardan con la semántica del servidor: el registro completo se
  sustituye, no se actualiza por partes.
- Los desplegables se alimentan de los catálogos existentes: tipos de IVA activos y formas de pago
  propias activas.
- No existe borrado de los datos de facturación.
- «Cancelar» descarta los cambios sin diálogo, como en la pantalla de clientes ya existente.
