---
name: react-crud-feature
description: Flujo de punta a punta para añadir o modificar una funcionalidad CRUD en una SPA React con API REST (servicio → hook → páginas de listado y formulario → rutas y menú → verificación). Úsala al implementar un dominio o pantalla completa.
---

# React CRUD feature

Orquesta las demás skills en el orden correcto. Haz cambios precisos y no toques código no relacionado.

## 0. Entender
1. Identifica qué se pide: historia/requisito si existe; si no, descríbelo en una frase y confírmalo con el usuario.
2. Confirma endpoints, DTO, rol y códigos en el contrato del API (documento, OpenAPI, backend o servicios existentes). Si falta información, usa `react-project-discovery`. Lo que no esté confirmado → registrar como duda, no inventar.
3. Busca el dominio existente más parecido y copia su patrón (nombres, idioma, estructura).

## 1. Capa de datos — `api/` (skill `react-api-integration`)
- Servicio del dominio con `get…`, `get…ById`, `create…`, `update…`, `delete…` **solo** si el API los ofrece.
- Export en el `index` de la capa.

## 2. Hook — `hooks/` (skill `react-domain-hooks`)
- `use<Dominio>` con `data/loading/error` y operaciones de dominio; añade el identificador de propietario si el API lo exige.
- Export en el `index` de hooks.

## 3. Páginas — `pages/` (por rol si procede)
- **Listado** `<Recurso>Page`: `useEffect` de carga inicial, tabla, selección, botones Nuevo/Editar (y Eliminar con confirmación si el API lo permite), buscador si se necesita, aviso de error (skill `primereact-ui`).
- **Formulario** `<Recurso>FormPage`: alta y edición compartidas con `useParams` (skill `react-manual-forms`).

## 4. Rutas y menú
- Router: `…/<recurso>`, `…/<recurso>/nuevo`, `…/<recurso>/:id` bajo la ruta protegida (y rol) correcta.
- Entrada en el menú correspondiente.
- Cambios de sesión o protección → skill `react-auth-session`.

## 5. Verificación
- Lint y build (scripts reales del proyecto) sin errores nuevos.
- Prueba manual con el backend si está disponible: listar, vacío, crear, editar, validación en cliente, error del backend, 401 (vuelve a login), 403 (mensaje de permisos).
- Comprueba cada criterio de aceptación o comportamiento acordado.
- No declares probado lo que no se ha ejecutado.

## 6. Cierre
- Actualiza la documentación del proyecto que describa lo cambiado.
- Resumen final: requisito → ficheros por capa → verificaciones realizadas → dudas/supuestos.

## Lista de comprobación de capas
- [ ] Ninguna página/componente importa Axios ni contiene URLs.
- [ ] Servicios devuelven `response.data`; los errores se propagan.
- [ ] El hook gestiona `loading/error`; la página muestra carga, error, vacío y éxito.
- [ ] Formularios controlados, con `validar()` y mensajes junto al campo.
- [ ] Sin dependencias nuevas.
- [ ] Nombres coherentes con las convenciones del proyecto.
