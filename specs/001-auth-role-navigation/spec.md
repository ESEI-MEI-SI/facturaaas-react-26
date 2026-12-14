# Feature Specification: Autenticación y navegación por rol

**Feature Branch**: `001-auth-role-navigation` (sin Git; directorio de especificación)

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Desarrollar el frontend para autenticación y navegación por rol de FACTURAaaS, a partir de H1, H2 y H9 de doc/historias.md y de doc/backend-context.md. Mantener las referencias H1, H2 y H9. Especificar login, errores de credenciales, sesión, navegación diferenciada para ADMINISTRADOR y USUARIO, home de cada rol y logout según las capacidades reales del backend. Incluir criterios de aceptación observables, estados de carga/error y restricciones. No decidir todavía la arquitectura ni inventar endpoints, claims JWT, expiración o refresh token. Registrar dudas."

## Clarifications

### Session 2026-12-14

- Q: ¿Hasta cuándo debe sobrevivir la sesión iniciada en el navegador? → A: Solo durante la
  pestaña: se conserva al recargar y se pierde al cerrar la pestaña o el navegador; cada pestaña
  mantiene su propia sesión.
- Q: ¿Cómo debe tratar la aplicación la caducidad del token que impone el backend? → A: Como
  credencial opaca: no lee su contenido ni calcula la caducidad; reacciona cuando el backend la
  rechaza.
- Q: ¿A dónde debe llegar alguien que pidió una pantalla protegida sin sesión y después inicia
  sesión? → A: A la pantalla solicitada si pertenece a su rol; en caso contrario, al home de su
  rol.
- Q: ¿Qué debe hacer el menú de usuario con las entradas «Perfil» y «Datos de Facturación», que
  H9 exige pero el backend todavía no ofrece? → A: Mostrarlas y abrir una pantalla propia con el
  título y un aviso de funcionalidad no disponible.
- Q: ¿Qué debe hacer la aplicación si el backend devuelve un rol distinto de ADMINISTRADOR o
  USUARIO? → A: Tratarlo como acceso fallido: no crear sesión y mostrar el mensaje genérico de
  acceso no válido.
- Q: ¿Qué debe ocurrir al elegir una sección del menú que todavía no tiene funcionalidad
  implementada? → A: Abrir una pantalla propia con el título de la sección y un aviso de no
  disponible, para todas las secciones pendientes y sin peticiones de datos.
- Q: ¿Qué debe ocurrir si una persona con sesión activa abre la pantalla de acceso? → A:
  Redirigirla a su home sin mostrar el formulario.
- Q: ¿Qué identidad de la persona debe mostrarse en la cabecera? → A: Su nombre y su rol, junto a
  la acción «Desconectar».
- Q: ¿Qué aviso debe mostrarse cuando el backend rechaza la sesión y la persona vuelve al
  acceso? → A: «Tu sesión ha caducado. Vuelve a identificarte.»

## User Scenarios & Testing *(mandatory)*

Esta funcionalidad cubre el acceso a la aplicación y la navegación posterior según el rol. Se
apoya en tres historias de `doc/historias.md` y en las capacidades verificadas del backend
recogidas en `doc/backend-context.md`:

- **H1** — Login de usuarios.
- **H2** — Home de usuarios administradores.
- **H9** — Home de usuarios.

Quedan **fuera de alcance** el registro de usuarios, la recuperación de contraseña, la edición
de perfil (H10) y los datos de facturación (H11). Tampoco se implementa el contenido de las
pantallas de gestión de clientes, facturas, pagos, usuarios, tipos de IVA o formas de pago: esta
funcionalidad solo define el acceso, la estructura de navegación que las contiene y la pantalla
de aviso que ven mientras no existan.

### User Story 1 - Iniciar sesión y llegar al home del rol (Priority: P1) — H1, H2, H9

Una persona registrada abre la aplicación, introduce su nombre de usuario y su contraseña en la
pantalla inicial y, si son correctos, accede al home que corresponde a su rol: administrador o
usuario.

**Why this priority**: sin acceso no existe ninguna otra funcionalidad. Es el recorrido mínimo
que aporta valor por sí solo.

**Independent Test**: se puede probar abriendo la aplicación con las credenciales de
demostración de cada rol y comprobando que cada una llega a un home distinto y con su menú
propio.

**Acceptance Scenarios**:

