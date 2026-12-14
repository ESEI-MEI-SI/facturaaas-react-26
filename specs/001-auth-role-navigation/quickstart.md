# Quickstart: validación de la funcionalidad

**Feature**: `001-auth-role-navigation` | **Fase**: 1

Guía para comprobar de punta a punta que la autenticación y la navegación por rol cumplen la
especificación. No contiene código de implementación; los detalles de contrato están en
`contracts/` y el modelo en `data-model.md`.

---

## 1. Requisitos previos

| Elemento | Versión / estado |
| --- | --- |
| Node.js | `^20.19.0 || >=22.12.0` (requisito de Vite 8; comprobado: 20.19.4) |
| Dependencias | `npm install` en la raíz del frontend |
| Backend | Spring Boot en `http://localhost:8080`, perfil de desarrollo |
| CORS | El backend debe permitir `http://localhost:5173` (ya corregido y verificado) |
| Datos de demo | `admin`/`admin123` (ADMINISTRADOR) y `user`/`user123` (USUARIO) |

Arranque del backend, sin tocar el repositorio ajeno:

```bash
# En una copia del backend, con el perfil de desarrollo
mvn spring-boot:run
```

Comprobación rápida: `curl -s http://localhost:8080/health` responde `200` con `status: UP`.

---

## 2. Arranque del frontend

```bash
npm install --legacy-peer-deps   # ver nota más abajo
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run lint     # ESLint (incluye .ts/.tsx)
npm run build    # tsc -b && vite build (los errores de tipos rompen la compilación)
npm test         # Vitest: 32 pruebas en 7 ficheros
```

**Nota sobre `npm install`**: con npm 9 puede fallar con
`Cannot read properties of null (reading 'edgesOut')`. Es un fallo del resolvedor de npm, no del
proyecto; con `npm install --legacy-peer-deps` funciona. En npm 11 o superior no hace falta el
flag.

Estado verificado el 2026-12-14: `lint`, `build` y `test` pasan; los escenarios manuales de la
sección 3 están pendientes de ejecución con el backend en marcha.

---

## 3. Escenarios de validación manual

Cada escenario indica el criterio que demuestra. Se ejecutan con el backend en marcha y una
pestaña nueva para cada caso de sesión.

| # | Pasos | Resultado esperado | Demuestra |
| --- | --- | --- | --- |
| 1 | Abrir `http://localhost:5173/` | Se muestra la pantalla de acceso | H1 |
| 2 | Acceder con `admin`/`admin123` | Se abre `/admin` con el menú Usuarios, Tipos de IVA, Formas de Pago y Desconectar | H2, SC-001 |
| 3 | Acceder con `user`/`user123` (pestaña nueva) | Se abre `/usuario` con Perfil, Datos de Facturación, Clientes, Facturas, Pagos y Desconectar | H9, SC-003 |
| 4 | Acceder con `user` y contraseña incorrecta | Se permanece en el acceso con un mensaje único; no hay sesión | FR-005, SC-002 |
| 5 | Acceder con un login inexistente | El mensaje es idéntico al del paso 4 | FR-006, SC-007 |
| 6 | Enviar el formulario con ambos campos vacíos | Se marcan los campos, el foco va al primero y no hay petición | FR-002 |
| 7 | Detener el backend y acceder | Mensaje de conexión distinto del de credenciales; se puede reintentar | FR-007 |
| 8 | Dentro de una sesión, recargar (F5) | Se sigue en el mismo home sin volver a identificarse | FR-014, SC-004 |
| 9 | Cerrar el navegador y abrirlo de nuevo | Se presenta el acceso; no hay sesión | SC-009 |
| 10 | Sin sesión, abrir `/usuario/facturas` y acceder como `user` | Se abre `/usuario/facturas` | FR-013 |
| 11 | Sin sesión, abrir `/admin/usuarios` y acceder como `user` | Se abre `/usuario` | FR-013, FR-012 |
| 12 | Con sesión de `user`, abrir `/admin` | Se redirige a `/usuario` | FR-012 |
| 13 | Pulsar Desconectar | Se vuelve a `/login` y el botón «atrás» no muestra contenido protegido | FR-015, SC-005 |
| 14 | Tras desconectar, mirar la petición de cierre en las herramientas del navegador | No hay llamada al backend | SC-006 |
| 15 | Entrar en Perfil, Datos de Facturación, Clientes, Facturas y Pagos | Cada una abre su pantalla con el título y el aviso de no disponible, sin peticiones | FR-018, SC-010 |
| 16 | Con sesión válida, esperar a que el backend invalide la sesión (reiniciar el backend) y navegar | Se cierra la sesión y se vuelve al acceso con el aviso «Tu sesión ha caducado. Vuelve a identificarte.» | FR-016 |
| 17 | Con sesión activa, escribir `/login` en la barra de direcciones | Se redirige al home del rol sin mostrar el formulario | FR-023 |
| 18 | Con sesión de `admin`, recorrer la cabecera | Se ven el nombre y el rol junto a «Desconectar» | FR-024 |
| 19 | Con sesión de `admin`, abrir Usuarios, Tipos de IVA y Formas de Pago | Cada una abre su pantalla con título y aviso de no disponible, sin peticiones | FR-018 |

