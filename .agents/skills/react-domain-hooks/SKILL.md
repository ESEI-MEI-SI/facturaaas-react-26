---
name: react-domain-hooks
description: Crea y revisa hooks de dominio (useXxx) que envuelven los servicios de la capa de datos con estado data/loading/error. Úsala al añadir o modificar lógica de datos reutilizable consumida por páginas.
---

# React domain hooks

## Objetivo
Que las páginas no conozcan servicios ni Axios y que la lógica de datos esté en un solo sitio, con un patrón repetible y legible para principiantes.

## Reglas
- Ficheros `use<Dominio>` en `src/hooks/`, exportados también desde su `index` si existe.
- Importan servicios de la capa de datos y la sesión desde `useAuth`. Nunca Axios.
- Un hook por dominio; nada de hooks genéricos tipo `useFetch` o `useCrud`.
- Estado mínimo: datos del dominio, `loading`, `error`.
- Añaden el identificador de propietario (p. ej. `useAuth().user.id`) cuando el API lo exige; si no hay usuario, no llaman al backend.
- Nombres de operaciones coherentes con el idioma del proyecto (p. ej. `cargarX`/`obtenerX`/`crearX`/`actualizarX`/`eliminarX`, o `fetchX`/`createX`...). Mira un hook existente.
- `useCallback` en las funciones que las páginas ponen en dependencias de `useEffect`, con dependencias correctas (`[]` o `[user?.id]`).

## Patrón de operación
```js
const crearItem = useCallback(async (item) => {
  if (!user?.id) throw new Error('Usuario no autenticado');
  setLoading(true);
  setError(null);
  try {
    const data = await itemsService.createItem({ ...item, usuarioId: user.id });
    setItems(prev => [...prev, data]);
    return data;
  } catch (err) {
    setError(err.response?.data?.message || 'Error al crear el elemento');
    throw err; // la página decide: toast, navegar, etc.
  } finally {
    setLoading(false);
  }
}, [user?.id]);
```
(El campo de propietario y el formato del mensaje de error dependen del backend real.)

- Operaciones de lectura que alimentan una lista: guardan el error y no relanzan (la página lo muestra desde `error`).
- Operaciones de escritura u obtención puntual: relanzan para que la página reaccione.
- Actualiza la lista local de forma inmutable (`map`, `filter`, spread).
- Si hay peticiones que pueden quedar obsoletas (búsqueda al teclear), ignora la respuesta antigua o cancela con `AbortController`; solo si el caso lo requiere.

## Por qué `useCallback`
Una función definida dentro del hook se recrea en cada render. Si la página hace `useEffect(() => { cargar() }, [cargar])` sin memorizarla: la función «cambia» → el efecto se ejecuta → actualiza estado → re-render → la función vuelve a cambiar → **bucle infinito**. Con `useCallback` la referencia solo cambia si cambian sus dependencias (`[]` = nunca). Si la lógica estuviera dentro del propio `useEffect` de la página no haría falta; es el coste de extraerla a un hook reutilizable. No omitas dependencias para silenciar el linter.

## Retorno
Objeto plano con datos, `loading`, `error` y funciones. Sin lógica de presentación (nada de JSX, toasts o navegación).

## Evitar
- Mezclar varios dominios en un hook (si una pantalla necesita dos, usa dos hooks).
- Silenciar errores devolviendo `[]`.
- Mensajes de error técnicos; usa el mensaje del backend o un texto de respaldo legible.
- `console.log` de datos de sesión; `console.error` solo con el error, nunca con token o contraseña.

## Verificación
Linter (reglas de hooks activas) y build. Una página que usa el hook debe cubrir carga, error, vacío y éxito.
