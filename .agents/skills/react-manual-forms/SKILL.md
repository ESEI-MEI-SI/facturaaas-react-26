---
name: react-manual-forms
description: Crea y revisa formularios controlados sin librerías en React (useState, validar(), handleChange, alta/edición compartida, errores del backend). Úsala al añadir pantallas de alta/edición o validaciones.
---

# React manual forms

## Principios
- Sin Formik, React Hook Form ni similares; sin `useReducer` salvo justificación (p. ej. líneas dinámicas complejas).
- Flujo de datos evidente para un principiante: `formData` + `errors` + `handleChange` + `validar` + `handleSubmit`.
- Validación en cliente = ayuda de usabilidad; el backend sigue siendo la autoridad.

## Estructura de una página de formulario (`<Recurso>FormPage`)
1. `const { id } = useParams(); const esNuevo = !id;` — la misma página sirve para alta y edición (`/nuevo` y `/:id`).
2. Hook de dominio para obtener, crear, actualizar y `loading`.
3. `useState` de `formData` con **todos** los campos inicializados (`''`, `false`, `0`, `[]` según tipo) para mantener los controles controlados.
4. `useState` de `errors` (`{}`).
5. `useEffect` que, si hay `id`, carga el recurso y rellena `formData` (`valor || ''`); en fallo avisa al usuario y vuelve al listado.
6. `handleChange` único:
```js
const handleChange = (e) => {
  const { name, value } = e.target;
  setFormData(prev => ({ ...prev, [name]: value }));
  if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
};
```
7. `validar()` explícito: construye `nuevosErrores`, hace `setErrors` y devuelve `Object.keys(nuevosErrores).length === 0`.
8. `handleSubmit`: `e.preventDefault()` → `if (!validar())` aviso y `return` → `try` crear/actualizar → aviso de éxito y navegación al listado → `catch` con el mensaje del backend o texto de respaldo.
9. JSX: `<form onSubmit>`; cada campo con `<label htmlFor>`, control con `id`/`name`/`value`/`onChange`, `disabled={loading}`, estado visual de error y mensaje junto al campo; botones Guardar (`type="submit"`) y Cancelar (`type="button"`, navega atrás).

(Con PrimeReact: clase `p-invalid` en el control y `<small className="p-error">` para el mensaje.)

## Reglas de validación
Tómalas del contrato del backend (obligatorios, formatos, rangos, enumeraciones). Reglas habituales: texto obligatorio no vacío tras `trim()`, email con formato válido, números dentro de rango, fechas en el formato esperado, al menos un elemento en listas obligatorias.

- Si no hay contrato, limita la validación a obligatoriedad y formatos evidentes, y anota la suposición.
- No añadas reglas que el contrato no recoja; si dudas, déjalas como pregunta.

## Datos y envío
- No pidas al usuario datos que el sistema ya conoce (p. ej. el identificador del propietario); los añade el hook.
- Convierte tipos antes de enviar (números, fechas) según el DTO.
- Campos de solo respuesta (identificadores, valores calculados) no se editan ni se recalculan en cliente (no dupliques reglas de negocio).
- Evita doble envío: deshabilita el botón mientras `loading`.
- Errores 400 del backend: muestra su mensaje; no inventes qué campo es el culpable.

## Accesibilidad
Label asociada a cada control, indicación de obligatorio (`*`), mensajes de error junto al campo, orden de foco lógico, envío con Enter.

## Evitar
Abstracciones tipo `useForm` propio, validadores genéricos con esquemas, o formularios que mezclen llamadas Axios.

## Verificación
Lint, build y prueba manual: envío vacío, datos inválidos, alta válida, edición, error del backend.
