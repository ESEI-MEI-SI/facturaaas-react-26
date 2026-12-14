# Feature Specification: Gestión de clientes

**Feature Branch**: `002-gestion-clientes` (sin Git; directorio de especificación)

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Desarrollar la funcionalidad de gestión de clientes del frontend FACTURAaaS a partir de H12 y H13 de doc/historias.md. Mantener la trazabilidad con ambas historias. Especificar listado de clientes propios, filtrado por nombre o localidad, alta, consulta/edición y cancelación de cambios. Contrastar todas las operaciones con doc/backend-context.md y el backend. Definir criterios de aceptación observables, estados de carga/vacío/error/éxito y validaciones visibles. No inventar campos, endpoints, reglas ni permisos."

## Clarifications

### Session 2026-12-14

- Q: ¿Cómo debe aplicarse el filtro de clientes por nombre o localidad? → A: Con una acción
  explícita de búsqueda y otra de limpiar; no se filtra mientras se escribe.
- Q: ¿Qué debe ocurrir con el filtro activo cuando se vuelve a la lista tras guardar un cliente?
  → A: Se limpia el filtro; la lista vuelve completa y el cliente guardado siempre es visible.
- Q: ¿En qué orden debe mostrarse la lista de clientes? → A: Orden alfabético ascendente por
  nombre, sin distinguir mayúsculas, aunque el servidor no garantice orden.
- Q: ¿Qué debe hacer «Cancelar» cuando se han modificado datos del formulario? → A: Volver a la
  lista y descartar los cambios sin pedir confirmación.
- Q: ¿Debe la interfaz paginar la lista de clientes? → A: No; se muestra la lista completa que
  devuelve el servidor, ordenada por nombre.

## User Scenarios & Testing *(mandatory)*

Esta funcionalidad cubre la gestión de los clientes del usuario autenticado. Se apoya en dos
historias de `doc/historias.md`:

- **H12** — Gestión de clientes: listado de los clientes propios, filtro por nombre o localidad,
  alta y edición. **No contempla el borrado.**
- **H13** — Creación/edición de datos de un cliente: nombre, NIF, dirección de facturación,
  email, teléfono y cuenta bancaria; guardar y cancelar.

El comportamiento del servidor se ha contrastado con `doc/backend-context.md` (§5.4 y §12) y con
el backend en ejecución el 14-12-2026. **Queda fuera de alcance**: borrar clientes, gestionar
clientes de otras personas, importar o exportar, paginación del servidor y cualquier campo que no
exista en el contrato.

### User Story 1 - Ver y filtrar mis clientes (Priority: P1) — H12

Una persona autenticada abre la sección **Clientes** y ve la lista de sus clientes, con la
posibilidad de reducirla escribiendo parte de un nombre o de una localidad.

**Why this priority**: sin el listado no hay punto de partida; es la vista que da acceso a todo
lo demás y la que demuestra que solo se ven los clientes propios.

**Independent Test**: con una cuenta que tenga clientes, abrir la sección, comprobar la lista,
filtrar por un fragmento de nombre, filtrar por un fragmento de localidad y comprobar que los
resultados cambian; borrar el filtro y comprobar que vuelve la lista completa.

**Acceptance Scenarios**:

1. **Given** una persona autenticada con clientes, **When** abre la sección Clientes, **Then** ve
   únicamente sus clientes con nombre, NIF, localidad, provincia, email y teléfono, ordenados
   alfabéticamente por nombre.
2. **Given** la lista de clientes, **When** escribe un fragmento del nombre y aplica el filtro,
   **Then** la lista muestra solo los clientes cuyo nombre contiene ese fragmento, sin distinguir
   mayúsculas de minúsculas.
3. **Given** la lista de clientes, **When** filtra por un fragmento que solo aparece en la
   localidad, **Then** la lista muestra los clientes de esa localidad.
4. **Given** un filtro aplicado, **When** pulsa la acción de limpiar, **Then** el filtro queda
   vacío y vuelve a ver la lista completa.
