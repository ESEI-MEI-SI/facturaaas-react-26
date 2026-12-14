# AGENTS.md — SPA React + API REST con JWT (plantilla general)

Guía para asistentes de codificación que trabajan en una SPA React que consume un backend REST protegido con JWT. Está pensada para proyectos similares, con o sin documentación de requisitos o de API.

Prioridad general: **claridad y sencillez antes que abstracciones**. El código debe poder ser seguido por una persona con poca experiencia en React.

## 1. Propósito y límites

- El repositorio contiene el **frontend SPA**. El backend se trata como un sistema **externo e inmutable**: no modificar su código, configuración ni modelo de datos (salvo que el usuario lo pida expresamente).
- Objetivos del código:
  - Comprensible para usuarios noveles en React.
  - Organizado por capas de responsabilidad (no por tecnología).
  - Acceso al backend centralizado y desacoplado de las vistas.
  - Formularios manejados manualmente, sin librerías adicionales.

## 2. Fuentes de verdad y gestión de la incertidumbre

Antes de implementar o cambiar algo, localizar qué información existe. **No se asume que haya documentos concretos**; usar lo que haya, por este orden de fiabilidad:

1. Documentación de requisitos/historias de usuario del repositorio (`doc/`, `docs/`, `README`, issues, especificaciones), si existe.
2. Contrato del API: documento descriptivo, OpenAPI/Swagger, colección de peticiones (`.http`, Postman), código del backend si está accesible.
3. Código ya implementado en `src/api/`, `src/hooks/` y `src/pages/` (comportamiento real y convenciones).
4. Lo que el usuario indique en la conversación.

Reglas:

- **No inventar** endpoints, DTO, campos, roles, reglas de negocio, códigos HTTP ni mecanismos de autenticación. Si algo no está confirmado por alguna fuente, preguntar o dejarlo anotado como duda/suposición.
- Separar siempre hechos confirmados, hipótesis y preguntas pendientes.
- Si dos fuentes discrepan (p. ej. documento y código), señalar la evidencia en lugar de elegir en silencio.
- Si existen historias o requisitos, mantener trazabilidad: requisito → página/ruta → hook → servicio → endpoint. Si no existen, describir el comportamiento esperado en una frase y confirmarlo antes de implementar cambios grandes.
- Si cambia el comportamiento, actualizar la documentación del proyecto que lo describa.
- Si el proyecto usa especificaciones tipo Spec Kit (`spec.md`, `plan.md`, `tasks.md`), revisarlas antes de implementar y mantenerlas coherentes.
- El skill `react-project-discovery` describe cómo inspeccionar un proyecto para obtener esta información.

## 3. Stack técnico

Stack de referencia (comprobar en `package.json` qué está realmente instalado y respetarlo):

- React (SPA, normalmente con Vite).
- React Router (`react-router-dom`) para el enrutado.
- Axios como único cliente HTTP.
- Una librería de componentes UI (p. ej. PrimeReact + PrimeFlex + PrimeIcons).
- JWT para autenticación.
- Context API + hooks para estado global (autenticación).
- **Lenguaje:** el que use el proyecto (JavaScript/JSX o TypeScript/TSX). No migrar de uno a otro por iniciativa propia. En JS, documentar con JSDoc cuando ayude; en TS, DTO explícitos y sin `any`.

**No introducir** librerías de estado global, formularios, otro cliente HTTP, otra librería de componentes ni otro router sin petición explícita y justificación.

## 4. Estructura de carpetas (por capas)

```
src/
├── api/        Acceso a datos: cliente Axios único + un servicio por dominio + index
├── context/    Estado global (AuthContext con AuthProvider y useAuth)
├── hooks/      Hooks de dominio (useXxx) + index
├── router/     AppRouter y ProtectedRoute
├── components/ Componentes presentacionales reutilizables (layout/, ui/, ...)
└── pages/      Páginas asociadas a rutas (agrupadas por rol o área si procede)
```

Si el proyecto ya usa otra organización (p. ej. `src/services/` en lugar de servicios en `src/api/`), **respetarla** y aplicar las mismas reglas de responsabilidad.

