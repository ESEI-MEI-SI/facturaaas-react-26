## 1. Creación del proyecto (backend + frontend en proyectos separados)

```sh
mkdir facturaaas-26

cd facturaaas-26

git clone https://github.com/ESEI-MEI-SI/facturaaas-final-26.git
git clone https://github.com/ESEI-MEI-SI/facturaaas-react-26.git
```

### OTRA alternativa: crear el proyecto `facturaaas-react-26` desde cero)

1. Crear el proyecto VITE, desde `facturaaas-26`
```sh
npm create vite@latest facturaaas-react-26 -- --template react\n
cd facturaaas-react-26

npm install primereact@10.9.9

npm install react-router-dom
npm install axios
```




2. Crear AGENTS.md y carpera de SKILLS (descargar de GitHub)
```

```

### Resultados
```sh
facturaaas-workspace/
├── facturaaas-final-26/  # backend existente, no modificar
└── facturaaas-react-26/  # nuevo proyecto React
```

## 2. Habilitar Spec Kit

Detalles en https://github.github.com/spec-kit/quickstart/


## 3. Recopilar información del proyecto de backend



## 4. Desarrollo con Spec Kit

/speckit.constitution "Frontend SPA de FACTURAaaS con React, Axios, PrimeReact y
React Router. El backend Spring Boot existente es un sistema externo e
inmutable. doc/historias.md conserva las historias originales H1-H16 y sus
identificadores. Toda especificación debe referenciar las historias de origen.
doc/backend-context.md y el contrato real de la API son la referencia para
endpoints, DTO, errores, roles y seguridad. Está prohibido inventar operaciones
o reglas de negocio.
Separar UI, routing, estado y transporte HTTP. Las páginas y componentes no
importan Axios ni conocen URLs; usar una instancia Axios centralizada y
servicios por dominio. Tratar carga,
error, vacío y éxito. La autorización efectiva corresponde al backend.
No exponer secretos en variables VITE_*. Justificar la gestión del JWT y no
inventar refresh ni logout si no existen en el backend. Mantener trazabilidad
historia -> requisito -> escenario -> tarea -> código -> prueba. Actualizar
las especificaciones cuando cambie el comportamiento esperado. Priorizar
accesibilidad, pruebas, simplicidad y revisión humana



---


/speckit.specify "Desarrollar el frontend para autenticación y navegación por rol de FACTURAaaS,
a partir de H1, H2 y H9 de doc/historias.md y de doc/backend-context.md.
Mantener las referencias H1, H2 y H9. Especificar login, errores de
credenciales, sesión, navegación diferenciada para ADMINISTRADOR y USUARIO,
home de cada rol y logout según las capacidades reales del backend.
Incluir criterios de aceptación observables, estados de carga/error y
restricciones. No decidir todavía la arquitectura ni inventar endpoints,
claims JWT, expiración o refresh token. Registrar dudas."


/speckit.clarify "Centra las preguntas en el contrato real de autenticación: formato de
request/response de login, estructura del JWT, roles, expiración, errores,
logout, refresh (solo si existe) y permisos de las operaciones. Consulta
doc/backend-context.md y el backend. No supongas respuestas. Pregunta por
cualquier decisión de producto que no esté documentada."


/speckit.plan "Diseña la implementación con React, Axios, PrimeReact y React Router. Sigue AGENTS.md y las skills. Define rutas, layout, páginas, navegación por rol,
AuthContext/useAuth si procede, servicio de autenticación, instancia Axios, gestión de errores, estrategia JWT basada en el backend
real y pruebas. No añadas librerías no autorizadas. Justifica decisiones y señala preguntas pendientes."

/speckit.checklist "Revisa claridad, completitud, consistencia y verificabilidad de los requisitos
de autenticación y navegación. Comprueba roles, errores, sesión, permisos,
estados alternativos y trazabilidad con H1, H2 y H9."


/speckit.tasks

/speckit.analyze

/speckit.implement

# cambio en version Primereact a 10.x, correccion CORS de backend

/speckit.converge



---