5. **Given** una persona sin clientes, **When** abre la sección, **Then** ve un mensaje que
   explica que todavía no tiene clientes y una acción para crear el primero.
6. **Given** un filtro que no coincide con ningún cliente, **When** aplica el filtro, **Then** ve
   un mensaje de «sin resultados» distinto del de «aún no hay clientes» y puede limpiar el filtro.

---

### User Story 2 - Dar de alta un cliente (Priority: P2) — H12, H13

Desde la sección **Clientes**, la persona crea un cliente nuevo con sus datos de facturación.

**Why this priority**: el alta alimenta el listado y es el primer paso para poder facturar; sin
clientes no hay facturas.

**Independent Test**: crear un cliente con los campos obligatorios, comprobar que aparece en el
listado, y crear otro con datos inválidos comprobando que no se guarda y que se explican los
errores.

**Acceptance Scenarios**:

1. **Given** la sección Clientes, **When** elige crear un cliente y rellena nombre y NIF, **Then**
   puede guardarlo y el cliente aparece en la lista con los datos introducidos.
2. **Given** el formulario de alta, **When** intenta guardar sin nombre o sin NIF, **Then** no se
   guarda, se indica el campo que falta y el foco va al primer campo inválido.
3. **Given** el formulario de alta con un email mal formado, **When** intenta guardar, **Then** no
   se guarda y se explica el formato esperado del email.
4. **Given** el formulario de alta, **When** introduce un valor que supera la longitud admitida de
   un campo, **Then** se lo indica y no se guarda.
5. **Given** el formulario de alta relleno, **When** cancela, **Then** vuelve a la lista sin crear
   nada y sin cambios en los datos existentes.
6. **Given** un cliente ya existente con un NIF, **When** crea otro cliente con el mismo NIF,
   **Then** se guarda: el sistema no exige NIF únicos.
7. **Given** el formulario de alta, **When** la operación se está guardando, **Then** ve un
   indicador de progreso y no puede enviarlo dos veces.
8. **Given** un alta correcta, **When** termina, **Then** ve un mensaje de confirmación y la lista
   completa actualizada, sin filtro aplicado.

---

### User Story 3 - Consultar y editar un cliente (Priority: P3) — H12, H13

Desde la lista, la persona abre un cliente, revisa sus datos, los modifica y guarda, o cancela sin
aplicar cambios.

**Why this priority**: los datos de facturación cambian (dirección, email, teléfono); sin edición
el alta se queda obsoleta.

**Independent Test**: abrir un cliente existente, comprobar que el formulario muestra sus datos,
cambiar el nombre y guardar, verificar en la lista que el cambio persiste; repetir y cancelar para
comprobar que no se modifica nada.

**Acceptance Scenarios**:

1. **Given** la lista de clientes, **When** selecciona un cliente, **Then** se abre su formulario
   con todos sus datos actuales.
2. **Given** el formulario de edición, **When** cambia el nombre y guarda, **Then** vuelve a la
   lista sin filtro, con el nombre actualizado y un mensaje de confirmación.
3. **Given** el formulario de edición, **When** vacía un campo opcional y guarda, **Then** el
   campo queda vacío en el cliente guardado.
4. **Given** el formulario de edición, **When** cancela, **Then** vuelve a la lista sin modificar
   el cliente.
5. **Given** el formulario de edición con datos inválidos, **When** intenta guardar, **Then** no
   se guarda, se muestran los errores y no se pierde lo escrito.
6. **Given** una persona autenticada que abre un cliente que no es suyo, **When** carga la
   pantalla, **Then** no ve sus datos, recibe un aviso de que no tiene acceso y vuelve a su lista.

---

### Edge Cases

- **Sin clientes**: mensaje propio y acción de crear; nunca una tabla vacía sin explicación.
- **Filtro sin coincidencias**: mensaje distinto del anterior y opción de limpiar el filtro.
- **Acentos**: la búsqueda no normaliza acentos; «José» no coincide con «jose». La interfaz no
  promete lo contrario.
