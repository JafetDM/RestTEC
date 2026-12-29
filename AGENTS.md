# AGENTS.md — RestTEC

Reglas fundamentales para cualquier agente (o persona) que trabaje en este repositorio.
Fuentes de verdad: `docu/Proyecto2026.pdf` (enunciado) y `docu/Modelo conceptual RestTEC v4.drawio` (modelo conceptual). El modelo relacional (`docu/Modelo relacional RestTEC v2.drawio`) se deriva del conceptual y debe mantenerse equivalente.
Si algo aquí contradice el enunciado, **manda el enunciado**. Si el modelo conceptual cambia, actualizar este archivo.

---

## 1. Contexto

- **Nombre código:** RestTEC. Curso Bases de Datos (CE3101), TEC, verano 2026-2027. Grupo de 4 personas.
- Sistema de gestión de restaurantes con cuatro "caras":
  1. **Vista Administración** (web): restaurantes, empleados, asignación empleado↔restaurante, mesas.
  2. **Vista Administrador de Restaurante** (web): platos, menú, facturación, reportes.
  3. **Vista Chef** (web): tomar pedidos, controlar preparación.
  4. **App Móvil Android** (cliente): registro, pedidos, carrito, estado del pedido, feedback. Funciona offline.

## 2. Stack obligatorio (no negociable)

| Capa | Tecnología |
|---|---|
| Lenguaje front-end | **TypeScript** en todo el front (web y móvil). No usar JavaScript plano; `strict: true` en `tsconfig`. |
| Web | **Angular** + TypeScript + Bootstrap + HTML5 + CSS3. Vistas: Administración, Administrador de Restaurante, Chef. |
| Móvil | **React Native** + TypeScript, plataforma objetivo **Android**. BD local empotrada **SQLite**; sincroniza con la BD principal **vía el API** (nunca directo a la BD). Debe permitir armar pedidos sin conexión. |
| API | **C# / .NET** (ASP.NET Core Web API), REST. Todo el backend en C# (si no, nota 0). |
| BD principal | **SQL Server** (Sprint 1–2, BD oficial del proyecto). En el **Sprint 3** se porta además a **PostgreSQL**, como exige el enunciado. |
| BD no estructurada | **MongoDB**, exclusivamente para **FEEDBACK**. |
| Reportes | Generación de **PDF** con datos reales de la BD. |
| Hosting | Sprint 2: local con **IIS** (localhost/red local), **sin nube**. Sprint 3: **Azure**. |

**Prohibido:** tecnologías `aspx` / WebForms; usar React en la web o Angular en el móvil (cada app tiene un único framework); JavaScript sin tipar; AWS o Azure antes del Sprint 3; acceso directo desde web o móvil a la BD principal.

Convenciones por capa:
- **Angular:** componentes standalone, servicios para el acceso al API (`HttpClient`), guards por rol, formularios reactivos con validación.
- **Angular, estilos y tamaño del paquete (obligatorio, D-34 y D-35):** Bootstrap se compila **parcial** desde `web/src/styles/bootstrap.scss`, solo con los componentes y utilidades que se usan. **Antes de usar una clase de Bootstrap nueva, leer `docu/DOCU.md` §10** y, si falta, agregarla en ese archivo; si no, la clase no tendrá estilo y no se verá ningún error. Toda vista nueva se carga bajo demanda (`loadComponent`). `npm run build` debe terminar sin avisos de presupuesto antes de abrir un PR.
- **React Native:** componentes funcionales con hooks; capa de datos local (SQLite) separada de la UI; cola de sincronización para pedidos creados sin conexión.
- **Tipos compartidos:** los DTOs del front deben reflejar los DTOs del API (mismos nombres y campos).
- **C#/.NET:** controladores delgados, lógica en servicios, DTOs separados de las entidades. Acceso a datos combinado (D-71): esquema, restricciones, datos iniciales y triggers en **SQL a mano**; reportes y consultas complejas como **vistas SQL**; CRUD simple con **EF Core** (base de datos primero, sin migraciones automáticas); feedback con **`MongoDB.Driver`**.

Diseñar la capa de datos del API para poder cambiar SQL Server → PostgreSQL sin reescribir lógica de negocio (repositorios/EF Core con proveedor intercambiable, SQL portable, evitar T-SQL específico salvo que esté aislado).

## 3. Entregas