Nota sobre el paso 16: al reiniciar el backend con H2 en memoria se recrean los usuarios; el
siguiente `403` debe provocar el cierre local.

---

## 4. Verificación de accesibilidad

| Comprobación | Cómo |
| --- | --- |
| Etiquetas asociadas | Cada campo tiene `<label htmlFor>` que apunta a su control |
| Solo teclado | Completar y enviar el formulario con `Tab`, `Enter` y `Space` |
| Foco visible | Recorrer el formulario y el menú con `Tab` |
| Errores anunciados | El mensaje de error está en un contenedor `role="alert"` |
| Enlace activo | El menú marca la opción actual (`aria-current="page"`) |
| Contraste | Revisar textos y botones con el tema de PrimeReact |

Demuestra SC-008.

---

## 5. Comprobaciones automatizadas previstas

Una vez aprobadas las herramientas (R9), `npm test` debe cubrir:

| Fichero | Qué demuestra |
| --- | --- |
| `src/api/apiErrors.test.ts` | Traducción de `401`, `400` con mapa, `400` con mensaje, `403` con y sin cuerpo, `5xx` y sin respuesta |
| `src/api/axiosClient.test.ts` | `403` con cuerpo no cierra sesión, `403` vacío sí, y cabecera `Bearer` |
| `src/context/AuthProvider.test.tsx` | Traducción a `ApiError`, restauración, JSON corrupto, login, logout y cierre por `403` |
| `src/router/ProtectedRoute.test.tsx` | Sin sesión, rol correcto y rol incorrecto |
| `src/pages/LoginPage.test.tsx` | Validación, carga, mensaje de error, navegación y redirección con sesión activa |

---

## 6. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| El navegador bloquea las peticiones por CORS | Origen no permitido en el backend | Verificar `cors.allowed-origins`; debe incluir `http://localhost:5173` |
| Todo el acceso devuelve error de conexión | Backend detenido o en otro puerto | `curl http://localhost:8080/health` |
| La sesión desaparece al cambiar de pestaña | Comportamiento esperado: la sesión es por pestaña | Identificarse en la nueva pestaña |
| Un `403` expulsa al usuario | Sesión no válida o URL/método inexistente (el `403` llega vacío) | Revisar la ruta en `src/api/` contra el contrato |
| Un usuario recibe «sin permisos» y sigue dentro | Correcto desde el cambio de contrato: el `403` con cuerpo no cierra sesión | Revisar el rol y la propiedad del recurso |
| El menú muestra una opción de otro rol | Configuración de `navigation.ts` incorrecta | Comprobar `roles` de la sección |
| Vite arranca en `5174` y todo falla por CORS | El puerto 5173 está ocupado por otro proceso | Liberar el 5173 o añadir el nuevo origen a `cors.allowed-origins` en el backend |
| `npm install` falla con `edgesOut` | Fallo de npm 9 con el árbol de dependencias | `npm install --legacy-peer-deps` |

---

## 7. Trazabilidad

| Escenarios | Requisitos | Historias |
| --- | --- | --- |
| 1–7 | FR-001 a FR-008 | H1 |
| 2, 3, 15, 19 | FR-009, FR-010, FR-018 | H2, H9 |
| 10–12 | FR-011 a FR-013 | H2, H9 |
| 8, 9, 13, 14, 16 | FR-014 a FR-016, FR-021 | H1, H2, H9 |
| 17 | FR-023 | H1 |
| 18 | FR-024 | H2, H9 |