- **Espacios en el filtro**: se admiten y se envían tal cual; no se recortan en el servidor.
- **Campos opcionales vacíos**: se guardan como vacíos; no se convierten en texto «null».
- **NIF repetido**: permitido; la interfaz no bloquea el alta ni la edición.
- **Cambios concurrentes**: si dos pestañas editan el mismo cliente, prevalece el último guardado;
  no hay control de versiones.
- **Guardado con filtro activo**: al volver a la lista el filtro se limpia, de modo que el cliente
  recién guardado siempre aparece.
- **Sesión caducada durante la edición**: se cierra la sesión, se pierde lo escrito y se avisa.
- **Cliente ajeno o inexistente**: ambos casos se perciben igual (sin acceso) y no revelan datos.
- **Lista larga**: el servidor devuelve todos los clientes propios; ver dudas abiertas sobre
  paginación en la interfaz.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (H12)**: La sección MUST mostrar únicamente los clientes de la persona autenticada;
  MUST NOT pedirle ni permitirle elegir el propietario.
- **FR-002 (H12)**: Cada cliente de la lista MUST mostrar al menos nombre, NIF, localidad,
  provincia, email y teléfono.
- **FR-003 (H12)**: La interfaz MUST permitir filtrar por un texto que busque en **nombre o
  localidad**, sin distinguir mayúsculas de minúsculas y admitiendo coincidencias parciales. El
  filtro MUST aplicarse al pulsar la acción de búsqueda, no mientras se escribe.
- **FR-004 (H12)**: La interfaz MUST ofrecer una acción de limpiar que vacíe el filtro y recupere
  la lista completa.
- **FR-005 (H12)**: La sección MUST tratar de forma explícita los estados de carga, error,
  «aún no hay clientes», «el filtro no devuelve resultados» y éxito.
- **FR-006 (H12)**: La interfaz MUST NOT ofrecer ninguna acción de borrado de clientes.
- **FR-007 (H13)**: El alta MUST recoger exactamente los campos del contrato: nombre, NIF,
  domicilio, localidad, código postal, provincia, email, teléfono y cuenta bancaria.
- **FR-008 (H13)**: `nombre` y `nif` MUST ser obligatorios, con mensaje visible por campo y foco
  en el primero que falle.
- **FR-009 (H13)**: La interfaz MUST respetar las longitudes máximas del contrato y el formato de
  email; MUST NOT inventar validaciones de formato para el NIF, el teléfono o la cuenta bancaria.
- **FR-010 (H13)**: La interfaz MUST permitir NIF repetidos: el contrato no exige unicidad.
- **FR-011 (H12, H13)**: El propietario del cliente MUST ser siempre la persona autenticada;
  MUST NOT ser editable ni transferible desde la interfaz.
- **FR-012 (H13)**: Al abrir un cliente existente, el formulario MUST mostrar todos sus datos
  actuales y permitir editarlos.
- **FR-013 (H13)**: Al guardar una edición, la interfaz MUST enviar el cliente completo, incluidos
  los campos opcionales vacíos, porque el servidor sustituye el registro y los campos omitidos se
  pierden.
- **FR-014 (H12, H13)**: Tras un alta o una edición correcta, la interfaz MUST volver a la lista
  sin filtro aplicado, con los datos actualizados y un mensaje de confirmación, para que el
  cliente guardado sea siempre visible.
- **FR-015 (H13)**: «Cancelar» MUST volver a la lista sin guardar y descartar los cambios, sin
  pedir confirmación.
- **FR-016**: Ante un rechazo por falta de permisos (cliente de otra persona o inexistente), la
  interfaz MUST informar de que no hay acceso y volver a la lista, sin cerrar la sesión.
- **FR-017**: Ante un error de validación del servidor, la interfaz MUST mostrar los mensajes
  asociados a sus campos y conservar lo escrito.
