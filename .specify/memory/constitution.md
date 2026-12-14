<!--
Sync Impact Report
==================
- Version change: sin versión (plantilla con marcadores) → 1.0.0
- Bump rationale: ratificación inicial. El archivo solo contenía la plantilla de Spec Kit sin
  valores de proyecto, por lo que no hubo principios previos que conservar. Se adopta 1.0.0
  como primera versión estable (MAJOR 1, MINOR 0, PATCH 0).
- Modified principles: ninguna (primera adopción)
- Added principles:
  - I. Backend externo e inmutable (NON-NEGOTIABLE)
  - II. Trazabilidad de las historias de usuario (NON-NEGOTIABLE)
  - III. Separación de capas y transporte HTTP centralizado
  - IV. Tipado explícito y estados de interfaz completos
  - V. Sesión JWT justificada y autorización delegada
  - VI. Accesibilidad, pruebas, simplicidad y revisión humana
- Added sections:
  - Restricciones técnicas y de alcance
  - Flujo de desarrollo, documentación y calidad
- Removed sections: ninguna
- Follow-up TODOs: ninguno (no quedan marcadores sin resolver)
- Nota de aplicación: el andamiaje actual de la SPA está en JavaScript (.jsx). El Principio IV
  fija TypeScript como obligatorio; la migración se planifica como trabajo de especificación y
  no forma parte de esta enmienda.
-->

# Constitución de la SPA React de FACTURAaaS

## Core Principles

### I. Backend externo e inmutable (NON-NEGOTIABLE)

El backend Spring Boot de FACTURAaaS es un sistema externo e inmutable: su código,
configuración, esquema y reglas de negocio NO se modifican desde este proyecto. Toda decisión de
integración se apoya en `doc/backend-context.md` y en el contrato real de la API, que son la
única referencia admisible para endpoints, DTO, códigos de estado, formatos de error, roles y
mecanismos de autenticación.

- Está PROHIBIDO inventar operaciones, rutas, campos, roles, reglas de negocio o mecanismos de
  autenticación que el contrato no respalde.
- Toda afirmación sobre el backend MUST clasificarse como hecho verificado, inferencia o
  asunción, e incluir la evidencia que la respalda.
- Cuando el contrato no permita decidir, el trabajo MUST registrar una pregunta abierta o una
  asunción explícita; MUST NOT resolverse por conveniencia.
- Si el comportamiento real del backend contradice la documentación, prevalece el
  comportamiento verificado y se corrige la documentación en el mismo cambio.

**Rationale**: un frontend construido sobre un contrato imaginario falla en el primer contacto
con el sistema real. La inmutabilidad del backend convierte la verificación y la documentación
del contrato en la principal defensa contra ese fallo.

### II. Trazabilidad de las historias de usuario (NON-NEGOTIABLE)

`doc/historias.md` conserva las historias originales H1–H16 y sus identificadores. Toda
especificación, requisito, escenario, tarea, cambio de código y prueba MUST referenciar la
historia de origen mediante su identificador.

- La cadena de trazabilidad MUST ser explícita y verificable:
  historia → requisito → escenario → tarea → código → prueba.
- Los identificadores H1–H16 MUST NOT renumerarse, dividirse en silencio ni reinterpretarse.
- Una historia sin soporte confirmado en el backend MUST tratarse como asunción documentada y
  no como funcionalidad disponible.
- Si una necesidad no encaja en ninguna historia, MUST documentarse la laguna antes de
  implementar, y la historia nueva o ampliada MUST aprobarse por revisión humana.

**Rationale**: la trazabilidad es lo que permite auditar por qué existe cada línea de código y
qué historia se rompe si falla. Sin ella, el alcance crece sin control y las pruebas dejan de
demostrar nada.

### III. Separación de capas y transporte HTTP centralizado

La aplicación se organiza por responsabilidad y no por tecnología: `api/` (transporte y
servicios por dominio), `context/` (estado global de sesión), `hooks/` (lógica de datos
reutilizable), `router/` (rutas y protección), `components/` (presentación) y `pages/`
(orquestación por ruta).