| Sprint | Fecha | Contenido |
|---|---|---|
| 1 | **4 ene 2027** | Modelo conceptual y relacional; vistas web y móvil; PDFs con datos de prueba. |
| 2 | **16 ene 2027** | API C#/.NET; SQL Server; vistas conectadas; PDFs desde BD; móvil SQLite + sync; IIS local. |
| 3 | **30 ene 2027** | PostgreSQL; despliegue en Azure. |

## 4. Modelo de datos (resumen del modelo conceptual v4)

### Entidades
- **CLIENTE**: `Cédula` (PK), Nombre_completo (Nombre1, Nombre2, Apellido1, Apellido2), Fecha_nacimiento, **Teléfonos (multivaluado)**, Correo, Contraseña. Registra una o varias UBICACIONES (dirección).
- **EMPLEADO**: `Id_empleado`, Nombre_completo (Nombre1, Nombre2, Apellido1, Apellido2), Fecha_nacimiento, Salario, **Rol** (`Dueño`, `Admin`, `Chef`), Correo (único), Contraseña, **Teléfonos (multivaluado)**. Reside en una o varias UBICACIONES.
- **RESTAURANTE**: `Id_restaurante`, Nombre, Capacidad (almacenada; la suma de la capacidad de sus mesas no puede superarla), **Teléfonos (multivaluado)**. Su ubicación es una UBICACIÓN.
- **MESA** (*entidad débil* de RESTAURANTE): `Número` (llave parcial), Capacidad, Ocupado (derivado: algún pedido de la mesa tiene un periodo de ocupación que incluye la hora actual).
- **UBICACIÓN**: `Id_ubicacion`, Señas (detalle de la dirección). Está en un DISTRITO; el cantón y la provincia se obtienen por la jerarquía.
- **PROVINCIA**, **CANTÓN**, **DISTRITO** (catálogos): `Id_provincia` / `Id_canton` / `Id_distrito`, Nombre. Forman una jerarquía: provincia → cantones → distritos.
- **PLATO**: `Id_plato`, Nombre, Descripción, Calorías, Tiempo_preparación, `Es_predeterminado`, **Cantidad (derivado)**.
- **CATEGORÍA**: `Id_categoría`, Nombre.
- **INGREDIENTE**: `Id_ingrediente`, Nombre.
- **PEDIDO**: `Id_pedido`, Fecha_hora, Comensales, **Estado** (`No realizado`, `En preparacion`, `Listo`, `Entregado`), **Modalidad** (`Ahora`, `Reserva`), Inicio_ocupacion, **Fin_ocupacion (se guarda: Inicio_ocupacion + duración de la franja horaria)**, Observaciones.
- **FACTURA**: `Id_factura`, Consecutivo, Fecha_hora, **Monto_total (derivado)**.
- **FEEDBACK** (MongoDB): `Id_feedback`, Fecha_hora, Calificación (1–5), Comentario.

### Relaciones
| Relación | Entre | Card. | Atributos / notas |
|---|---|---|---|
| TRABAJA_EN | EMPLEADO – RESTAURANTE | N:1 | asignar/desasignar |
| GERENCIA | EMPLEADO(Admin) – RESTAURANTE | 1:1 | todo restaurante tiene gerente (total) |
| TIENE | RESTAURANTE – MESA | 1:N | identificadora (MESA débil) |
| REGISTRA | CLIENTE – UBICACIÓN | M:N | dirección del cliente; puede tener varias y varios clientes comparten ubicación (total de CLIENTE) |
| RESIDE | EMPLEADO – UBICACIÓN | M:N | residencia del empleado; mismo criterio (total de EMPLEADO) |
| SE_UBICA | RESTAURANTE – UBICACIÓN | 1:1 | **no puede haber más de un restaurante por distrito** (total de RESTAURANTE) |
| ESTÁ_EN | UBICACIÓN – DISTRITO | N:1 | cada ubicación está en un distrito (total de UBICACIÓN); cantón y provincia se deducen por SE_DIVIDE_EN y COMPRENDE |
| COMPRENDE | PROVINCIA – CANTÓN | 1:N | todo cantón pertenece a una provincia (total de CANTÓN) |
| SE_DIVIDE_EN | CANTÓN – DISTRITO | 1:N | todo distrito pertenece a un cantón (total de DISTRITO) |
| OFRECE | RESTAURANTE – PLATO | M:N | **Costo, Precio** (= el menú del restaurante) |
| PERTENECE | PLATO – CATEGORÍA | N:M | todo plato tiene ≥1 categoría |
| CONTIENE | PLATO – INGREDIENTE | N:M | todo plato tiene ≥1 ingrediente |
| REALIZA | CLIENTE – PEDIDO | 1:N | todo pedido tiene cliente |
| OCUPA | PEDIDO – MESA | N:1 | todo pedido ocupa una mesa |
| PREPARA | EMPLEADO(Chef) – PEDIDO | 1:N | parcial: puede no estar asignado |
| INCLUYE | PEDIDO – PLATO | N:M | Cantidad, **Precio_unitario, Costo_unitario** (copiados de OFRECE al crear el pedido), Tiempo_estimado, Hora_estimada_fin (derivado), Completado |
| GENERA | PEDIDO – FACTURA | 1:N | un pedido puede tener N facturas |
| DETALLA | FACTURA – PLATO | N:M | Cantidad facturada |
| RECIBE | FEEDBACK – PLATO | M:N | todo feedback califica al menos un plato (participación total de FEEDBACK); solo platos incluidos en el pedido evaluado |
| EVALÚA | PEDIDO – FEEDBACK | 1:N | todo feedback evalúa un pedido **entregado** (total de FEEDBACK); cada plato del pedido se califica una sola vez |
| ESCRIBE | CLIENTE – FEEDBACK | 1:N | cliente que da el feedback (total de FEEDBACK); debe ser el cliente del pedido |

