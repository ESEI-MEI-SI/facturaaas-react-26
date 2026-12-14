# Research: Perfil y datos de facturación

**Feature**: `004-perfil-datos-fiscales` | **Fecha**: 2026-12-14 | **Fase**: 0

Decisiones técnicas que resuelven los huecos del contexto, sobre el contrato verificado de
`doc/backend-context.md` §5.8, §5.9 y §12.5, y las cinco aclaraciones del 2026-12-14.

---

## R1. Dos dominios con servicio propio y hooks de ficha

**Decision**:

| Área | Servicio | Hook principal | Otros |
| --- | --- | --- | --- |
| Perfil | `perfilService` | `usePerfil()` | — |
| Datos de facturación | `datosFacturacionService` | `useDatosFacturacion()` | `useCatalogosFacturacion()` para los desplegables |

**Rationale**: son dos recursos distintos con identidad implícita (el token) y comparten la forma de
los formularios ya probados en 002 y 003. Separar los servicios aísla cada ruta: un cambio de
endpoint afecta a un solo fichero.

**Alternatives considered**:
- Un único `usuarioService` con perfil y facturación: mezcla dos contratos con errores distintos
  (`404` de facturación frente a `403` de perfil).
- Un hook genérico de formulario: H10 y H11 validan cosas distintas y una abstracción las ocultaría.

---

## R2. El `404` vacío de facturación se traduce en el servicio

**Decision**: `obtenerDatosFacturacion()` devuelve `null` cuando el backend responde `404` **con
cuerpo vacío**; cualquier otro `404` se propaga como error.

**Rationale**: §5.9 y §12.5 V9 fijan que el único `404` del flujo normal es «este usuario aún no
tiene datos» y llega sin cuerpo. Traducirlo en la capa de servicios evita que cada página aprenda
la excepción y cumple FR-017: la ausencia de registro no es un error. Exigir el cuerpo vacío
mantiene la regla de no convertir un fallo en un resultado que parezca correcto.

**Alternatives considered**:
- Tratarlo en la página: repetiría la comprobación y el tipo de error.
- Tratar cualquier `404` como vacío: ocultaría rutas inexistentes.

---

## R3. Sustitución completa: el formulario envía todos los campos

**Decision**: el `PUT` de datos de facturación envía siempre el objeto completo. Los campos de
texto vacíos viajan como `null`; los desplegables sin valor, como `null`.

**Rationale**: §5.9 regla 1 y §12.5 V12 demuestran que el `PUT` es sustitutivo: un campo omitido se
guarda como `null`. Enviar todo hace explícito qué se borra (FR-018) y evita que un guardado parcial
destruya datos sin que el formulario lo muestre. El tipo `DatosFacturacionInput` obliga a declarar
cada campo, así que el compilador impide olvidar uno.

**Alternatives considered**:
- Enviar solo los campos cambiados: el backend borraría el resto.
- Enviar cadenas vacías: el contrato las guarda como texto vacío, no como ausencia.

---

## R4. Sin `id` ni `usuarioId` en la petición

**Decision**: ni el `GET` ni el `PUT` envían identificadores. La respuesta se usa para pintar, pero
no se reenvía.

**Rationale**: el backend resuelve el usuario desde el token y comprueba, si llegan, que
`usuarioId` sea el propio y que `id` coincida con el registro existente (§5.9 reglas 2 y 3). Omitir
ambos es válido para crear y para actualizar, y elimina cualquier posibilidad de enviar un
identificador ajeno. FR-020 queda garantizado por construcción.

**Alternatives considered**:
- Reenviar el `id` leído: válido, pero añade un dato que la interfaz no necesita.
- Enviar `usuarioId` desde la sesión: la interfaz no conoce el identificador del token.

---

## R5. Contraseña: se omiten ambos campos cuando está vacía

**Decision**: el formulario envía `password` y `repetirPassword` solo si la persona escribe una
contraseña; si el campo está vacío, no se incluyen en el cuerpo.