- Las páginas y los componentes MUST NOT importar Axios ni conocer URLs del backend.
- Toda comunicación HTTP MUST pasar por una única instancia de Axios, configurada con URL base,
  tiempo de espera, cabecera JSON e interceptores de autenticación y de error.
- Cada dominio funcional MUST exponer su propio servicio; los servicios MUST devolver datos de
  dominio, nunca la respuesta completa de Axios, y MUST propagar los errores para que la capa
  superior decida.
- La lógica de datos reutilizable MUST vivir en hooks de dominio; las páginas orquestan y las
  páginas y componentes MUST limitar su estado al de la pantalla.
- Las dependencias MUST fluir en un solo sentido: páginas → hooks → servicios → cliente HTTP.

**Rationale**: una única puerta de salida HTTP permite cambiar autenticación, errores o URL
base en un punto. Si las vistas conocen URLs, cada cambio del contrato se convierte en una
cacería por todo el código.

### IV. Tipado explícito y estados de interfaz completos

El código se escribe en TypeScript con tipos explícitos para los datos del contrato y para las
fronteras entre capas.

- El uso de `any` está prohibido; cuando el tipo sea desconocido MUST modelarse con una unión,
  un genérico acotado o una comprobación en tiempo de ejecución.
- Los DTO del contrato MUST modelarse como tipos del proyecto y mantenerse alineados con
  `doc/backend-context.md`.
- Toda pantalla que consuma datos remotos MUST tratar de forma explícita los cuatro estados:
  carga, error, vacío y éxito.
- Los mensajes de error mostrados al usuario MUST ser legibles y derivados del contrato; MUST
  NOT volcarse mensajes crudos ni detalles internos del servidor.
- Los formularios controlados y su validación MUST ser explícitos; las reglas MUST proceder del
  contrato o de la historia, no de suposiciones silenciosas.

**Rationale**: los tipos y los estados explícitos convierten los fallos de integración en
errores de compilación o en pantallas previsibles, en lugar de comportamientos intermitentes
que solo aparecen con el backend real.

### V. Sesión JWT justificada y autorización delegada

La gestión de la sesión MUST derivarse del contrato real y MUST estar justificada por escrito.

- Está PROHIBIDO exponer secretos, credenciales o claves en variables `VITE_*`; solo se admite
  configuración pública, como la URL base de la API.
- MUST documentarse dónde se persiste el token, con qué riesgos y por qué esa opción es
  preferible a las alternativas.
- Está PROHIBIDO inventar *refresh token*, revocación, *logout* de servidor o endpoint de perfil
  si el contrato no los ofrece; el cierre de sesión es local y MUST describirse como tal.
- El interceptor de errores MUST traducir el contrato real: `403` como pérdida de sesión o ruta
  inexistente, `400` con mensaje de acceso denegado como falta de permisos, `401` como
  credenciales incorrectas en el login; MUST NOT asumirse `404` para recursos ausentes.
- La protección de rutas es una mejora de experiencia; la autorización efectiva corresponde
  siempre al backend. La interfaz MUST asumir que el servidor puede denegar cualquier operación.

**Rationale**: la seguridad del cliente no protege datos; solo evita pantallas incoherentes. Y
un mecanismo de sesión inventado produce errores imposibles de depurar contra un backend que
nunca lo implementó.

### VI. Accesibilidad, pruebas, simplicidad y revisión humana

La calidad se demuestra con comportamiento observable y con decisiones que otra persona puede
revisar.

- Toda pantalla MUST cumplir lo básico de accesibilidad: etiquetas asociadas a controles, foco
  visible, navegación por teclado, nombres accesibles en acciones sin texto y contraste
  suficiente.
- Los servicios MUST probarse contra el contrato con mocks; la interfaz MUST probarse por
  comportamiento observable, incluidos los estados de carga, error, vacío y éxito.
- Las pruebas existentes MUST NOT desactivarse ni alterarse para ocultar fallos.
- La simplicidad es un requisito: MUST preferirse la solución más pequeña que cumpla la
  historia, y cualquier abstracción nueva MUST justificarse por repetición real.
- Ningún cambio se considera terminado sin revisión humana; la persona decide y el agente
  propone.

**Rationale**: la accesibilidad y las pruebas son parte del producto, no un extra posterior. Y
sin revisión humana, la velocidad de generación se convierte en deuda que nadie ha leído.