/speckit.specify "Desarrollar la funcionalidad de gestión de clientes del frontend FACTURAaaS
a partir de H12 y H13 de doc/historias.md. Mantener la trazabilidad con ambas
historias. Especificar listado de clientes propios, filtrado por nombre o
localidad, alta, consulta/edición y cancelación de cambios. Contrastar todas las
operaciones con doc/backend-context.md y el backend. Definir criterios de
aceptación observables, estados de carga/vacío/error/éxito y validaciones
visibles. No inventar campos, endpoints, reglas ni permisos."

/speckit.clarify "Identifica ambigüedades de H12/H13 y del contrato de /api/clientes:
filtros disponibles, campos obligatorios, validaciones, unicidad del NIF,
propiedad de los clientes, permisos, paginación si existe y formato de
errores. Distingue lo que está confirmado en backend de lo que requiere
decisión. No inventes comportamiento."


/speckit.plan "Diseña la funcionalidad con React, Axios, PrimeReact y React
Router. Sigue AGENTS.md y las skills disponibles. Define páginas, rutas,
componentes PrimeReact, tipos DTO, clientService, hooks, estados de UI,
validaciones, manejo de errores y pruebas. Las páginas no deben importar
Axios ni conocer URLs. No dupliques reglas de negocio del backend."



/speckit.checklist

/speckit.tasks


/speckit.analyze


/speckit.implement


/speckit.converge


---


FEATURE 002 — ADMINISTRACIÓN (H3-H8)

/speckit.specify "Especifica la gestión administrativa de usuarios, tipos de IVA y formas de
pago a partir de H3-H8. Separa las tres áreas funcionales si mejora la
coherencia. Conserva roles, restricciones y criterios originales. Contrasta
operaciones y permisos con el backend. No inventes borrado, estados ni
validaciones."

/speckit.clarify
"Resuelve ambigüedades sobre permisos de administrador, alta/edición,
eliminación lógica o física, estados y restricciones de tipos de IVA y formas
de pago. Contrasta cada punto con el backend."

/speckit.plan
"Diseña páginas, rutas, tablas, formularios, servicios Axios, DTO y pruebas
para las funcionalidades administrativas. Usa React, PrimeReact
y React Router; sigue AGENTS.md y las skills."

/speckit.checklist
/speckit.tasks
/speckit.analyze
/speckit.implement
/speckit.converge


FEATURE 003 — PERFIL Y DATOS DE FACTURACIÓN (H10-H11)

/speckit.specify
"Especifica edición del perfil y datos de facturación a partir de H10-H11.
Conserva criterios originales. Aclara campos, validaciones, tratamiento de
contraseñas y relación entre usuario y datos fiscales según el backend.
No inventes reglas."

/speckit.clarify
"Resuelve dudas sobre campos editables, cambio de contraseña, validaciones,
permisos y errores, contrastando backend y documentación."

/speckit.plan Diseña formularios, páginas, servicios Axios, DTO, estado y pruebas con React, PrimeReact y React Router.

/speckit.checklist
/speckit.tasks
/speckit.analyze
/speckit.implement
/speckit.converge

FEATURE 005 — FACTURAS Y PAGOS (H14-H16)

/speckit.specify "Especifica la gestión de facturas y pagos a partir de H14-H16. Conserva
criterios originales. Identifica operaciones con efectos importantes,
relaciones entre clientes, facturas, líneas, tipos de IVA, formas de pago y
pagos. No presupongas estados ni transiciones. Contrasta las capacidades
reales del backend."

/speckit.clarify "Resuelve dudas sobre creación/edición de facturas, cálculo de importes,
estados, generación o sustitución de pagos, permisos y transiciones. Presta
especial atención a operaciones destructivas o con efectos secundarios.
No inventes reglas ni estados."

/speckit.plan "Diseña el frontend de facturas y pagos con React, Axios,
PrimeReact y React Router. Define páginas, formularios, servicios, DTO,
flujos, manejo de errores y pruebas. No implementes reglas de cálculo o
transiciones que no estén confirmadas por el backend."

/speckit.tasks
/speckit.implement