**Rationale**: el contrato exige «las dos o ninguna» y responde `400` si llega solo una (§5.8 regla
2, §12.5 V8). Omitir ambos es la representación exacta de «no cambiar». La validación local exige la
repetición, el mínimo de 6 y la coincidencia antes de llamar al servicio (FR-009).

**Alternatives considered**:
- Enviar cadenas vacías: también funciona, pero deja dos campos en el cuerpo que no significan nada.
- Enviar solo `password`: `400` «Las contraseñas no coinciden».

---

## R6. Desplegables de H11: solo activos y propios

**Decision**: `useCatalogosFacturacion()` carga en paralelo `GET /api/tipos-iva/activos` y
`GET /api/formas-pago?usuarioId={id}&soloActivas=true`, con el usuario de `useAuth()`. Los
desplegables permiten limpiar el valor (`showClear`).

**Rationale**: es la decisión de la aclaración del 2026-12-14 y la pauta de §5.9 regla 9. El
backend acepta referencias inactivas, pero la interfaz no las ofrece: si el valor guardado ya no
está activo, el desplegable aparece vacío y el siguiente guardado lo deja sin valor, tal como
recoge FR-016.

**Alternatives considered**:
- Ofrecer todos los tipos y marcar los inactivos: descartado en la aclaración.
- Cargar los catálogos en cada página por separado: duplicaría la petición y el estado.

---

## R7. El perfil no refresca la sesión

**Decision**: tras guardar el perfil, la página actualiza sus campos con la respuesta del `PUT`,
pero `AuthContext` no cambia. La cabecera conserva el nombre anterior hasta volver a entrar.

**Rationale**: es la decisión de la aclaración del 2026-12-14. `AuthContextValue` no expone hoy
ninguna operación para sustituir el usuario y añadirla alteraría el contrato de la sesión por una
mejora que no se ha pedido. El supuesto queda escrito en el spec para que nadie lo confunda con un
fallo.

**Alternatives considered**:
- Añadir `actualizarUsuario` al contexto: descartado por la persona.
- Volver a leer `GET /api/perfil` y refrescar: mismo efecto y una petición más.

---

## R8. Rutas explícitas y retirada de dos marcadores

**Decision**: se declaran `/usuario/perfil` y `/usuario/datos-facturacion` con sus páginas y se
excluyen del bucle de `SectionUnavailablePage`, que se mantiene para `facturas` y `pagos`.

**Rationale**: las dos rutas ya existen en `navigation.ts` y en el router como marcadores; el menú
de H9 no cambia. Es la misma transición que se hizo con clientes en 002 y con el área de
administración en 003.

**Alternatives considered**:
- Añadir rutas nuevas con otro nombre: rompería los enlaces del menú.
- Quitar el bucle entero: `facturas` y `pagos` quedarían sin ruta.

---

## R9. Componentes de PrimeReact verificados en la versión instalada

**Decision**: `CampoTexto` (`InputText` con etiqueta y error), `Password` para las contraseñas,
`Dropdown` para tipo de entidad, IVA y forma de pago, `Message`/`ErrorNotice` para avisos,
`ProgressSpinner` para la carga y `Button` para guardar y cancelar.

Props comprobadas en `primereact@10.9.9`: `Password` (`inputId`, `value`, `feedback`, `toggleMask`,
`autoComplete`, `invalid`, `onChange`, hereda atributos del input), `Dropdown` (`inputId`, `value`,
`options`, `optionLabel`, `optionValue`, `placeholder`, `showClear`, `onChange`), `Message`
(`severity`, `text`).

**Rationale**: no hay PrimeFlex ni PrimeIcons instalados; se mantiene el CSS propio y no se usan
clases ni iconos inexistentes.

**Alternatives considered**:
- `<input type="password">` nativo: rompería la coherencia visual y el `toggleMask`.
- `InputMask` o `Calendar`: no hay formatos ni fechas que enmascarar en H10/H11.

