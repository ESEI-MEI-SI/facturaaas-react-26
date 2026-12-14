---
name: react-frontend-architecture
description: Diseña y revisa la arquitectura por capas de una SPA React con API REST (React Router, Context, hooks de dominio, librería de UI). Úsala al proponer rutas, páginas, componentes y estado, o al decidir en qué capa/fichero va un cambio.
---

# React frontend architecture

## Consultar primero
`AGENTS.md` y las fuentes de verdad disponibles: requisitos/historias y contrato del API **si existen**. Si faltan, usa el skill `react-project-discovery`. Revisa siempre el router, el layout principal y el dominio existente más parecido antes de proponer nada nuevo.

## Capas y dependencias permitidas
```
pages ──► hooks ──► api (servicios) ──► axiosClient ──► backend
  │         └────► context (useAuth)
  └──► components (solo props y callbacks)
```
- `api/`: Axios y rutas del backend (único lugar).
- `hooks/`: estado de datos (`data/loading/error`) y operaciones de dominio.
- `pages/`: containers de ruta; estado de pantalla (filtros, selección, formulario).
- `components/`: presentación pura.
- `context/`: solo estado transversal (sesión).
- `router/`: rutas y protección.

Si el proyecto ya usa otra estructura equivalente, respétala.

## Roles (si la aplicación los tiene)
Cada rol tiene su prefijo de ruta, su menú y su carpeta de páginas; comparten un layout principal (cabecera con usuario y «Desconectar», menú según rol y `<Outlet />`). Una funcionalidad nueva se asigna a un rol y se ubica en su carpeta, ruta y menú. Los roles se toman del contrato real, no se suponen.

## Flujo de datos de una pantalla
Página → hook → servicio → cliente Axios (el interceptor añade el JWT) → backend; la respuesta vuelve por el mismo camino y el hook actualiza `data/loading/error`, lo que re-renderiza la página.

## Procedimiento
1. Identifica actores/roles y flujos de usuario (de requisitos si existen; si no, del código y del usuario).
2. Mapea cada funcionalidad a: ruta → página → hook → servicio → endpoint (confirmado en alguna fuente).
3. Reutiliza el patrón de los dominios existentes; no introduzcas estructuras nuevas sin motivo.
4. Define rutas en el router: públicas, protegidas (por rol si procede) bajo layout con `Outlet`; CRUD con `/<recurso>`, `/<recurso>/nuevo`, `/<recurso>/:id`; ruta `*`.
5. Mantén estado local por defecto; Context solo para sesión. No añadas librerías de estado.
6. Elige componentes de la librería de UI instalada (skill `primereact-ui`); no inventes props.
7. Diseña estados de carga, error, vacío, éxito y operación en curso.
8. Añade la entrada de menú correspondiente.
9. Registra decisiones, supuestos y dudas abiertas; no las resuelvas inventando.
10. Mantén la correspondencia requisito/funcionalidad → ruta/página → hook → servicio → verificación.

## Restricciones
- Páginas y componentes no importan Axios ni contienen URLs.
- Los componentes presentacionales reciben datos y callbacks.
- Las rutas protegidas no sustituyen la autorización del backend.
- Claridad antes que abstracción: tolera pequeña duplicación; no crees componentes genéricos sin necesidad demostrada.
- No añadas dependencias sin justificación y aprobación.

## Salida esperada
Mapa de rutas; árbol de páginas/componentes; ficheros a crear/modificar **con su capa**; estrategia de estado; patrones de UI; accesibilidad; decisiones y dudas; trazabilidad hasta la verificación.
