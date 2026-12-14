---
name: primereact-ui
description: Guía de uso de PrimeReact (con PrimeFlex y PrimeIcons) en una SPA React: listados DataTable, Toast, Card, formularios, confirmaciones, estados de carga/error/vacío y accesibilidad. Úsala al construir o revisar interfaz; si el proyecto usa otra librería de UI, aplica los mismos principios con ella.
---

# PrimeReact UI

## Contexto
Comprueba en `package.json` la versión instalada de PrimeReact y cíñete a ella (si es 10.x, no uses APIs de la 11). Revisa en `main`/`index` qué tema y hojas de estilo se cargan (tema, `primereact.min.css`, `primeicons`, `primeflex`). Importa cada componente por ruta (`import { Button } from 'primereact/button'`). Si dudas de una prop, mira un uso existente en el proyecto o la documentación de esa versión; no inventes APIs.

## Patrones habituales
- **Listados**: `DataTable` con `value`, `loading`, `dataKey`, `paginator` + `rows`, `emptyMessage`, `selectionMode="single"` y cabecera (`header`) con título, buscador y botones Nuevo/Editar. Columnas con `field`/`header`/`sortable`; `body` para celdas compuestas.
- **Resultados de operaciones**: `Toast` con `useRef`; `toast.current?.show({ severity, summary, detail, life })` (`success`, `info`, `warn`, `error`).
- **Formularios**: `Card` + `form` + rejilla PrimeFlex (`grid`, `col-12 md:col-4`); controles `InputText`, `InputTextarea`, `InputNumber`, `Password`, `Dropdown`, `Calendar`, `Checkbox`; ver skill `react-manual-forms`.
- **Confirmaciones de acciones** (borrar, acciones irreversibles): `ConfirmDialog` en el JSX + `confirmDialog({ message, header, icon, accept })` desde el manejador. No usar `window.confirm`.
- **Estados de entidades**: `Tag` con `severity` según el estado.
- **Mensajes en línea**: `Message`.
- **Layout**: cabecera, menú lateral y `Outlet`; clases PrimeFlex para la maqueta.

Prefiere los componentes que el proyecto ya usa antes de incorporar otros.

## Estados obligatorios de cada pantalla con datos
| Estado | Cómo |
|--------|------|
| Carga | `loading` en `DataTable`/botones o `ProgressSpinner` |
| Error | `Toast` o `Message` con el texto de `error` del hook |
| Vacío | `emptyMessage` descriptivo |
| Éxito | `Toast` de confirmación |

## Accesibilidad
- `label htmlFor` ↔ `id` del control; botones solo-icono con `aria-label` (o `tooltip` + `aria-label`).
- Estado de error visible por texto, no solo por color.
- Navegación por teclado: Enter para enviar/buscar, foco visible, orden lógico.
- Evita `onClick` en elementos no interactivos.

## Reglas
- Los componentes de `components/` reciben props/callbacks; no llaman a servicios.
- No acoples la lógica de dominio a PrimeReact: reglas y transformaciones viven en hooks/servicios o funciones puras.
- Estandariza en un componente propio solo patrones que ya se repiten (p. ej. cabecera de listado).
- Estilos con PrimeFlex/clases del tema; evita CSS a medida salvo necesidad.
- No añadas otra librería de UI.

## Si el proyecto usa otra librería de UI
Mantén los mismos principios (estados carga/error/vacío/éxito, confirmaciones, accesibilidad, presentación sin lógica de datos) con los componentes equivalentes de esa librería.

## Verificación
Lint, build y revisión visual con el servidor de desarrollo, en escritorio y ancho reducido.