---

## R10. Validación común del email

**Decision**: se extrae `PATRON_EMAIL` y `esEmailValido(valor)` a `src/api/validacion.ts`, se usan
en las dos páginas nuevas y se migran `UsuarioFormPage` y `ClienteFormPage` para eliminar sus
copias locales.

**Rationale**: el patrón ya estaba duplicado en dos páginas y esta funcionalidad añade dos usos más.
Una función pura de tres líneas con una prueba indirecta por página es más simple que cuatro copias;
no se crea una capa nueva ni una librería.

**Alternatives considered**:
- Dejar las copias: cuatro regex iguales que se desincronizan a la primera corrección.
- Una librería de validación: dependencia nueva sin necesidad.

---

## R11. Estados, errores y foco

**Decision**:

| Situación | Tratamiento |
| --- | --- |
| Carga inicial | `ProgressSpinner` con etiqueta accesible |
| Error de carga | `ErrorNotice` + «Reintentar» + «Volver al inicio» |
| `400` con mapa | Mensajes junto al campo; foco en el primero |
| `400` con mensaje | Aviso general sobre el formulario |
| `403` con cuerpo | Aviso de permisos; no cierra sesión |
| `5xx` / sin respuesta | Aviso con reintento |
| Éxito | Aviso de confirmación, datos de la respuesta y se permanece en la pantalla |

**Rationale**: es el mapa común de las funcionalidades anteriores y la aclaración del 2026-12-14
sobre los errores de negocio. El foco en el primer campo inválido ya se usa en los formularios de
clientes y administración.

**Alternatives considered**:
- Un único aviso para todo: perdería la asociación campo-error que el contrato sí ofrece.

---

## R12. Pruebas

| Fichero | Qué cubre |
| --- | --- |
| `api/perfilService.test.ts` | `GET` y `PUT`; cuerpo sin contraseña; errores propagados |
| `api/datosFacturacionService.test.ts` | `GET` con datos y `404` vacío; `PUT` completo con `null`; errores |
| `api/tipoIVAService.test.ts` | Caso añadido: `GET /api/tipos-iva/activos` |
| `hooks/usePerfil.test.tsx` | Carga, error, guardado actualiza el perfil, errores por campo |
| `hooks/useDatosFacturacion.test.tsx` | Sin datos (`null`), carga, guardado |
| `hooks/useCatalogosFacturacion.test.tsx` | Carga en paralelo, error y reintento, usuario nulo |
| `pages/usuario/PerfilPage.test.tsx` | Solo lectura, validaciones, contraseña, éxito, error de negocio, cancelar |
| `pages/usuario/DatosFacturacionPage.test.tsx` | Formulario vacío, longitudes, email, guardado completo, limpiar valor, catálogos, cancelar |

**Rationale**: se prueba cada frontera (servicio, hook, pantalla) de las dos historias, incluidos los
estados de carga, error, vacío y éxito que exige el Principio VI.

---

## Resumen de huecos resueltos

| Hueco | Resolución |
| --- | --- |
| Estructura por dominio | Dos servicios, tres hooks y dos páginas (R1) |
| «Sin datos» de facturación | `404` vacío → `null` en el servicio (R2) |
| Sustitución del registro | Objeto completo con vacíos a `null` (R3) |
| Propiedad y seguridad | Sin identificadores en la petición (R4) |
| Contraseña opcional | Se omiten ambos campos si está vacía (R5) |
| Catálogos por defecto | Solo activos y propios, en paralelo (R6) |
| Sesión tras guardar | No se refresca; documentado (R7) |
| Rutas | Explícitas y fuera de los marcadores (R8) |
| Componentes de UI | Verificados en la versión instalada (R9) |
| Validación del email | Función compartida (R10) |
| Errores y estados | Mapa común y foco en el primer error (R11) |
| Pruebas | Ocho ficheros por frontera (R12) |