1. **Given** una persona no autenticada en la pantalla inicial, **When** introduce un login y una
   contraseña válidos y confirma, **Then** accede al home de su rol y ve el menú correspondiente
   con la acción de desconectar.
2. **Given** una persona autenticada como `ADMINISTRADOR`, **When** completa el acceso, **Then**
   el home mostrado es el de administración y no el de usuario.
3. **Given** una persona autenticada como `USUARIO`, **When** completa el acceso, **Then** el
   home mostrado es el de usuario y no el de administración.
4. **Given** la pantalla de acceso, **When** la persona la abre, **Then** ve únicamente los dos
   campos de credenciales, la acción de acceso y ningún dato de sesión anterior.
5. **Given** una persona con sesión activa, **When** abre la pantalla de acceso, **Then** se la
   redirige a su home sin mostrar el formulario.

---

### User Story 2 - Rechazo de credenciales y errores de acceso (Priority: P2) — H1

Una persona introduce credenciales incorrectas, deja campos vacíos o intenta acceder mientras el
servicio no responde, y la aplicación se lo comunica de forma comprensible sin crear una sesión
ni mostrar información interna.

**Why this priority**: el fallo de acceso es el caso más frecuente después del éxito; si no se
trata, la persona no sabe si el problema es suyo o del sistema.

**Independent Test**: se puede probar con una contraseña incorrecta, con campos vacíos y con el
servicio detenido, comprobando que en los tres casos se permanece en la pantalla inicial con un
mensaje distinto y comprensible.

**Acceptance Scenarios**:

1. **Given** un login existente y una contraseña incorrecta, **When** la persona confirma,
   **Then** permanece en la pantalla inicial, ve un mensaje de credenciales no válidas y no
   existe sesión iniciada.
2. **Given** un login inexistente, **When** la persona confirma, **Then** el mensaje mostrado es
   el mismo que con contraseña incorrecta y no permite deducir que el login no existe.
3. **Given** un usuario desactivado, **When** intenta acceder, **Then** recibe el mismo mensaje
   que unas credenciales incorrectas y no se crea sesión.
4. **Given** el formulario con el login o la contraseña vacíos, **When** la persona confirma,
   **Then** no se envía la petición, se indica el campo que falta y el foco se sitúa en él.
5. **Given** el servicio no disponible o un fallo técnico, **When** la persona confirma,
   **Then** ve un mensaje que distingue el problema técnico del fallo de credenciales y puede
   reintentar sin recargar la aplicación.
6. **Given** una validación en curso, **When** la persona pulsa de nuevo la acción de acceso,
   **Then** no se envía una segunda petición y la acción permanece deshabilitada hasta terminar.

---

### User Story 3 - Navegación diferenciada y home por rol (Priority: P3) — H2, H9

Cada persona autenticada ve un menú con las opciones de su rol y ninguna del otro, y puede
moverse entre ellas sin volver a autenticarse.

**Why this priority**: el valor del login es llegar a las funciones que cada rol tiene permitidas;
el menú es el contrato visible de esa separación.

**Independent Test**: se puede probar iniciando sesión con cada rol y comprobando el conjunto
exacto de opciones visibles y la ausencia de las del rol contrario.

**Acceptance Scenarios**:

1. **Given** una persona autenticada como `ADMINISTRADOR` en su home, **Then** ve exactamente las
   opciones **Usuarios**, **Tipos de IVA**, **Formas de Pago** y **Desconectar** (H2).
2. **Given** una persona autenticada como `USUARIO` en su home, **Then** ve exactamente las
   opciones **Perfil**, **Datos de Facturación**, **Clientes**, **Facturas**, **Pagos** y
   **Desconectar** (H9).
3. **Given** una persona autenticada como `USUARIO`, **When** recorre su menú, **Then** no existe
   ninguna vía de navegación hacia las opciones de administración, y viceversa.
4. **Given** una persona autenticada, **When** accede a una pantalla de su rol, **Then** la
   opción correspondiente del menú se identifica como la activa.
5. **Given** una persona autenticada como `USUARIO`, **When** intenta abrir directamente una
   pantalla de administración, **Then** no se muestra su contenido y se le devuelve a su home.
6. **Given** una persona autenticada como `ADMINISTRADOR`, **When** intenta abrir directamente
   una pantalla de usuario, **Then** no se muestra su contenido y se le devuelve a su home.