### Reglas derivadas
- `Monto_total = Σ (DETALLA.Cantidad × INCLUYE.Precio_unitario)`. `Precio_unitario` y `Costo_unitario` se copian de OFRECE (restaurante del pedido) al crear el pedido, así cambiar el menú no altera facturas ni reportes. Sin impuestos ni servicio.
- Periodo de ocupación (D-70): el cliente elige `Inicio_ocupacion` y la API calcula y **guarda** `Fin_ocupacion = Inicio_ocupacion + duración de la franja horaria` (configurable: almuerzo 75 min, cena de viernes y sábado 120 min, resto 90 min). Entre dos pedidos de una mesa se exige un **margen de limpieza de 15 min** (no se guarda, solo se usa al validar traslapes), y un **20 % de las mesas** de cada franja no se puede reservar (queda para la modalidad Ahora). La API genera los horarios disponibles con estas reglas. En modalidad Ahora, `Inicio_ocupacion = Fecha_hora`.
- `PLATO.Cantidad` (derivado) = número de ingredientes del plato (filas de CONTIENE).
- `Hora_estimada_fin = PEDIDO.Inicio_ocupacion + INCLUYE.Tiempo_estimado`.
- `INCLUYE.Tiempo_estimado` (derivado) se calcula **al generar el pedido** a partir del tiempo de preparación de **ese** plato (nota del modelo), ajustado según la cantidad de ingredientes del plato y la carga de pedidos asignados al chef (enunciado). Como al crear el pedido aún no hay chef asignado, se usa la carga del chef con menos pedidos activos del restaurante. Se **guarda** en el relacional porque no se puede recalcular después.
- `Consecutivo` de factura es **por restaurante** (no global).
- La suma de cantidades facturadas de un plato en un pedido nunca debe exceder lo pedido en INCLUYE.

## 5. Reglas de negocio clave

- **Login**: todos los usuarios usan **correo** como usuario. Contraseñas **nunca en texto plano**: guardar hash con sal (p. ej. BCrypt/PBKDF2). No devolver hashes por el API.
- Todo usuario (cliente o empleado) debe tener **al menos un teléfono**.
- Provincia/Cantón/Distrito siempre **seleccionables desde lista** (catálogos PROVINCIA, CANTÓN, DISTRITO), nunca texto libre. El cantón se filtra por provincia (COMPRENDE) y el distrito por cantón (SE_DIVIDE_EN); se guarda solo el distrito.
- **Platos predeterminados no eliminables del catálogo** (`Es_predeterminado = true`): Arroz con Pollo, Sopa de albóndigas, Gallo pinto, Casado, Olla de carne, Sopa de Mondongo. **Sí se pueden quitar del menú** de un restaurante (OFRECE) y volver a agregar (D-31). Validar en la web, en la API **y en la BD con un trigger** sobre `PLATO` (SQL Server y PostgreSQL); ver `docu/DOCU.md` §11 (SQL Server: `db/sqlserver/03-triggers.sql`).
- **Categorías por defecto** (seed): desayunos, almuerzos, cenas, ensaladas, postres, café, cerveza, vino, licor, panadería, aperitivos.
- Mesas se gestionan siempre en el contexto de un restaurante seleccionado.
- Menú = platos generales asignados a un restaurante con su costo y precio propios.
- **Facturación parcial**: un pedido puede dividirse en N facturas seleccionando platos; los pendientes quedan para otra factura.
- **Chef**: ve pedidos activos de su restaurante agrupados por chef + no asignados; toma pedidos; un plato solo se marca `Completado` cuando el chef lo confirma (aunque el tiempo ya haya pasado).
- **Cliente**: % de avance por plato = tiempo transcurrido / tiempo estimado (tope 100 % hasta confirmación del chef).
- **Feedback** solo sobre pedidos **entregados**; califica los platos recibidos (RECIBE) y guarda usuario, fecha/hora, estrellas 1–5 y comentario. Es la base del reporte "Top 10 platos con mejor feedback".
- Admin de restaurante ve por defecto pedidos activos ordenados del más antiguo al más reciente.
- **Reportes (PDF)**: Top 10 platos más vendidos, Top 10 platos con más ganancia (precio − costo), Top 10 platos con mejor feedback, Top 10 clientes con más órdenes.