- **FR-018**: Los mensajes de éxito y de error MUST ser accesibles (anunciados y asociados a los
  campos correspondientes).
- **FR-019**: Mientras se guarda, la interfaz MUST mostrar progreso y bloquear el reenvío.
- **FR-020 (H12, H13)**: Los textos de la interfaz MUST estar en español y usar el vocabulario de
  las historias (clientes, guardar, cancelar).
- **FR-021 (H12)**: La lista MUST presentarse en orden alfabético ascendente por nombre, sin
  distinguir mayúsculas, con independencia del orden en que lleguen los datos.
- **FR-022 (H12)**: La lista MUST mostrarse completa, sin paginación, porque el servidor devuelve
  todos los clientes propios.

### Key Entities

- **Cliente**: persona o empresa a la que se factura. Datos: nombre, NIF, domicilio, localidad,
  código postal, provincia, email, teléfono y cuenta bancaria. Pertenece a una única persona.
- **Persona autenticada**: propietaria de los clientes; su identidad procede de la sesión y
  determina qué clientes se ven y a quién se asignan los nuevos.
- **Filtro de búsqueda**: texto libre que se aplica sobre nombre o localidad; puede estar vacío.
- **Estado de la pantalla**: carga, error, vacío por falta de clientes, vacío por filtro sin
  resultados y éxito.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: una persona encuentra un cliente por un fragmento de nombre o de localidad en menos
  de 15 segundos desde que abre la sección.
- **SC-002**: el 100 % de los clientes creados con datos válidos aparece en la lista tras guardar,
  sin recargar la página.
- **SC-003**: el 100 % de los envíos con datos inválidos muestra un mensaje por campo y no crea ni
  modifica ningún cliente.
- **SC-004**: el 100 % de las ediciones conserva los campos opcionales que la persona no ha tocado.
- **SC-005**: tras cancelar una edición, el 100 % de los datos del cliente permanece igual.
- **SC-006**: la sección no ofrece ninguna acción de borrado (0 elementos de borrado visibles).
- **SC-007**: el 100 % de los casos «sin clientes» y «filtro sin resultados» muestran mensajes
  distintos y comprensibles.
- **SC-008**: el alta y la edición se pueden completar solo con teclado, con etiquetas asociadas y
  foco visible.
- **SC-009**: el 100 % de los NIF repetidos se aceptan, sin mensajes de duplicado.
- **SC-010**: el 100 % de las listas mostradas aparece en orden alfabético ascendente por nombre,
  sea cual sea el orden en que lleguen los datos.

## Assumptions

- La persona autenticada es de rol `USUARIO`; la sección vive en su menú (H9) y el administrador no
  la usa.
- El propietario de un cliente nuevo se toma de la sesión, no se pregunta.
- Se muestran todos los clientes propios que devuelve el servidor, en una única lista ordenada por
  nombre: no hay paginación ni en el servidor ni en la interfaz (aclaración del 2026-12-14).
- El borrado de clientes queda fuera de alcance porque H12 no lo contempla y el contrato no lo
  ofrece.
- El servidor no impone unicidad de NIF ni formatos de NIF, teléfono o cuenta bancaria; la
  interfaz no añade reglas que el servidor no tenga.
- La búsqueda no ignora acentos: se comporta como el servidor.
- No hay control de concurrencia: el último guardado prevalece.
- Las altas y ediciones se hacen en un formulario único que se reutiliza para ambos modos.

## Dudas abiertas

Se registran para resolverlas antes de planificar, sin bloquear la especificación:

1. **Consulta previa**: ¿hace falta una vista de solo lectura antes de editar o se abre
   directamente el formulario editable? Se propone el formulario editable, como describe H13.
2. **Cliente ajeno**: se propone avisar de que no hay acceso y volver a la lista; ¿debe mostrarse
   además un identificador del cliente solicitado? Se propone no mostrarlo.
