# Implementation Plan: Perfil y datos de facturación

**Branch**: `004-perfil-datos-fiscales` (sin Git; directorio de especificación) | **Date**:
2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-perfil-datos-fiscales/spec.md`

## Summary

Dos pantallas del home de usuario (H9), una por historia, sobre el contrato verificado de
`/api/perfil` y `/api/datos-facturacion`:

- **Perfil (H10)**: mostrar login, rol, estado y fechas como solo lectura; editar nombre, email y,
  opcionalmente, contraseña.
- **Datos de facturación (H11)**: editar los datos fiscales, el tipo de entidad y los valores por
  defecto (tipo de IVA activo y forma de pago propia activa), con creación implícita en el primer
  guardado.

Enfoque: reutilizar la infraestructura existente (Axios, `ApiError`, `CampoTexto`, `ErrorNotice`,
`MainLayout`, router, `Password` y `Dropdown` de PrimeReact) y añadir dos servicios, tres hooks, dos
páginas y un pequeño módulo de validación compartido. Sin dependencias nuevas y sin tocar la sesión
(la cabecera conserva el usuario hasta volver a entrar, por decisión de la aclaración).

## Technical Context

**Language/Version**: TypeScript 5.9 `strict`, React 19.3.1, Vite 8.4.

**Primary Dependencies**: `react`, `react-dom`, `react-router-dom` 7.18.7, `axios` 1.22,
`primereact` 10.9.9. Ninguna nueva.

**Storage**: ninguna nueva; la sesión sigue en `sessionStorage` (001). Los datos de facturación y el
perfil viven solo en el servidor.

**Testing**: Vitest 4.1 + Testing Library + jsdom.

**Target Platform**: navegador de escritorio; Vite en 5173.

**Project Type**: SPA única en `src/`, backend externo.

**Performance Goals**: dos formularios de una sola lectura y un guardado; sin paginación ni listas.
Se exige una respuesta perceptible, no cifras concretas.

**Constraints**: solo `USUARIO`; identidad tomada del token, sin `id` en la petición; el `PUT` de
datos de facturación sustituye el registro completo (los vacíos viajan como `null`); contraseña
opcional y «las dos o ninguna»; el tipo de IVA debe existir y la forma de pago pertenecer al
usuario; sin borrado de datos de facturación; la sesión no se refresca tras guardar el perfil.

**Scale/Scope**: 2 rutas, 2 páginas, 3 hooks, 2 servicios nuevos (+1 función en `tipoIVAService`),
7 ficheros de prueba nuevos y 1 ampliado, con 43 pruebas nuevas.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Resultado | Cómo lo cumple el plan |
| --- | --- | --- |
| I. Backend externo e inmutable | PASS | Solo `GET/PUT` de §5.8 y §5.9, verificados en §12.5; sin reglas inventadas |
| II. Trazabilidad H1–H16 | PASS | Cada FR conserva H10/H11 y el plan lo propaga a ruta, fichero y prueba |
| III. Separación de capas | PASS | Servicios con las rutas; páginas y componentes no conocen Axios ni URLs |
| IV. Tipado y estados completos | PASS | DTO explícitos; carga, error, vacío, éxito y guardado definidos por pantalla |
| V. Sesión JWT justificada | PASS | Sin cambios de sesión; `403` con cuerpo es permisos; no se inventa refresco |
| VI. Accesibilidad, pruebas, simplicidad | PASS | Formularios manuales, etiquetas y foco, pruebas por frontera, sin dependencias nuevas |

No hay violaciones que justificar. Resultado: **PASS**.

## Project Structure

### Documentation (this feature)

```text
specs/004-perfil-datos-fiscales/
├── plan.md              # Este fichero
├── research.md          # Fase 0: decisiones y alternativas
├── data-model.md        # Fase 1: tipos, validaciones y estados
├── quickstart.md        # Fase 1: escenarios de validación
├── contracts/
│   └── perfil-datos-api.md  # Contrato de los servicios de perfil y facturación
├── checklists/
│   └── requirements.md  # Calidad de la especificación
└── tasks.md             # Fase 2 (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── api/
│   ├── perfilService.ts             # NUEVO: GET y PUT /api/perfil
│   ├── datosFacturacionService.ts   # NUEVO: GET (404 → null) y PUT
│   ├── tipoIVAService.ts            # MOD: listarTiposIVAActivos()
│   ├── validacion.ts                # NUEVO: PATRON_EMAIL y esEmailValido()
│   ├── types.ts                     # MOD: PerfilUpdateInput, TipoEntidad, DatosFacturacion
│   ├── index.ts                     # MOD: exporta servicios y tipos
│   └── (dos ficheros *.test.ts nuevos)
├── hooks/
│   ├── usePerfil.ts                 # NUEVO: carga y guarda el perfil
│   ├── useDatosFacturacion.ts       # NUEVO: carga (o vacío) y guarda
│   ├── useCatalogosFacturacion.ts   # NUEVO: IVA activos + formas activas propias
│   └── (tres ficheros *.test.tsx nuevos)
├── pages/usuario/
│   ├── PerfilPage.tsx               # NUEVO: solo lectura + formulario
│   ├── DatosFacturacionPage.tsx     # NUEVO: datos fiscales + valores por defecto
│   └── (dos ficheros *.test.tsx nuevos)
├── pages/admin/UsuarioFormPage.tsx  # MOD: usa esEmailValido (sin cambio de comportamiento)
├── pages/usuario/ClienteFormPage.tsx # MOD: usa esEmailValido (sin cambio de comportamiento)
├── router/AppRouter.tsx             # MOD: dos rutas y retirada de sus marcadores
└── styles/app.css                   # MOD: bloque de solo lectura y rejilla del formulario
```

**Structure Decision**: se mantiene la estructura por capas de las funcionalidades anteriores. No se
crea una abstracción de formulario: cada historia tiene reglas propias (contraseña opcional en
H10; campos opcionales y referencias en H11) que una abstracción común ocultaría.

## Diseño

### Rutas

| Ruta | Pantalla | Protección |
| --- | --- | --- |
| `/usuario/perfil` | `PerfilPage` | `ProtectedRoute rolRequerido="USUARIO"` + `MainLayout` |
| `/usuario/datos-facturacion` | `DatosFacturacionPage` | ídem |

Ambas rutas ya existen como marcador; se sustituyen por las páginas y se excluyen del bucle que
genera `SectionUnavailablePage`, que sigue cubriendo `facturas` y `pagos`.

### Servicios

`perfilService` y `datosFacturacionService` devuelven datos de dominio y no capturan errores, con
una excepción documentada: el `404` **vacío** de los datos de facturación es la señal de «sin
registro» del contrato (§5.9) y el servicio lo traduce a `null`. Firmas y reglas en
`contracts/perfil-datos-api.md`.

### Hooks

- **`usePerfil()`**: carga con `GET /api/perfil` al montar; expone `perfil`, `cargando`,
  `errorCarga`, `guardando`, `errorGuardado` y `guardar(datos)`. Tras el `PUT`, `perfil` pasa a ser
  la respuesta del servidor.
- **`useDatosFacturacion()`**: carga con `GET /api/datos-facturacion`; `datos` puede ser `null` (sin
  registro, no es error). Expone `guardando`, `errorGuardado` y `guardar(datos)`, que sustituye
  `datos` con la respuesta.
- **`useCatalogosFacturacion()`**: obtiene en paralelo `listarTiposIVAActivos()` y
  `listarFormasPago(usuarioId, true)` con el usuario de `useAuth()`; expone `tiposIVA`,
  `formasPago`, `cargando`, `error` y `recargar`.

Los tres siguen el patrón de las funcionalidades 002 y 003: `useCallback` en las operaciones que
usa un `useEffect`, y el comentario de excepción de `react-hooks/set-state-in-effect` en la carga
inicial.

### Páginas y componentes

- **Perfil**: bloque de solo lectura (login, rol, estado, fecha de creación y último acceso)
  renderizado como `<dl>` —no como controles deshabilitados— y formulario con nombre, email,
  contraseña y repetición. Contraseñas con `Password` (`feedback={false}`, `toggleMask`,
  `autoComplete="new-password"`).
- **Datos de facturación**: rejilla de nueve campos de texto (mismo patrón que el formulario de
  clientes) y tres `Dropdown`: tipo de entidad, tipo de IVA y forma de pago. Los dos últimos llevan
  `showClear` para poder dejar el valor por defecto vacío. Si no hay datos, se muestra un aviso
  informativo y el formulario vacío.

### Estados de interfaz

| Pantalla | Carga | Error de carga | Vacío | Guardando | Éxito |
| --- | --- | --- | --- | --- | --- |
| Perfil | Progreso | Aviso + reintentar + volver | — | Botón en progreso | Aviso y datos del servidor; se permanece |
| Datos de facturación | Progreso | Aviso + reintentar + volver | Formulario vacío + aviso | Botón en progreso | Aviso y datos del servidor; se permanece |
| Catálogos de H11 | Progreso en los `Dropdown` | Aviso + reintentar; guardado deshabilitado | Desplegables vacíos | — | Opciones disponibles |

### Validaciones visibles

Las de `data-model.md`, copiadas del contrato: obligatoriedad y longitudes del perfil, formato de
email, contraseña mínima y coincidencia; longitudes de los campos fiscales y formato del email de
contacto. **No se validan** formatos que el backend no impone: NIF, código postal, teléfono,
cuenta bancaria ni el tipo de entidad más allá del catálogo.

### Manejo de errores

Se reutiliza `toApiError`:

| Señal | Tratamiento |
| --- | --- |
| `400` con mapa | Mensajes junto al campo y foco en el primero |
| `400` con `message` (email duplicado, contraseñas, referencias) | Aviso general sobre el formulario |
| `403` con cuerpo | Aviso de permisos; no cierra sesión |
| `403` vacío | Lo gestiona el interceptor |
| `404` vacío en datos de facturación | `null`: formulario vacío, no error |
| `5xx` / sin respuesta | Aviso con reintento |

### Pruebas

Ocho ficheros con pruebas (detalle en `quickstart.md` §4): siete nuevos —tres de servicio, tres de
hook y dos de página— y un caso añadido a `tipoIVAService.test.ts`.

## Trazabilidad

| Historia | Requisitos | Ficheros | Verificación |
| --- | --- | --- | --- |
| H10 | FR-001 a FR-013 | `perfilService.ts`, `usePerfil.ts`, `PerfilPage.tsx`, `AppRouter.tsx` | `perfilService.test.ts`, `usePerfil.test.tsx`, `PerfilPage.test.tsx`, quickstart 1–10 |
| H11 | FR-014 a FR-020 | `datosFacturacionService.ts`, `useDatosFacturacion.ts`, `useCatalogosFacturacion.ts`, `DatosFacturacionPage.tsx`, `listarTiposIVAActivos` | `datosFacturacionService.test.ts`, `useDatosFacturacion.test.tsx`, `useCatalogosFacturacion.test.tsx`, `DatosFacturacionPage.test.tsx`, `tipoIVAService.test.ts`, quickstart 11–20 |
| H10, H11 | FR-002 a FR-006 | `validacion.ts`, `ErrorNotice`, `CampoTexto`, `app.css` | pruebas de páginas, quickstart 21–23 |

## Complexity Tracking

Sin violaciones de la constitución. Decisiones con impacto fuera de lo trivial:

| Decisión | Motivo | Alternativa descartada |
| --- | --- | --- |
| El servicio traduce el `404` vacío a `null` | Es la señal de «sin datos» del contrato (§5.9), no un fallo | Mostrar error y obligar a reintentar |
| Guardar sin `id` ni `usuarioId` | El backend los resuelve del token y valida que no sean ajenos (R4) | Reenviar los identificadores leídos |
| Contraseña vacía: se omiten ambos campos | El contrato exige «las dos o ninguna»; omitir evita `400` (R5) | Enviar cadenas vacías |
| Extraer `esEmailValido` | El patrón ya se repite en dos páginas y esta funcionalidad añade dos usos | Cuarta copia local del patrón |
| No refrescar `AuthContext` tras guardar | Decisión de la aclaración (2026-12-14); el formulario sí muestra los datos nuevos | Añadir `actualizarUsuario` al contexto |

## Re-evaluación tras el diseño

| Principio | Resultado | Nota |
| --- | --- | --- |
| I | PASS | Dos rutas y dos servicios sobre operaciones verificadas; `404` y `400` documentados |
| II | PASS | Trazabilidad H10/H11 → FR → ficheros → pruebas |
| III | PASS | `api/` concentra transporte; las páginas usan hooks |
| IV | PASS | DTO con campos nulos explícitos y estados por pantalla |
| V | PASS | Sin cambios de sesión; la cabecera mantiene el usuario, documentado en el spec |
| VI | PASS | Etiquetas, foco, formularios manuales y ocho ficheros de prueba |

## Resultado de la verificación (2026-12-14)

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores ni avisos |
| `npm run build` | Correcto; sin errores de tipos |
| `npm test` | **170 pruebas** en verde en 34 ficheros (127 antes de esta funcionalidad) |
| Escenarios manuales de `quickstart.md` | **Pendientes**: requieren navegador y backend en marcha |
| Prueba contra el backend real desde el navegador | **No realizada** |

## Deuda de documentación detectada

La constitución v1.0.0 afirma en «Restricciones técnicas y de alcance» que H10 y H11 no tienen
endpoints verificados y que su contrato asumido está en `doc/backend-context.md` §13. Eso ya no es
cierto: §5.8 y §5.9 recogen el contrato verificado y §13 es ahora el historial. Se propone una
enmienda **PATCH 1.0.1** que sustituya esa viñeta por «H10 y H11 tienen contrato verificado y se
aíslan en sus servicios». La gobernanza exige aprobación humana, así que **no se aplica aquí**.

## Preguntas pendientes

Ninguna de producto: las cinco dudas del spec se cerraron en la aclaración del 2026-12-14. Queda
una decisión de interfaz ya resuelta en este plan: los datos de solo lectura del perfil se muestran
en un bloque superior y no se envían (R7).