Restricción principal:
**páginas y componentes no importan Axios ni conocen URLs del backend.** Toda comunicación pasa por la capa de servicios y, normalmente, por un hook de dominio.

| Capa | Responsabilidad |
|------|-----------------|
| `api/` | Sabe cómo hablar con el backend (URLs, Axios) |
| `context/` | Estado global accesible desde cualquier componente |
| `hooks/` | Lógica de datos reutilizable (`data`, `loading`, `error`, operaciones) |
| `pages/` | Orquesta datos y pinta la pantalla de cada ruta |
| `components/` | Piezas visuales reutilizables |
| `router/` | Qué página se muestra según la URL |

Flujo de dependencias permitido:

```
pages ──► hooks ──► api (servicios) ──► axiosClient ──► backend
  │         └────► context (useAuth)
  └──► components (solo props y callbacks)
```

Flujo de una petición autenticada: la página usa un hook → el hook llama al servicio → el servicio usa `axiosClient` → el interceptor añade `Authorization: Bearer <token>` → el backend valida y responde → el hook actualiza `data/loading/error` → la página se vuelve a renderizar.

Si la aplicación distingue **roles** (p. ej. administrador y usuario), cada rol tiene sus rutas, su menú y su carpeta de páginas. Los roles y sus permisos se toman del contrato real del backend, no se suponen.

Un nuevo dominio añade como mínimo: un servicio en `api/` (exportado en su `index`), un hook `use<Dominio>` (exportado en su `index`), páginas en `pages/` y rutas en `AppRouter`.

## 5. Capa de acceso a datos (`src/api/`)

### 5.1 Cliente Axios único

- Una única instancia con `baseURL` (variable de entorno `VITE_*` con valor por defecto local), `timeout` y cabecera `Content-Type: application/json`.
- Interceptor de petición: añade `Authorization: Bearer <token>` si hay token. El token llega mediante una función inyectada (p. ej. `setGetAccessToken`); `api/` no importa el contexto.
- Interceptor de respuesta: ante `401` ejecuta una función inyectada (p. ej. `setOnUnauthorized` → logout) y **siempre** propaga el error con `Promise.reject`.
- Solo los servicios de dominio importan el cliente.

### 5.2 Servicios por dominio

- Un fichero por dominio funcional (`authService`, `<dominio>Service`), no por verbo HTTP.
- Funciones `async` con nombres de dominio, documentadas (JSDoc o tipos).
- Encapsulan rutas, query params (`encodeURIComponent` para texto libre) y detalles HTTP.
- Devuelven `response.data`; no exponen `AxiosResponse` a hooks, páginas o componentes.
- No capturan errores de red: los dejan propagar para que el hook los trate. Nunca convertir un fallo en una lista vacía u otro resultado que parezca correcto.
- Seguir el estilo de export de los servicios existentes (p. ej. exports nombrados + objeto por defecto).

## 6. Autenticación (`src/context/AuthContext`)

- `AuthProvider` mantiene `user`, `accessToken`, `isAuthenticated` (derivado) y `loading` (restauración de sesión inicial), y expone `login` y `logout`.
- `login` usa el servicio de autenticación. **La forma exacta de la petición y la respuesta se toma del backend real** (p. ej. `{ token, usuario }`); no se supone.
- `AuthProvider` registra en el cliente Axios el proveedor de token y el manejador de `401` (→ `logout`).
- `useAuth()` es la única forma en que páginas, componentes y hooks acceden a la sesión. Internamente es `useContext(AuthContext)` y lanza un error claro fuera de `AuthProvider`; `App` envuelve el router con `<AuthProvider>`. El contexto evita pasar `user` por props nivel a nivel (*prop drilling*).
- Flujo de login: credenciales → `login()` llama al backend → se guardan `user` y token en estado (y persistencia, si procede) → el cliente Axios ya usa el token → redirección (al home del rol, o a la ruta protegida de la que venía).
- Flujo de logout: se limpian estado y almacenamiento; sin sesión, `ProtectedRoute` redirige a `/login`. El mismo `logout` se ejecuta ante un `401`.
- Persistencia de sesión: lo más simple es `localStorage` (`accessToken`, `user`), explícito y fácil de seguir. Es accesible desde JavaScript: no ampliar su uso ni guardar nada más sensible. Justificar cualquier alternativa; con cookies `HttpOnly`, revisar `withCredentials`, CORS y CSRF.
- No inventar refresh token ni endpoint de logout si el backend no los ofrece: el logout es local.
- No registrar (`console.*`) tokens, contraseñas ni datos sensibles; no poner secretos en variables `VITE_*`; no incluir credenciales de prueba en el código.

