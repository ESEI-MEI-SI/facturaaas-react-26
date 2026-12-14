# Quickstart: validación de la gestión de clientes

**Feature**: `002-gestion-clientes` | **Fase**: 1

Guía para comprobar de punta a punta que la sección Clientes cumple H12, H13 y la especificación.
No contiene código de implementación; el contrato está en `contracts/clientes-api.md` y el modelo
en `data-model.md`.

---

## 1. Requisitos previos

| Elemento | Estado |
| --- | --- |
| Backend | Spring Boot en `http://localhost:8080`, perfil de desarrollo |
| CORS | Debe permitir `http://localhost:5173` |
| Datos | `user`/`user123` con su cliente de demostración; `admin`/`admin123` para el caso de cliente ajeno |
| Dependencias | `npm install --legacy-peer-deps` |

Para el escenario de cliente ajeno, crear antes un cliente del administrador:

```bash
TOKEN_ADMIN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' -d '{"login":"admin","password":"admin123"}' \
  | jq -er .token)
curl -s -X POST http://localhost:8080/api/clientes \
  -H "Authorization: Bearer $TOKEN_ADMIN" -H 'Content-Type: application/json' \
  -d '{"usuarioId":1,"nombre":"Cliente del admin","nif":"A1"}'
```

Anotar el `id` devuelto: se usa en el escenario 17.

---

## 2. Arranque y comprobaciones

```bash
npm install --legacy-peer-deps
npm run dev      # http://localhost:5173
npm run lint
npm run build
npm test         # Vitest
```

Estado verificado el 2026-12-14: `lint`, `build` y **64 pruebas** en 12 ficheros pasan. Los
escenarios manuales de la sección 3 están pendientes de ejecución con el backend en marcha.

---

## 3. Escenarios manuales

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 1 | Entrar como `user` y abrir Clientes | Lista con sus clientes y columnas nombre, NIF, localidad, provincia, email y teléfono | FR-001, FR-002 |
| 2 | Crear antes dos clientes con nombres «Zeta» y «alfa» y recargar | «alfa» aparece antes que «Zeta» | FR-021, SC-010 |
| 3 | Escribir `acme` en el filtro y pulsar Buscar | Solo los clientes cuyo nombre contiene «acme», sin distinguir mayúsculas | FR-003 |
| 4 | Filtrar por `vigo` con un cliente en Vigo | Aparece ese cliente por su localidad | FR-003 |
| 5 | Filtrar por `zzzz` | Mensaje de «ningún cliente coincide», distinto de «aún no tienes clientes» | FR-005, SC-007 |
| 6 | Pulsar Limpiar | Vuelve la lista completa y el campo queda vacío | FR-004 |
| 7 | Pulsar Nuevo cliente, rellenar nombre y NIF y guardar | Vuelve a la lista con el cliente y un mensaje de confirmación | FR-007, FR-008, FR-014 |
| 8 | Guardar un alta sin nombre ni NIF | No se guarda; mensajes en ambos campos y foco en el primero | FR-008, SC-003 |
| 9 | Alta con email `no-es-email` | Mensaje de formato de email y no se guarda | FR-009 |
| 10 | Alta con nombre de 201 caracteres | Mensaje de longitud y no se guarda | FR-009 |
| 11 | Alta con el mismo NIF que un cliente existente | Se guarda sin avisos de duplicado | FR-010, SC-009 |
| 12 | Abrir un cliente, cambiar el nombre y guardar | Vuelve a la lista sin filtro con el nombre nuevo | FR-012, FR-014 |
| 13 | Abrir un cliente con localidad, vaciar localidad y guardar | La localidad queda vacía; el resto de campos se conserva | FR-013, SC-004 |
| 14 | Abrir un cliente, cambiar algo y pulsar Cancelar | Vuelve a la lista y el cliente no cambia | FR-015, SC-005 |
| 15 | Abrir el alta, escribir y pulsar Cancelar | Vuelve a la lista sin crear nada | FR-015 |
| 16 | Con un filtro activo que no coincide, guardar un cliente | Vuelve a la lista sin filtro, con el cliente visible y el mensaje | FR-014 |
| 17 | Con sesión de `user`, abrir `/usuario/clientes/{idDelAdmin}` | Aviso de que no hay acceso y vuelta a la lista; la sesión sigue abierta | FR-016 |
| 18 | Reiniciar el backend y navegar por clientes | Se cierra la sesión y se vuelve al acceso con el aviso de caducidad | FR-016 (global) |
| 19 | Recorrer la sección con teclado | Filtro, botones, tabla y formulario operables; etiquetas y foco visibles | FR-018, SC-008 |
| 20 | Buscar cualquier acción de borrado | No existe en la lista ni en el formulario | FR-006, SC-006 |

---

## 4. Comprobaciones automatizadas

| Fichero | Qué demuestra |
| --- | --- |
| `src/api/clienteService.test.ts` | Parámetros del listado, `patron` omitido, alta con propietario, edición sin propietario |
| `src/api/apiErrors.test.ts` | Mapa de errores y `campos` del `400` |
| `src/hooks/useClientes.test.tsx` | Carga, orden, filtro, limpiar, error y vacío |
| `src/hooks/useCliente.test.tsx` | Carga en edición, permisos, alta, edición y errores por campo |
| `src/pages/usuario/ClientesPage.test.tsx` | Estados, filtro, navegación y aviso de éxito |
| `src/pages/usuario/ClienteFormPage.test.tsx` | Validaciones, cancelar, guardar y errores del servidor |

---

## 5. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| «Acceso denegado» al crear | No se envía el `usuarioId` de la sesión | Comprobar que el hook lo aporta |
| Se borran campos al editar | Se envía solo parte del objeto | Enviar el cliente completo (FR-013) |
| Un cliente guardado no aparece | Quedó un filtro aplicado | El listado debe limpiarlo al volver (FR-014) |
| El listado muestra clientes de otro | Se envió un `usuarioId` ajeno | El hook usa siempre el de la sesión |
| Vite arranca en otro puerto y falla CORS | El 5173 está ocupado | Liberar el puerto o ajustar `cors.allowed-origins` |

---

## 6. Trazabilidad

| Escenarios | Requisitos | Historias |
| --- | --- | --- |
| 1–6 | FR-001 a FR-005, FR-021, FR-022 | H12 |
| 7–11 | FR-007 a FR-011, FR-019 | H12, H13 |
| 12–16 | FR-012 a FR-015 | H13 |
| 17–18 | FR-016 | H12, H13 |
| 19–20 | FR-006, FR-018 | H12, H13 |