7. **Given** una persona autenticada en cualquier home, **Then** la cabecera muestra su nombre y
   su rol junto a la acción «Desconectar».

---

### User Story 4 - Sesión, recarga y desconexión local (Priority: P4) — H1, H2, H9

La sesión iniciada se mantiene mientras el backend la siga aceptando, sobrevive a una recarga de
la página y puede cerrarse desde la acción «Desconectar», que devuelve a la pantalla inicial.

**Why this priority**: sin continuidad de sesión la aplicación es inutilizable en cuanto se
recarga; sin desconexión no se puede prestar el equipo ni cambiar de usuario.

**Independent Test**: se puede probar recargando la página dentro de una sesión y comprobando que
se conserva, y pulsando «Desconectar» para verificar que se vuelve a la pantalla inicial y que
las pantallas protegidas dejan de mostrarse.

**Acceptance Scenarios**:

1. **Given** una sesión activa, **When** la persona recarga la página, **Then** sigue en el home
   de su rol sin volver a introducir credenciales.
2. **Given** una sesión activa, **When** la persona pulsa «Desconectar», **Then** vuelve a la
   pantalla inicial y no queda ninguna sesión utilizable en el cliente.
3. **Given** una sesión cerrada, **When** la persona intenta abrir una pantalla protegida,
   **Then** se le presenta la pantalla inicial de acceso.
4. **Given** una persona sin sesión que solicita una pantalla protegida de su rol, **When** se
   identifica correctamente, **Then** llega a la pantalla solicitada.
5. **Given** una persona sin sesión que solicita una pantalla de otro rol, **When** se identifica
   correctamente, **Then** llega al home de su propio rol.
6. **Given** una sesión activa, **When** el backend deja de aceptarla durante cualquier
   operación, **Then** la aplicación cierra la sesión, vuelve a la pantalla inicial y explica
   que debe volver a identificarse.
7. **Given** una sesión cerrada, **When** la persona pulsa «Desconectar» de nuevo desde el
   historial del navegador, **Then** no se produce ningún efecto ni error visible.

---

### Edge Cases

- **Credenciales con espacios**: se recortan los espacios accidentales al principio y al final
  del login antes de validar el formulario.
- **Contraseña con espacios internos**: se envía tal cual; no se recorta.
- **Mayúsculas en el login**: se respeta lo introducido; la aplicación no normaliza el login.
- **Sesión rechazada a mitad de una pantalla**: la persona ve el aviso y vuelve a la pantalla
  inicial; la pantalla no queda a medio cargar ni muestra datos de la sesión anterior.
- **Fallo de red durante el acceso**: se muestra el error técnico y el formulario conserva lo
  escrito salvo la contraseña.
- **Rol no reconocido en la respuesta de acceso**: se trata como acceso fallido; no se crea
  sesión y se muestra el mensaje genérico de acceso no válido.
- **Cualquier sección sin backend**: abre su propia pantalla con el título y el aviso de
  funcionalidad no disponible; no solicita datos ni muestra un error.
- **Varias pestañas**: cada pestaña mantiene su propia sesión; desconectar en una no cierra las
  demás.
- **Cierre del navegador**: la sesión se descarta; al volver a abrir la aplicación se presenta la
  pantalla inicial de acceso.
- **Recarga en una pantalla protegida sin sesión**: se presenta la pantalla inicial de acceso.
- **Volver atrás tras desconectar**: no se recupera contenido protegido desde la caché del
  navegador.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (H1)**: La pantalla inicial MUST ofrecer un formulario con exactamente dos campos,
  login y contraseña, y una única acción de acceso.
- **FR-002 (H1)**: La aplicación MUST impedir el envío cuando falte el login o la contraseña,
  indicar el campo afectado y situar el foco en él.
- **FR-003 (H1)**: La aplicación MUST validar las credenciales únicamente contra el backend;
  MUST NOT existir ningún usuario, contraseña ni rol codificado en el cliente.
- **FR-004 (H1, H2, H9)**: Tras una validación correcta, la aplicación MUST crear la sesión con
  los datos devueltos por el backend y llevar a la persona al home de su rol, salvo que exista una
  pantalla solicitada de su propio rol, en cuyo caso se aplica FR-013.
- **FR-005 (H1)**: Ante credenciales rechazadas, la aplicación MUST permanecer en la pantalla
  inicial, mostrar un mensaje comprensible y no crear sesión.