## Restricciones técnicas y de alcance

- **Stack obligatorio**: React (SPA con Vite), TypeScript, React Router, Axios y PrimeReact. La
  incorporación de otra librería de estado, de formularios, de componentes, de router o de
  cliente HTTP MUST justificarse y aprobarse en la especificación.
- **Lenguaje**: TypeScript con tipos explícitos en código nuevo. El andamiaje existente en
  JavaScript MUST migrarse cuando una historia toque esos archivos, sin reescrituras masivas no
  pedidas.
- **Backend**: no se modifica. Toda carencia se registra como asunción o pregunta abierta en
  `doc/backend-context.md`.
- **Historias sin contrato confirmado**: H10 (Perfil) y H11 (Datos de facturación) no tienen
  endpoints verificados. Su contrato asumido está en `doc/backend-context.md` §13 y MUST
  aislarse en sus propios servicios para que un cambio de ruta afecte a un solo archivo.
- **Configuración**: las variables `VITE_*` solo contienen valores públicos. La URL base del
  backend MUST tener un valor por defecto local y MUST poder sobrescribirse por entorno.
- **Idioma**: los textos de interfaz y la documentación se escriben en español; los
  identificadores de dominio siguen el vocabulario del API y los verbos técnicos (componentes,
  hooks, HTTP) se mantienen en inglés.
- **Alcance**: la SPA no implementa reglas de negocio que el backend ya aplica ni duplica
  cálculos que el servidor impone; los muestra.

## Flujo de desarrollo, documentación y calidad

- **Especificación primero**: toda funcionalidad nace de una especificación derivada de las
  historias H1–H16, con criterios de aceptación y escenarios, aprobada antes de escribir código.
- **Orden de implementación**: servicio → hook → página → ruta → prueba. Ninguna capa superior
  se adelanta a la inferior.
- **Documentación viva**: si cambia el comportamiento esperado o el contrato, la especificación
  y `doc/backend-context.md` MUST actualizarse en el mismo cambio; una asunción que se confirma
  MUST convertirse en hecho verificado con su evidencia.
- **Verificación real**: se usan los scripts existentes del proyecto (`dev`, `build`, `lint` y
  los tests disponibles). Está prohibido afirmar que se ejecutó una prueba que no existe o que
  un comportamiento funciona contra el backend sin haberlo comprobado.
- **Revisión de cumplimiento**: cada especificación y cada cambio MUST revisarse contra esta
  constitución antes de integrarse; la complejidad añadida MUST justificarse.
- **Definición de terminado**: historia trazada, estados de interfaz cubiertos, accesibilidad
  revisada, pruebas en verde, documentación actualizada y revisión humana realizada.

## Governance

Esta constitución prevalece sobre cualquier otra práctica, convención o preferencia del
proyecto. En caso de conflicto, gana la constitución; cualquier excepción MUST documentarse,
justificarse y aprobarse por revisión humana antes de aplicarse.

**Procedimiento de enmienda**:

1. Propuesta escrita con el cambio, la motivación y el impacto sobre principios, historias y
   documentación.
2. Análisis de compatibilidad: qué prácticas existentes dejan de cumplir la constitución.
3. Aprobación por revisión humana.
4. Actualización del documento, del informe de impacto y de las especificaciones afectadas en el
   mismo cambio.

**Política de versionado** (semántico):

- **MAJOR**: eliminación o redefinición incompatible de principios o de gobernanza.
- **MINOR**: nuevo principio o sección, o ampliación material de la guía existente.
- **PATCH**: aclaraciones, correcciones de redacción y refinamientos no semánticos.

La versión y las fechas MUST mantenerse en la línea final del documento, en formato ISO
`YYYY-MM-DD`.

**Cumplimiento**: toda especificación, tarea y revisión MUST verificar los principios. Un
incumplimiento bloquea la integración salvo excepción aprobada y registrada. El contrato del
backend MUST revisarse al menos en cada cambio de alcance, y las asunciones pendientes (H10 y
H11) MUST resolverse en cuanto exista evidencia verificable.

**Version**: 1.0.0 | **Ratified**: 2026-12-14 | **Last Amended**: 2026-12-14