## 7. Hooks de dominio (`src/hooks/`)

- Un hook por dominio, con nombre `use<Dominio>`.
- Responsabilidades: llamar a los servicios, gestionar `data`/`loading`/`error` y exponer operaciones de dominio (cargar, obtener, crear, actualizar, eliminar).
- Obtener el usuario con `useAuth()` y añadir identificadores de propietario cuando el API los exija (parámetro de listado o campo del body); la página no lo repite.
- Cada operación sigue el patrón: `setLoading(true)` → `setError(null)` → `try` → `catch` (guardar mensaje legible en `error`; relanzar si la página debe reaccionar) → `finally` `setLoading(false)`.
- Envolver con `useCallback` las funciones que la página usa en dependencias de `useEffect`. Motivo: una función definida en el hook se recrea en cada render; sin `useCallback`, el `useEffect` que la lista como dependencia se re-ejecuta → actualiza estado → re-render → bucle infinito. Con `[]` (o las dependencias reales, p. ej. `[user?.id]`) la referencia es estable. Es el coste de extraer la lógica a un hook reutilizable.
- La lógica de datos reutilizable vive aquí, no en las páginas. Evitar hooks genéricos o muy abstractos.

## 8. Enrutado (`src/router/`)

- Todas las rutas se declaran en `AppRouter` con React Router: públicas (`/login`), protegidas (agrupadas por rol si hay roles), anidadas bajo un layout con `<Outlet />`, y ruta comodín `*` (404 o redirección).
- Convención de CRUD: `/<recurso>` (listado), `/<recurso>/nuevo` y `/<recurso>/:id` (alta/edición con la misma página), con el prefijo de rol/área si existe.
- `ProtectedRoute` usa `useAuth()`: indicador mientras `loading`, redirige a `/login` sin sesión (guardando `from` en el `state`) y, si recibe un rol requerido, redirige al home del rol real del usuario.
- El layout principal (cabecera con usuario y «Desconectar», menú lateral y `<Outlet />`) es el elemento de las rutas padre; `Outlet` es el punto donde se pinta la página hija.
- La protección de rutas **solo mejora la navegación**; la autorización efectiva la hace siempre el backend (401/403).

## 9. Páginas y componentes

### Páginas (`src/pages/`)
- Containers asociados a rutas, nombradas `<Recurso>Page` o `<Recurso>FormPage`.
- Usan `useAuth()` y hooks de dominio, y gestionan el estado local de pantalla (filtros, selección, formulario).
- No importan Axios ni conocen rutas del backend.

### Componentes (`src/components/`)
- Solo presentación, configurables por props y callbacks; sin llamadas a datos.
- Agrupar por función (`layout/`, `ui/`, dominio).
- Crear un componente compartido solo cuando el patrón ya se repite; tolerar pequeña duplicación frente a abstracciones poco evidentes.

## 10. Formularios (manuales)

- Sin Formik, React Hook Form ni similares.
- Componentes controlados con `useState` (objeto `formData` y objeto `errors`); `useReducer` solo si se justifica.
- Un único `handleChange` basado en `name`/`value` que limpia el error del campo editado.
- Función `validar()` explícita que rellena `errors` y devuelve un booleano; se ejecuta en `handleSubmit` antes de llamar al hook.
- Las reglas de validación se toman del contrato del backend (obligatorios, formatos, rangos). Si no hay contrato, limitarse a obligatoriedad y formatos evidentes (email, números) y anotar la suposición. Son una ayuda de usabilidad; el backend sigue siendo la autoridad.
- Formulario de alta/edición compartido: `useParams()` decide el modo (`esNuevo = !id`) y carga los datos en edición.
- Cada campo: `<label htmlFor>` + control con `id`/`name`, indicación visual de error y mensaje junto al campo.