## 6. Seguridad

- **Un cliente jamás puede ver pedidos de otro cliente.** El filtro se aplica en el **servidor** a partir de la identidad autenticada, nunca por un id enviado por el cliente.
- Autorización por rol en cada endpoint (Admin general, Admin de restaurante, Chef, Cliente). Un admin/chef solo opera sobre su restaurante.
- Consultas siempre **parametrizadas** (sin concatenar SQL). Validar toda entrada.
- Secretos y cadenas de conexión fuera del repo (`.env`, `appsettings.*.json` locales, user-secrets). El repo es público o compartido con el profesor.

## 7. Calidad (la nota depende de esto)

- **El código debe compilar siempre** en `main` y en `develop`. Código que no compila = nota 0.
- **Cada excepción no controlada en la defensa resta 2 puntos.** Manejar errores en API (middleware global, respuestas HTTP coherentes 400/401/403/404/409/500), validar en front antes de enviar, y mostrar mensajes amigables en UI. Nunca dejar que una excepción llegue cruda al usuario.
- No se evalúan funcionalidades parciales ni no integradas: priorizar flujos completos de punta a punta (Web/Móvil ↔ API ↔ BD).
- Código **documentado** (XML doc comments en C#, TSDoc en TypeScript). Cada integrante debe poder explicar cualquier parte del código: preferir soluciones claras sobre ingeniosas.
- Nombres de dominio en **español** consistentes con el modelo (Pedido, Plato, Factura, …).

## 8. Flujo de trabajo con Git

- Ramas permanentes: `main` (versión estable que se entrega) y `develop` (integración del trabajo del equipo).
- Cada tarea se trabaja en una rama `feature/<tema>` creada desde `develop` y se integra a `develop` mediante PR.
- Al cerrar cada sprint, `develop` se une a `main` mediante PR. No hacer commits directos a `main`.
- Antes de aprobar un PR, otro integrante lo revisa y confirma que compila y que pasan las pruebas.
- Commits convencionales (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, …).
- No commitear binarios de build, `node_modules`, `.env` ni credenciales.
- El uso de control de versiones es obligatorio (sin él = nota 0); el historial también evidencia el trabajo en equipo.

## 9. Documentación (20 % de la nota; su ausencia = 0)

Mantener actualizados en `docu/`:
- Manual de usuario (PDF), Documento de instalación (PDF), Documentación técnica (PDF): métodos, estructuras de datos, algoritmos, problemas conocidos, problemas encontrados, conclusiones, bibliografía.
- **Evidencia de trabajo en equipo** (obligatoria, su falta = 0): plan de trabajo, minutas, bitácora individual.
- Cuando un agente implemente un algoritmo relevante (p. ej. cálculo de `Tiempo_estimado`, sincronización móvil, consecutivo de facturas) debe dejar una descripción breve para la documentación técnica.

## 10. Al trabajar como agente

- Leer `docu/DOCU.md` (decisiones de diseño y estado) antes de cambiar la web, la API o la configuración compartida (`angular.json`, `styles`, `app.routes.ts`).
- Leer el enunciado y el modelo antes de cambiar el esquema; no inventar entidades ni atributos que no estén en el modelo sin señalarlo.
- Cualquier cambio de esquema debe reflejarse en: script SQL Server, script PostgreSQL (Sprint 3), modelos del API, SQLite del móvil y, si aplica, el modelo conceptual/relacional.
- Ante ambigüedad del enunciado, preguntar al equipo en lugar de asumir.
