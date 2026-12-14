# Quickstart: validación de la administración

**Feature**: `003-administracion-catalogos` | **Fase**: 1

Guía para comprobar de punta a punta las tres áreas de administración (H3–H8). No contiene código
de implementación; el contrato está en `contracts/admin-api.md` y el modelo en `data-model.md`.

---

## 1. Requisitos previos

| Elemento | Estado |
| --- | --- |
| Backend | Spring Boot en `http://localhost:8080`, perfil de desarrollo |
| CORS | Debe permitir `http://localhost:5173` |
| Sesión | `admin`/`admin123` (las tres áreas son solo de `ADMINISTRADOR`) |
| Dependencias | `npm install --legacy-peer-deps` |

Opcional, para tener datos:

```bash
TOKEN_ADMIN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' -d '{"login":"admin","password":"admin123"}' \
  | jq -er .token)
curl -s -X POST http://localhost:8080/api/usuarios \
  -H "Authorization: Bearer $TOKEN_ADMIN" -H 'Content-Type: application/json' \
  -d '{"login":"prueba","password":"prueba123","nombre":"Usuario Prueba","email":"prueba@example.com"}'
```

---

## 2. Arranque y comprobaciones

```bash
npm install --legacy-peer-deps
npm run dev      # http://localhost:5173
npm run lint
npm run build
npm test
```

Estado verificado el 2026-12-14: `lint`, `build` y **127 pruebas** en 27 ficheros pasan. Los
escenarios manuales de la sección 3 están pendientes de ejecución con el backend en marcha.

---

## 3. Escenarios manuales

### Usuarios

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 1 | Entrar como `admin` y abrir Usuarios | Lista con login, nombre, email, rol, estado y fechas, ordenada por login | FR-007, FR-027 |
| 2 | Crear un usuario con login, contraseña, nombre y email | Se crea activo, con rol `USUARIO`, y aparece en la lista | FR-008, FR-009 |
| 3 | Intentar crear con un login existente | No se crea; aviso de que el login ya existe | FR-012 |
| 4 | Intentar crear con contraseña de 5 caracteres | Mensaje del mínimo y no se crea | FR-008 |
| 5 | Editar un usuario | Login, nombre y email se ven deshabilitados; solo se cambian rol y estado | FR-010 |
| 6 | Cambiar el rol de un usuario y guardar | La lista refleja el nuevo rol | FR-003 |
| 7 | Pulsar Borrar sobre un usuario y confirmar | Pasa a inactivo, sigue en la lista y no puede acceder | FR-011, SC-003 |
| 8 | Con un usuario inactivo, editarlo y activarlo | Vuelve a poder acceder | FR-011 |
| 9 | En la fila del propio `admin`, intentar Borrar | La acción está deshabilitada y se explica | FR-026 |
| 10 | Abrir la lista con sesión de `user` | No existe el menú de administración; forzar la URL devuelve al home | FR-001, SC-006 |

### Tipos de IVA

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 11 | Abrir Tipos de IVA | Lista con descripción, porcentaje y estado, ordenada por porcentaje | FR-014, FR-027 |
| 12 | Crear un tipo con descripción y 15 % | Se crea activo y aparece en la lista | FR-015, FR-016 |
| 13 | Intentar guardar sin descripción o con 150 % | Mensajes por campo y no se guarda | FR-015, SC-002 |
| 14 | Crear un tipo con una descripción ya existente | Se acepta: no hay unicidad | FR-018, SC-007 |
| 15 | Editar un tipo y desactivarlo | Pasa a inactivo y sigue en la lista completa | FR-017 |
| 16 | Consultar `/api/tipos-iva/activos` como `user` | El tipo desactivado no aparece | FR-017, SC-004 |

### Formas de pago

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 17 | Abrir Formas de Pago | Selector de usuario; al elegir `user`, aparecen sus formas de pago | FR-020, FR-025 |
| 18 | Recargar la página con un usuario elegido | La selección se conserva en la URL | FR-025 |
| 19 | Crear una forma para el usuario elegido: «Quincenal», 2 pagos, 15 días | Se crea activa y pertenece a ese usuario | FR-021, FR-022 |
| 20 | Intentar crear con 0 pagos o periodicidad negativa | Mensajes por campo y no se guarda | FR-021 |
| 21 | Editar una forma | El propietario se ve como dato fijo; cambian descripción, pagos, periodicidad y estado | FR-025 |
| 22 | Desactivar una forma | Pasa a inactiva y sigue en la lista | FR-023 |
| 23 | Crear dos formas con la misma descripción | Se acepta | FR-024, SC-007 |

### Transversal

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 24 | Recorrer las tres áreas con teclado | Formularios, tablas y diálogo operables; foco visible y etiquetas asociadas | FR-004, SC-008 |
| 25 | Desactivar cualquier registro | Se pide confirmación mostrando el nombre antes de ejecutar | FR-005 |
| 26 | Provocar un error de red (backend detenido) y reintentar | Aviso legible y reintento sin recargar | FR-002 |

---

## 4. Comprobaciones automatizadas

| Fichero | Qué demuestra |
| --- | --- |
| `src/api/usuarioService.test.ts` | Listar, crear, actualizar con DTO completo y desactivar |
| `src/api/tipoIVAService.test.ts` | Listar, crear, actualizar y desactivar |
| `src/api/formaPagoService.test.ts` | Listar por usuario, crear con propietario y actualizar sin él |
| `src/hooks/useUsuarios.test.tsx` | Carga, orden por login y desactivar |
| `src/hooks/useUsuario.test.tsx` | Alta, edición con campos de solo lectura y errores |
| `src/hooks/useTiposIVA.test.tsx` | Carga, orden por porcentaje y desactivar |
| `src/hooks/useTipoIVA.test.tsx` | Alta, edición y errores por campo |
| `src/hooks/useFormasPago.test.tsx` | Carga por usuario, orden y desactivar |
| `src/hooks/useFormaPago.test.tsx` | Alta con propietario y edición sin él |
| `src/pages/admin/UsuariosPage.test.tsx` | Estados, columnas, confirmación y autodesactivación bloqueada |
| `src/pages/admin/UsuarioFormPage.test.tsx` | Validaciones, edición y guardado |
| `src/pages/admin/TiposIVAPage.test.tsx` | Estados, columnas y confirmación |
| `src/pages/admin/TipoIVAFormPage.test.tsx` | Rango de porcentaje, estado y guardado |
| `src/pages/admin/FormasPagoPage.test.tsx` | Selector, listado, estados y confirmación |
| `src/pages/admin/FormaPagoFormPage.test.tsx` | Propietario en alta, rangos y guardado |

---

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `400` al guardar un usuario editado | No se enviaron `login`, `nombre` o `email` | El formulario debe enviarlos sin cambios (R5) |
| `400` al crear una forma de pago | Falta `usuarioId` | Crear desde el selector o con `?usuarioId=` |
| El estado sigue activo tras crearlo desactivado | El alta fuerza el estado activo | Cambiarlo editando |
| Dos descripciones iguales se aceptan | No hay unicidad | Es el comportamiento del contrato |
| Un `403` expulsa al usuario | Sesión no válida o ruta inexistente | Revisar la sesión; los permisos llegan como `403` con cuerpo |

---

## 6. Trazabilidad

| Escenarios | Requisitos | Historias |
| --- | --- | --- |
| 1–10 | FR-007 a FR-013, FR-026 | H3, H4 |
| 11–16 | FR-014 a FR-019 | H5, H6 |
| 17–23 | FR-020 a FR-025 | H7, H8 |
| 24–26 | FR-002 a FR-005, FR-027 | H3–H8 |