## 11. UI y accesibilidad

- Usar la librería de componentes **instalada**, en su versión instalada; no inventar props ni APIs (comprobar documentación o código existente). Preferir los componentes que el proyecto ya usa.
- Patrones habituales: tabla con paginación y mensaje de vacío, notificaciones (toast) para resultados, tarjetas en formularios, diálogo de confirmación para acciones destructivas, etiquetas para estados, clases utilitarias para la maqueta.
- Toda pantalla que consuma datos remotos contempla **carga, error, vacío y éxito**.
- Mostrar al usuario mensajes legibles; no volcar errores crudos de Axios.
- Garantizar etiquetas asociadas, foco visible, navegación por teclado y botones con texto o `aria-label`.
- Usar `useEffect` para sincronizar con sistemas externos (carga inicial), no para sustituir manejadores de eventos; limpiar efectos y usar `key` estables en listas.
- No acoplar la lógica de dominio a detalles de la librería de UI.

## 12. Calidad y verificación

- Usar los scripts reales de `package.json` (`dev`, `build`, `lint`, y `test`/`typecheck` si existen). No suponer que existen otros.
- Ejecutar lint y build tras cada cambio relevante y corregir lo que se rompa por el cambio.
- No afirmar que se han ejecutado pruebas que no existen o que algo funciona contra el backend si no se ha probado contra él.
- Si hay pruebas, no desactivarlas ni alterar snapshots para ocultar fallos. Si se añaden, probar servicios con mocks y la UI mediante comportamiento observable.

## 13. Estilo

- Componentes y páginas en `PascalCase` con el mismo nombre que el fichero; hooks `use<Dominio>`; servicios `<dominio>Service`.
- Respetar el idioma de identificadores, comentarios e interfaz que ya use el proyecto (p. ej. nombres de dominio en español coherentes con el API, y verbos de React/HTTP en inglés). Si es un proyecto nuevo, preguntar o seguir el idioma de la documentación.
- Comentar solo cuando la intención no sea obvia; preferir nombres descriptivos. Mantener el estilo de cabeceras/JSDoc de los ficheros existentes.
- Componentes pequeños y con una única responsabilidad. Evitar patrones avanzados (HOC complejos, render props, hooks genéricos).
- No añadir dependencias sin necesidad justificada.

## 14. Skills disponibles

Los skills de `skills/` detallan procedimientos concretos:

| Skill | Cuándo |
|-------|--------|
| `react-project-discovery` | Empezar en un proyecto nuevo o con poca documentación: detectar stack, convenciones y contrato del API. |
| `react-frontend-architecture` | Proponer rutas, páginas, componentes y estado; decidir en qué capa va un cambio. |
| `react-crud-feature` | Implementar un dominio o pantalla completa de punta a punta. |
| `react-api-integration` | Añadir o revisar servicios Axios, cliente HTTP y manejo de errores. |
| `react-domain-hooks` | Crear o modificar hooks de dominio. |
| `react-auth-session` | Tocar login, sesión JWT, `AuthContext` o `ProtectedRoute`. |
| `react-manual-forms` | Crear o revisar formularios y validaciones. |
| `primereact-ui` | Usar la librería de componentes (PrimeReact como referencia), tablas, toasts y accesibilidad. |

## 15. Comportamiento esperado del asistente

- Respetar la estructura por capas y las restricciones anteriores.
- Proponer soluciones claras y didácticas; indicar siempre **capa y fichero** de cada cambio.
- Mantener el acoplamiento con el backend limitado a la capa de servicios.
- Hacer cambios precisos; no refactorizar código no relacionado.
- Registrar dudas y supuestos en lugar de resolverlos inventando.
- Revisar el diff y verificar con los scripts reales antes de dar una tarea por terminada.
