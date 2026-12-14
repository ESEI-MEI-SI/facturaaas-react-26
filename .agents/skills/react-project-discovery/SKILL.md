---
name: react-project-discovery
description: Inspecciona un proyecto React + API REST para descubrir stack, convenciones, contrato del API y requisitos cuando no hay documentación completa (sin historias de usuario ni especificación del API). Úsala al empezar en un proyecto o antes de implementar si faltan fuentes de verdad.
---

# React project discovery

Objetivo: obtener, con evidencia, lo necesario para trabajar sin inventar. Es solo lectura; no modifica nada.

## 1. Stack y scripts
- `package.json`: React, router, Axios, librería de UI y versiones; scripts reales (`dev`, `build`, `lint`, `test`, `typecheck`).
- Lenguaje: ¿`.jsx`/`.js` o `.tsx`/`.ts`? (`tsconfig.json`). Respétalo.
- `vite.config.*`, `.env*`, `import.meta.env.VITE_*` para la URL del backend.
- Linter (`eslint.config.*`) y reglas relevantes (hooks, unused-vars).

## 2. Estructura y convenciones
- Árbol de `src/`: ¿`api/` o `services/`? ¿`hooks/`, `context/`, `router/`, `pages/` por rol?
- Elige un dominio ya completo como **modelo de referencia** (servicio + hook + listado + formulario) y anota sus convenciones: nombres, idioma, JSDoc/tipos, exports, manejo de errores, toasts.
- Idioma de identificadores, textos de interfaz y comentarios.

## 3. Contrato del API (por orden de fiabilidad)
1. Documento de API / OpenAPI / Swagger / `.http` / colección Postman, si existen.
2. Código del backend, si está accesible (controladores, DTO, seguridad, CORS).
3. Servicios existentes en `src/api/`: rutas, métodos y parámetros ya usados.
4. Peticiones reales (`curl`) contra un backend en marcha, solo si el usuario lo permite y sin exponer credenciales.

Anota por operación: método, path, parámetros, body, respuesta, errores, rol requerido.

## 4. Autenticación y roles
- Servicio de login: petición y respuesta (¿`token`? ¿`usuario`? ¿`rol`?), cabecera usada (Bearer), expiración.
- Roles existentes y rutas/menús por rol (`AppRouter`, `ProtectedRoute`, layout).
- Dónde se persiste la sesión y cómo se gestiona el 401.

## 5. Requisitos
Busca historias, criterios de aceptación, README, issues o especificaciones. Si no hay nada, deduce el comportamiento del código existente y **confírmalo con el usuario** antes de cambios grandes.

## 6. Salida esperada
Resumen breve con:
- **Hechos confirmados** (con fichero o fuente de evidencia).
- **Hipótesis** (qué se asume y por qué).
- **Preguntas pendientes**.
- Convenciones a seguir y dominio modelo.
- Comandos de verificación disponibles.

No inventes lo que no encuentres: regístralo como pregunta.
