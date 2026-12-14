---
name: react-api-integration
description: Crea y revisa la capa de acceso a datos de una SPA React (cliente Axios único con interceptores JWT y servicios por dominio), alineada con el contrato real del API, errores HTTP y seguridad.
---

# React API integration

## Fuentes de verdad
Contrato del API si existe (documento, OpenAPI, `.http`, código del backend), servicios ya presentes en la capa de datos y requisitos. Si no hay contrato, usa `react-project-discovery`. Si una operación no está confirmada, **no la inventes**: anótala como duda.

## Cliente Axios único
Una sola instancia con `baseURL` (`import.meta.env.VITE_*` + valor por defecto local), `timeout` y `Content-Type: application/json`.
- Petición: `Authorization: Bearer <token>` desde una función inyectada (p. ej. `setGetAccessToken`).
- Respuesta: ante `401` llama a una función inyectada (p. ej. `setOnUnauthorized`) y **siempre** `Promise.reject(error)`.
- La capa de datos nunca importa el contexto: recibe dependencias por inyección (las registra `AuthProvider`).

## Procedimiento para añadir una operación
1. Confirma: método, path, query params, DTO de entrada/salida, rol requerido y códigos de respuesta.
2. Añade la función al servicio del dominio (crea el fichero si el dominio es nuevo).
3. Documéntala (JSDoc o tipos TS con DTO explícitos, sin `any`).
4. Devuelve `response.data`. No expongas `AxiosResponse`.
5. Texto libre en query → `encodeURIComponent`. Omite parámetros opcionales no informados.
6. Sigue el estilo de export de los servicios existentes y regístralo en el `index` si es nuevo.
7. Consúmela desde un hook de dominio (skill `react-domain-hooks`), no desde páginas.

Plantilla (JS):
```js
import axiosClient from './axiosClient';

/**
 * Obtiene un recurso por su ID
 * @param {number} id
 * @returns {Promise<object>}
 */
export const getRecursoById = async (id) => {
  const response = await axiosClient.get(`/api/recursos/${id}`);
  return response.data;
};
```

## Errores
Los servicios no capturan errores; el hook los traduce a mensajes. Distingue según lo que el API realmente devuelva (si no está documentado, comprueba con el código o con peticiones reales):

| Situación | Tratamiento en UI |
|-----------|-------------------|
| 400 (validación) | Mostrar el mensaje del backend y/o marcar campos |
| 401 | Lo gestiona el interceptor (logout → login); no duplicar |
| 403 | Sin permisos o no propietario del recurso; no es logout |
| 404 | Recurso inexistente |
| 409 (conflicto), si existe | Mostrar el mensaje del backend |
| 5xx / sin `err.response` | Error de servidor o de red; mensaje genérico y opción de reintentar |

Nunca conviertas un fallo en una lista vacía ni en un éxito aparente. El formato del mensaje de error (`message`, `mensaje`, `errors`...) se confirma en el backend; no lo supongas. Usa textos de respaldo legibles.

## Reglas
- Si el API exige identificador de propietario en listados o bodies, lo aporta el hook (desde `useAuth`), no la página.
- Los parámetros que el contrato defina como query (p. ej. cambios de estado) se envían como query; no los muevas al body.
- No dupliques reglas de negocio del backend (cálculos, numeraciones, estados derivados).
- Respeta las diferencias de operaciones por rol.

## Seguridad
- No inventes refresh token ni endpoint de logout.
- No registres tokens, contraseñas ni cabeceras `Authorization`.
- No pongas secretos en variables `VITE_*`.
- Justifica el almacenamiento del JWT; `localStorage` es accesible desde JavaScript.
- Con cookies `HttpOnly`, revisa `withCredentials`, CORS y CSRF.
- La autorización efectiva es del backend.

## Verificación
Scripts reales del proyecto (`lint`, `build`, `test` si existen). Comprueba el flujo principal contra el backend si está disponible; no afirmes haberlo hecho si no es así.

## Salida esperada
Por operación: requisito (si existe); endpoint y evidencia; función de servicio; uso en hook; errores tratados; dudas y supuestos.
