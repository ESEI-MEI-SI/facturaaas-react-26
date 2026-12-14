# Quickstart: validación del perfil y los datos de facturación

**Feature**: `004-perfil-datos-fiscales` | **Fase**: 1

Guía para comprobar de punta a punta H10 y H11. No contiene código de implementación; el contrato
está en `contracts/perfil-datos-api.md` y el modelo en `data-model.md`.

---

## 1. Requisitos previos

| Elemento | Estado |
| --- | --- |
| Backend | Spring Boot en `http://localhost:8080`, perfil de desarrollo |
| CORS | Debe permitir `http://localhost:5173` |
| Sesión de usuario | `user` / `user123` (ambas pantallas son solo de `USUARIO`) |
| Sesión de administración | `admin` / `admin123`, para comprobar el `403` y desactivar catálogos |
| Datos de demostración | Tipos de IVA 1..4 y formas de pago 1..3 de `user` (§7.7 del contrato) |
| Dependencias | `npm install --legacy-peer-deps` |

Para partir de cero, si `user` ya tiene datos de facturación de una prueba anterior, se pueden
sobrescribir con un `PUT` completo desde la propia pantalla; no existe borrado.

---

## 2. Arranque y comprobaciones

```bash
npm install --legacy-peer-deps
npm run dev      # http://localhost:5173
npm run lint
npm run build
npm test
```

Estado tras la implementación (2026-12-14): `lint`, `build` y **170 pruebas** en 34 ficheros pasan.
Los escenarios manuales de la sección 3 siguen pendientes de ejecución con el backend en marcha.

---

## 3. Escenarios manuales

### Perfil (H10)

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 1 | Entrar como `user` y abrir Perfil | Login, rol, estado y fechas en solo lectura; nombre y email actuales | FR-007, SC-007 |
| 2 | Cambiar nombre y email y guardar | Aviso de confirmación, se permanece y los datos son los del servidor; al recargar se mantienen | FR-004, SC-001 |
| 3 | Vaciar el nombre o el email, o escribir un email mal formado | Mensajes por campo, foco en el primero y no se guarda | FR-003, FR-008 |
| 4 | Guardar con el email de `admin` | Aviso general «El email ya existe»; no se guarda | FR-008, SC-003 |
| 5 | Escribir una contraseña nueva, repetirla y guardar; cerrar sesión y entrar con la nueva | La nueva funciona, la anterior falla y los campos de contraseña quedan vacíos | FR-009, FR-011, SC-002 |
| 6 | Escribir 5 caracteres, o una repetición distinta | Mensajes por campo y no se guarda | FR-009, FR-012 |
| 7 | Dejar las dos contraseñas vacías y cambiar el nombre | La contraseña actual se conserva; se puede seguir entrando con ella | FR-010 |
| 8 | Editar y pulsar Cancelar | Vuelve al home sin cambios | FR-005, SC-006 |
| 9 | Abrir `/usuario/perfil` con `admin` | Sin acceso: el menú de usuario no existe y la URL forzada devuelve al home | FR-001 |
| 10 | Cambiar el nombre y mirar la cabecera | Sigue mostrando el nombre anterior hasta volver a entrar (decisión de la aclaración) | FR-004 (supuesto) |

### Datos de facturación (H11)

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 11 | Con `user` sin datos, abrir Datos de Facturación | Formulario vacío y aviso informativo, no un error | FR-002, FR-017, SC-004 |
| 12 | Rellenar nombre comercial, NIF, domicilio, localidad, código postal, provincia, teléfono y cuenta y guardar | Aviso, se permanece y al recargar se conserva todo | FR-014, FR-018, SC-004 |
| 13 | Elegir tipo de entidad, un IVA activo y una forma propia activa y guardar | Se guardan como valores por defecto y vuelven a aparecer al recargar | FR-015, FR-016 |
| 14 | Escribir un email de contacto mal formado | Mensaje junto al campo y no se guarda | FR-019, SC-003 |
| 15 | Pegar 201 caracteres en el nombre comercial | Mensaje de longitud, no se guarda y no se trunca | FR-019, SC-003 |
| 16 | Vaciar un campo opcional con dato y guardar | Queda vacío en el servidor; al recargar sigue vacío | FR-018, SC-005 |
| 17 | Limpiar con la «x» el IVA o la forma de pago y guardar | El valor por defecto queda sin asignar | FR-016 |
| 18 | Con `admin`, desactivar el IVA o la forma usados como predeterminados; volver como `user` | El desplegable aparece vacío; el siguiente guardado deja el predeterminado sin valor | FR-016 |
| 19 | Editar y pulsar Cancelar | Vuelve al home sin cambios | FR-005, SC-006 |
| 20 | Abrir `/usuario/datos-facturacion` con `admin` | Sin acceso | FR-001 |

### Transversal

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 21 | Recorrer las dos pantallas solo con teclado | Etiquetas asociadas, foco visible y controles operables | SC-007 |
| 22 | Detener el backend y abrir o guardar | Aviso legible; «Reintentar» funciona al volver a arrancarlo | FR-002 |
| 23 | Guardar con un solo campo de contraseña relleno | Mensaje local de repetición; no se envía la petición | FR-009 |

---

## 4. Comprobaciones automatizadas

| Fichero | Qué demuestra |
| --- | --- |
| `src/api/perfilService.test.ts` | `GET`, `PUT` con y sin contraseña y propagación de errores |
| `src/api/datosFacturacionService.test.ts` | `GET` con datos y `404` vacío; `PUT` completo; errores |
| `src/api/tipoIVAService.test.ts` | `GET /api/tipos-iva/activos` |
| `src/hooks/usePerfil.test.tsx` | Carga, error, guardado y errores por campo |
| `src/hooks/useDatosFacturacion.test.tsx` | Sin datos, carga y guardado |
| `src/hooks/useCatalogosFacturacion.test.tsx` | Catálogos activos, error y reintento |
| `src/pages/usuario/PerfilPage.test.tsx` | Solo lectura, validaciones, contraseña, éxito y aviso |
| `src/pages/usuario/DatosFacturacionPage.test.tsx` | Vacío, longitudes, email, guardado completo y catálogos |

---

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `400` «Las contraseñas no coinciden» | Se envió solo uno de los dos campos | Omitir ambos o enviar los dos (R5) |
| `400` «Los datos de facturación no pertenecen al usuario» | Se enviaron `id` o `usuarioId` ajenos | No enviar identificadores (R4) |
| Al guardar desaparecen campos que no se tocaron | Se omitieron en el cuerpo | Enviar el objeto completo (R3) |
| La cabecera muestra el nombre anterior | Decisión de la aclaración: la sesión no se refresca | Volver a entrar para verlo actualizado |
| `403` «Acceso denegado» | Sesión de `ADMINISTRADOR` | Entrar como `user` |
| El desplegable de IVA o forma aparece vacío | El valor guardado se desactivó | Elegir otro activo; el guardado limpiará el anterior |

---

## 6. Trazabilidad

| Escenarios | Requisitos | Historias |
| --- | --- | --- |
| 1–10 | FR-001 a FR-013 | H10 |
| 11–20 | FR-014 a FR-020 | H11 |
| 21–23 | FR-002 a FR-006 | H10, H11 |