- **FR-006 (H1)**: El mensaje de credenciales rechazadas MUST ser idéntico para login
  inexistente, contraseña incorrecta y usuario desactivado, y MUST NOT revelar cuál de los tres
  casos se ha producido.
- **FR-007 (H1)**: La aplicación MUST distinguir visualmente el fallo de credenciales del fallo
  técnico de comunicación, y en el segundo caso MUST permitir reintentar sin recargar.
- **FR-008 (H1)**: Mientras se valida el acceso, la aplicación MUST mostrar un estado de carga y
  bloquear el reenvío del formulario.
- **FR-009 (H2)**: El home de `ADMINISTRADOR` MUST ofrecer las opciones **Usuarios**,
  **Tipos de IVA**, **Formas de Pago** y **Desconectar**.
- **FR-010 (H9)**: El home de `USUARIO` MUST ofrecer las opciones **Perfil**,
  **Datos de Facturación**, **Clientes**, **Facturas**, **Pagos** y **Desconectar**.
- **FR-011 (H2, H9)**: Cada rol MUST ver únicamente las opciones de su propio menú; ninguna
  persona MUST poder alcanzar mediante navegación las opciones del otro rol.
- **FR-012 (H2, H9)**: La aplicación MUST impedir que una persona autenticada vea el contenido de
  una pantalla reservada a otro rol, y MUST devolverla a su propio home.
- **FR-013 (H1)**: Toda pantalla protegida MUST exigir una sesión activa; sin ella la aplicación
  MUST presentar la pantalla inicial de acceso. Tras un acceso correcto MUST abrirse la pantalla
  solicitada si pertenece al rol de la persona; en caso contrario, el home de su rol.
- **FR-014 (H1)**: La sesión MUST mantenerse tras una recarga de la página mientras el backend
  siga aceptándola, sin volver a solicitar credenciales, y MUST descartarse al cerrar la pestaña
  o el navegador. Cada pestaña MUST mantener su propia sesión.
- **FR-015 (H1, H2, H9)**: «Desconectar» MUST cerrar la sesión en el cliente y devolver a la
  pantalla inicial; MUST NOT invocarse ninguna operación de cierre que el backend no ofrezca.
- **FR-016**: Cuando el backend indique que la sesión ya no es válida durante cualquier
  operación, la aplicación MUST cerrar la sesión, volver a la pantalla inicial y mostrar el aviso
  «Tu sesión ha caducado. Vuelve a identificarte.».
- **FR-017**: Cualquier pantalla de la aplicación MUST poder conocer qué persona ha iniciado
  sesión y con qué rol, sin que cada pantalla resuelva esa información por su cuenta.
- **FR-018 (H2, H9)**: Toda entrada de menú cuya funcionalidad aún no esté implementada MUST
  abrir una pantalla propia con el título de la sección y un aviso de funcionalidad no
  disponible. Esas pantallas MUST NOT solicitar datos ni simular contenido. Se aplica a
  **Perfil**, **Datos de Facturación**, **Clientes**, **Facturas**, **Pagos**, **Usuarios**,
  **Tipos de IVA** y **Formas de Pago**.
- **FR-019**: La aplicación MUST NOT implementar registro de usuarios, recuperación de contraseña,
  cambio de rol, renovación de sesión ni cierre de sesión en el servidor, porque el backend no
  los ofrece.
- **FR-020 (H1, H2, H9)**: Los textos de la interfaz MUST estar en español y usar el vocabulario
  de las historias (home, desconectar, login) de forma consistente.
- **FR-021**: La aplicación MUST tratar la credencial de sesión como opaca: MUST NOT leer su
  contenido, MUST NOT calcular su caducidad y MUST NOT renovarla. La única señal de fin de sesión
  es el rechazo del backend.
- **FR-022**: Si la validación es correcta pero el rol recibido no es `ADMINISTRADOR` ni
  `USUARIO`, la aplicación MUST tratarlo como acceso fallido: MUST NOT crear sesión y MUST
  mostrar el mismo mensaje genérico de acceso no válido.
- **FR-023 (H1)**: Si la persona ya tiene una sesión activa y abre la pantalla de acceso, la
  aplicación MUST redirigirla a su home sin mostrar el formulario.
- **FR-024 (H2, H9)**: La cabecera común MUST mostrar el nombre de la persona autenticada y su
  rol, junto a la acción «Desconectar».

### Key Entities

- **Persona autenticada**: quien ha superado la validación. Datos visibles: login, nombre, rol y
  estado; proceden de la respuesta del backend en el acceso y no se editan en esta funcionalidad.
- **Sesión**: credencial de acceso emitida por el backend junto con los datos de la persona.
  Estados observables: inexistente, activa, rechazada por el backend y cerrada por la persona.
- **Rol**: `ADMINISTRADOR` o `USUARIO`. Determina el home y el conjunto de opciones de menú
  visibles. No se crean ni se modifican roles en esta funcionalidad.
- **Home de rol**: pantalla de aterrizaje asociada a cada rol, con su menú y la acción de
  desconectar.
- **Opción de menú**: entrada visible con nombre, pantalla de destino y rol o roles a los que
  pertenece.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: una persona con credenciales válidas completa el acceso y ve el home de su rol en
  menos de 30 segundos desde que abre la aplicación, sin ayuda externa.
- **SC-002**: el 100 % de los intentos con credenciales incorrectas muestra un mensaje
  comprensible, no crea sesión y deja el formulario disponible para reintentar.
- **SC-003**: el 100 % de las personas que acceden ven exactamente las opciones de su rol y
  ninguna del otro rol, en una comprobación con los dos perfiles de demostración.
- **SC-004**: el 100 % de las sesiones todavía aceptadas por el backend se conservan tras una
  recarga, sin volver a pedir credenciales.
- **SC-005**: tras desconectar, el 100 % de los intentos de abrir una pantalla protegida termina
  en la pantalla inicial, sin mostrar contenido de la sesión anterior.
- **SC-006**: el cierre de sesión produce cero llamadas al backend, coherente con que el backend
  no ofrece esa operación.
- **SC-007**: revisando los mensajes de acceso, una persona ajena al proyecto no puede deducir si
  un login concreto existe: los tres casos de rechazo son indistinguibles.
- **SC-008**: el 100 % de los campos del formulario de acceso tiene etiqueta asociada y se puede
  completar y enviar solo con teclado.
- **SC-009**: tras cerrar y reabrir el navegador, el 100 % de los accesos comienza sin sesión y
  exige credenciales.
- **SC-010**: el 100 % de las entradas de menú sin funcionalidad implementada abre una pantalla
  con su título y un aviso visible, sin peticiones de datos y sin mensajes de error.
- **SC-011**: ante una respuesta de acceso con un rol no reconocido, no se crea ninguna sesión y
  el 100 % de los casos muestra el mensaje genérico de acceso no válido.

## Assumptions

- La aplicación se usa en un navegador de escritorio con conexión estable; no se especifican
  requisitos móviles ni de navegadores concretos.
- La pantalla inicial de la aplicación es la de acceso; no hay contenido público adicional.
- La sesión sobrevive a una recarga de la página y se descarta al cerrar la pestaña o el
  navegador (decidido en la aclaración del 2026-12-14). El mecanismo concreto de almacenamiento
  se decide en el plan.
- La caducidad efectiva de la sesión la determina el backend; la aplicación no la calcula ni la
  renueva (aclaración del 2026-12-14).
- El backend solo emite hoy los roles `ADMINISTRADOR` y `USUARIO`; cualquier otro valor se trata
  como acceso fallido (aclaración del 2026-12-14).
- Los datos de demostración (`admin`/`ADMINISTRADOR` y `user`/`USUARIO`) son válidos únicamente en
  el entorno de desarrollo y no se incluyen en el código de la aplicación.
- Todas las entradas de menú de H2 y H9 se muestran aunque su funcionalidad no exista todavía en
  el backend; abren una pantalla con aviso de no disponible (aclaración del 2026-12-14).
- Los errores del backend se traducen a mensajes propios: no se muestra el texto interno del
  servidor ni detalles técnicos.
- El resto de pantallas de gestión (clientes, facturas, pagos, usuarios, tipos de IVA, formas de
  pago) son funcionalidades posteriores que consumirán esta navegación.

## Dudas abiertas

Ninguna pendiente. Las dos dudas registradas en la primera versión (identidad en la cabecera y
texto del aviso de sesión rechazada) se resolvieron en la sesión de aclaración del 2026-12-14 y
quedan documentadas en «Clarifications».
