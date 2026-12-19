# RestTEC: decisiones de diseño y estado del proyecto

Registro vivo de las decisiones técnicas tomadas por el equipo y del estado de cada componente.
Las reglas generales están en `AGENTS.md`; este documento registra **qué se decidió, cuándo y por qué**.

---

## 1. Decisiones de diseño

| # | Fecha | Decisión | Motivo |
|---|---|---|---|
| D-01 | 2026-12-18 | Front-end completo en **TypeScript** (`strict: true`). | Tipado fuerte y menos errores en tiempo de ejecución (cada excepción en la defensa resta 2 puntos). |
| D-02 | 2026-12-18 | **Web en Angular** (componentes standalone, routing, formularios reactivos) + Bootstrap. | Angular trae formularios, rutas y guards ya integrados, lo que encaja con las vistas CRUD por rol. |
| D-03 | 2026-12-18 | **Móvil en React Native + TypeScript**, plataforma objetivo **Android**, con SQLite local. | Apps Android nativas, buen soporte de SQLite y funcionamiento sin conexión. |
| D-04 | 2026-12-18 | **API en C# / ASP.NET Core Web API (.NET 10)**. | Requisito del enunciado (sin C# la nota es 0). |
| D-05 | 2026-12-18 | **SQL Server** como BD principal; port a **PostgreSQL** en el Sprint 3; **MongoDB** solo para feedback. | Requisito del enunciado por sprint. |
| D-06 | 2026-12-18 | El proyecto web vive en la carpeta **`web/`**. | Separación clara de web, API y móvil en un solo repositorio. |
| D-07 | 2026-12-18 | Estilos en **SCSS**. | Variables y anidamiento en los estilos propios de cada componente. |
| D-08 | 2026-12-18 | Códigos de rol de empleado: **`DUENO`, `ADMIN`, `CHEF`** (sin tildes). | Evitar problemas de codificación entre BD, API y front. |
| D-09 | 2026-12-18 | Correspondencia rol → vista web: `DUENO` → Vista Administración; `ADMIN` → Vista Administrador de Restaurante; `CHEF` → Vista Chef. | En el modelo, GERENCIA aplica a empleados con rol Admin y PREPARA a empleados con rol Chef. |
| D-10 | 2026-12-18 | Los **clientes** solo inician sesión desde la app móvil, no desde la web. | El enunciado define la app móvil como el canal del cliente. |
| D-11 | 2026-12-18 | La autenticación web se implementa detrás de un **servicio desacoplado** con `apiBaseUrl` en `environments/`. | La API aún no existe; se evita quemar endpoints definitivos en el front. |
| D-12 | 2026-12-18 | Angular **22.3** con builder `@angular/build`, tests con **Vitest**, sin SSR. | Versión estable actual del CLI; SSR no aporta en una app interna por rol. |
| D-13 | 2026-12-18 | Bootstrap se carga como **CSS compilado** (`bootstrap.min.css`), sin el JS de Bootstrap. | Importar el SCSS de Bootstrap genera cientos de avisos de deprecación de Sass, y su JS excedía el presupuesto de 500 kB. Los componentes interactivos se harán con Angular. |
| D-14 | 2026-12-18 | `apiBaseUrl` = `/api` en desarrollo y producción. En desarrollo, `ng serve` reenvía `/api` a la API en `http://localhost:5081` (`web/proxy.conf.json`). | Sin CORS ni URLs distintas por entorno; en producción web y API se sirven desde el mismo IIS. |
| D-15 | 2026-12-18 | Contrato provisional de login (ver sección 6). La web depende de la abstracción `AuthApi`; `HttpAuthApi` es la implementación real. | Permite avanzar el front sin la API y sustituir la implementación en pruebas. |
| D-16 | 2026-12-18 | Identidad visual: paleta "cocina tica" (culantro `#1E4D3B`, culantro oscuro `#143528`, maduro `#F2B33D`, chile `#B93A2E`, papel `#FFFFFF`, fondo `#E8EEEA`, tinta `#1A2420`) y tipografía **Bricolage Grotesque** autoalojada (`@fontsource-variable`). El formulario de login tiene forma de comanda de cocina. | Identidad propia del dominio (restaurantes en Costa Rica). La fuente se instala localmente porque en el Sprint 2 la app corre en red local sin depender de internet. |
| D-17 | 2026-12-18 | Los tokens de diseño se definen como variables CSS (`--rt-*`) en `src/styles.scss` y se mapean a las variables `--bs-*` de Bootstrap. | Un solo lugar para cambiar colores y fuente en toda la web. |
| D-18 | 2026-12-18 | Mientras no hay BD, la API usa **un único usuario de prueba** definido en `appsettings.Development.json` (sección `UsuariosPrueba`) detrás de `IEmpleadoRepository` (implementación `EmpleadoRepositoryEnMemoria`). | Permite probar el login real sin BD. Migrar a SQL Server = nueva implementación del repositorio + cambiar una línea en `Program.cs` (ver sección 7). |
| D-19 | 2026-12-18 | Contraseñas guardadas como hash **PBKDF2-HMAC-SHA256, 600 000 iteraciones, sal aleatoria de 16 bytes**, formato `PBKDF2-SHA256$iteraciones$sal$hash`; verificación en tiempo constante. | Requisito del enunciado (pwd encriptado). Recomendación OWASP. El formato es autodescriptivo y se copia tal cual a la columna `ContrasenaHash` de la BD. |
| D-20 | 2026-12-18 | La API emite un **JWT** (HMAC-SHA256, 8 h) con id, correo, nombre, rol y restaurante. La web lo guarda en `sessionStorage` y lo envía con un interceptor. | Las vistas futuras usarán `[Authorize(Roles = ...)]` en la API. `sessionStorage` se borra al cerrar la pestaña. |
| D-21 | 2026-12-18 | La clave de firma JWT **no está en el repo**: en desarrollo se genera aleatoria al arrancar; en producción es obligatoria vía variable de entorno `Jwt__Clave`. | Regla de `AGENTS.md`: secretos fuera del repositorio. |
| D-22 | 2026-12-18 | Login limitado a **10 intentos por minuto por IP** (HTTP 429). Si el correo no existe se verifica contra un hash ficticio. | Mitiga fuerza bruta y evita revelar qué correos existen. |
| D-23 | 2026-12-18 | Navegación por rol: guards `autenticadoGuard` (sin sesión → `/login?returnUrl=…`), `rolGuard` (rol incorrecto → `/no-autorizado`) e `invitadoGuard` (con sesión, `/login` → inicio del rol). Rutas: `/administracion` (DUENO), `/restaurante` (ADMIN), `/cocina` (CHEF). | Implementa D-09. Si la API responde 401 a una petición autenticada, el interceptor cierra la sesión. |
| D-24 | 2026-12-18 | Los errores HTTP 502, 503 y 504 en el login se muestran como "No hay conexión con el servidor". | Con la API caída, IIS o el proxy de desarrollo responden 502/503/504; "el servidor tuvo un problema" confundía al usuario. |
| D-25 | 2026-12-18 | La configuración de JWT y del límite de intentos se lee mediante el patrón de opciones (al usarse), no antes de construir la app. El límite es configurable con `RateLimit:LoginPorMinuto` (10 por defecto). | Permite que las pruebas de integración inyecten su propia configuración y evita leer valores sin validar. |
| D-26 | 2026-12-18 | Los pedidos de la Vista Administrador de Restaurante se obtienen por la abstracción `PedidosApi`. En el Sprint 1 la implementación `PedidosApiPrueba` devuelve datos de prueba en memoria. Se registra con `providedIn: 'root'` en `pedidos-api.ts`, no en `app.config.ts`. | Mismo patrón que `AuthApi` (D-15). Así los datos de prueba quedan en el chunk de la vista y no aumentan el paquete inicial (presupuesto de 500 kB, D-13). En el Sprint 2 se cambia la implementación por la que llama a la API. |
| D-27 | 2026-12-18 | Estados de pedido en código: `NO_REALIZADO`, `EN_PREPARACION`, `LISTO`, `ENTREGADO`. En pantalla: Pendiente, En preparación, Listo, Entregado. | Mismo criterio que los roles (D-08), sin tildes en los códigos. |
| D-28 | 2026-12-18 | Un pedido es **activo** mientras tenga platos sin facturar. La lista se ordena por `Fecha_hora` ascendente y, si dos pedidos empatan, por `Id_pedido`. | Requisito del enunciado: pedidos activos ordenados del primero al último solicitado. |
| D-29 | 2026-12-18 | La hora y los montos se formatean con funciones propias (`horaPedido`, `formatoColones`) en lugar de `DatePipe`. | `DatePipe` subía el paquete inicial de 486 kB a 508 kB y superaba el presupuesto. |
| D-30 | 2026-12-18 | Solo se pueden facturar pedidos en estado **Entregado**. La lista de pedidos muestra el botón Facturar únicamente en esos pedidos. | El enunciado dice que se factura "una vez el cliente haya terminado de consumir". Si el equipo decide otra regla, se cambia en `validarSeleccion` (`pedidos-api.ts`) y en la lista. |
| D-31 | 2026-12-18 | La facturación parcial se maneja por **unidades**: de cada plato se eligen cuántas unidades entran en la factura (entre 0 y lo pendiente). Lo facturado se acumula en `cantidadFacturada` y un pedido deja de estar activo cuando ya no tiene unidades pendientes. | Permite dividir la cuenta de una mesa (por ejemplo, 2 de 4 cafés). Las reglas están en `validarSeleccion` y la API del Sprint 2 debe validar lo mismo. |
| D-32 | 2026-12-18 | La factura se ve en `/restaurante/facturas/:idFactura` con forma de tiquete e incluye el encabezado del restaurante, consecutivo, fecha, hora, pedido, mesa, cliente, platos con su subtotal y el monto total. Se imprime con el botón Imprimir; las reglas `@media print` de `styles.scss` ocultan la barra superior y los botones (clase `no-imprimir`). | El enunciado pide que la factura muestre fecha, hora, platos incluidos, monto total y consecutivo por restaurante. Se agregan restaurante, mesa y cliente porque una factura real los lleva. |
| D-33 | 2026-12-18 | Los datos de prueba incluyen la factura N.º 57 del pedido 1038, que cuadra con lo que ese pedido ya tenía facturado (2 ollas de carne y 2 cafés). | Que los datos de prueba sean coherentes entre sí: lo facturado de un pedido siempre corresponde a facturas existentes. |
| D-34 | 2026-12-18 | Los datos de prueba de la vista del restaurante viven en `pedidos/datos-prueba.ts`, separados de la lógica. Los precios salen de un único `MENU_PRUEBA` (como la relación OFRECE) y `datos-prueba.spec.ts` verifica que sigan siendo coherentes. | Que un mismo plato nunca tenga dos precios, que el estado de cada pedido corresponda a sus platos y que lo facturado cuadre con las facturas. Si alguien cambia los datos y rompe algo, la prueba lo avisa. |

## 2. Entorno de desarrollo

| Herramienta | Versión |
|---|---|
| Node.js | 26.12.1 |
| npm | 11.20.0 |
| .NET SDK | 10.0.403 |
| Angular CLI | 22.3 (local en `web/`, usar `npx ng`) |
| TypeScript | 6.0 |

## 3. Estado de los componentes

| Componente | Carpeta | Estado |
|---|---|---|
| Web (Angular) | `web/` | US03 (AB#61) completa: login, sesión y navegación por rol. US07 (AB#81) completa: lista de pedidos activos, selección de platos a facturar y factura, con datos de prueba. 101 pruebas unitarias. |
| API (C# .NET) | `api/RestTEC.Api` | Login (`POST /api/auth/login`) con usuarios de prueba en memoria (uno por rol), hash PBKDF2 y JWT; 27 pruebas en `api/RestTEC.Api.Tests`. Sin BD todavía. |
| BD SQL Server | — | No iniciado |
| BD PostgreSQL | — | No iniciado (Sprint 3) |
| MongoDB (feedback) | — | No iniciado |
| Móvil (React Native) | — | No iniciado |

## 4. Seguimiento de User Stories

### AB#61: US03 – Inicio de sesión web por rol (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#62 | Crear el proyecto web base | Hecho |
| AB#63 | Diseñar la pantalla de inicio de sesión | Hecho |
| AB#64 | Crear la navegación por rol | Hecho |
| AB#65 | Probar el flujo de inicio de sesión | Hecho (pendiente de commit) |

### AB#81: US07 – Vistas de pedidos activos y facturación (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#82 | Maquetar la lista de pedidos activos | Hecho |
| AB#83 | Crear la selección de platos a facturar | Hecho |
| AB#84 | Maquetar la factura | Hecho |
| AB#85 | Cargar datos de prueba en las vistas | Hecho (pendiente de revisión) |

**AB#82** (`web/src/app/features/restaurante/pedidos/`): al entrar a `/restaurante` el administrador ve los pedidos activos con número, hora y tiempo transcurrido, mesa y comensales, cliente, chef (o "Sin asignar"), estado, platos y total. Si el pedido ya tiene una factura parcial, muestra cuánto falta por facturar. Tiene estados de carga, error con botón Reintentar y lista vacía. Pruebas en `pedidos.utils.spec.ts` (orden, totales, formato de hora y colones) y `lista-pedidos.spec.ts` (orden en pantalla, sin chef, pendiente por facturar, lista vacía, carga, error y reintento).

**AB#83** (`web/src/app/features/restaurante/facturacion/seleccion-factura/`, ruta `/restaurante/pedidos/:idPedido/facturar`): muestra los platos del pedido con lo pedido, lo facturado y lo pendiente. Con los botones + y − (o escribiendo la cantidad) se elige cuántas unidades de cada plato van en la factura; el total se actualiza en vivo y nunca se puede pasar de lo pendiente. Tiene "Seleccionar todo lo pendiente" y "Limpiar". Al generar, muestra el consecutivo y el monto de la factura y descuenta lo facturado; lo demás queda para otra factura. Bloquea pedidos no entregados y evita facturas dobles deshabilitando el botón mientras se genera. Pruebas en `pedidos-api.spec.ts` (reglas de facturación parcial y consecutivo) y `seleccion-factura.spec.ts` (selección, límites, generación, errores y doble clic).

**AB#84** (`web/src/app/features/restaurante/facturacion/factura/`, ruta `/restaurante/facturas/:idFactura`): factura con forma de tiquete, lista para imprimir. Al generar una factura aparece el botón "Ver factura", y la pantalla de facturar muestra la lista de facturas que ya tiene el pedido (un pedido puede tener varias). Pruebas en `factura.spec.ts` (datos, platos y total, factura recién generada, imprimir y errores), más casos nuevos en `pedidos-api.spec.ts` y `seleccion-factura.spec.ts`.

**AB#85** (`web/src/app/features/restaurante/pedidos/datos-prueba.ts`): datos de prueba del restaurante 1 (RestTEC Cartago Centro), con un menú único de 10 platos (incluye los 6 predeterminados) y 8 pedidos activos que cubren todos los casos. Al recargar la página vuelven a su estado inicial.

| Pedido | Mesa | Estado | Para qué sirve |
|---|---|---|---|
| #1038 | 7 | Entregado | Factura parcial ya hecha (N.º 57): falta cobrar 2 arroces con pollo y 2 cafés. |
| #1039 | 9 | Entregado | Mesa de 5 sin facturar: probar cómo se divide la cuenta en varias facturas. |
| #1040 | 5 | Entregado | Pedido corto: facturarlo completo de una vez y ver que sale de la lista. |
| #1041 | 8 | Pendiente | Sin chef asignado. No se puede facturar. |
| #1042 | 3 | En preparación | Un plato todavía en cocina. No se puede facturar. |
| #1043 | 4 | Listo | Todo listo pero sin entregar. No se puede facturar todavía. |
| #1044 | 2 | En preparación | Otro chef, con platos sin terminar. |
| #1045 | 1 | Pendiente | El más reciente: debe salir de último en la lista. |

Facturas de prueba: la siguiente factura que se genere es la N.º 58.

## 5. Cómo ejecutar

Primero la API (terminal 1), luego la web (terminal 2):

```bash
cd api/RestTEC.Api
dotnet run --launch-profile http   # http://localhost:5081
```

```bash
cd web
npm install       # primera vez
npm start         # http://localhost:4200
npm run build     # build de producción en web/dist/restec-web
npx ng test --watch=false
```

Pruebas de la API:

```bash
cd api
dotnet test
```

## 6. Contrato provisional de autenticación web (D-15)

Implementado en `api/RestTEC.Api/Controllers/AuthController.cs`. Si cambia, actualizar `web/src/app/core/auth/auth.models.ts`.

`POST {apiBaseUrl}/auth/login`

```json
// Request
{ "correo": "chef@restaurante.com", "contrasena": "********" }

// 200 OK
{
  "token": "<JWT>",
  "expira": "2027-01-16T18:00:00Z",
  "usuario": {
    "idEmpleado": 7,
    "nombre": "Ana Mora Rojas",
    "correo": "chef@restaurante.com",
    "rol": "CHEF",
    "idRestaurante": 2
  }
}
```

| Código | Significado | Mensaje en la web |
|---|---|---|
| 200 | Credenciales válidas | — |
| 400 / 401 | Correo o contraseña incorrectos | "El correo o la contraseña no coinciden…" |
| 403 | La cuenta no tiene acceso a la web (p. ej. un cliente) | "Tu cuenta no tiene acceso a la web…" |
| 429 | Demasiados intentos | "Hiciste demasiados intentos…" |
| 5xx | Error del servidor | "El servidor tuvo un problema…" |
| sin respuesta | API caída o sin red | "No hay conexión con el servidor…" |

El correo se envía normalizado (sin espacios y en minúsculas). La API nunca devuelve la contraseña ni su hash.

## 7. Usuario de prueba y migración a la BD (D-18, D-19)

**Usuarios de prueba (solo desarrollo):** `dueno@resttec.test` (DUENO), `admin@resttec.test` (ADMIN, restaurante 1) y `chef@resttec.test` (CHEF, restaurante 1).
`appsettings.Development.json` está en el `.gitignore`: cada integrante crea el suyo a partir de la plantilla.

**Configurar el usuario de prueba (una vez por máquina):**

```bash
cd api/RestTEC.Api
cp appsettings.Development.example.json appsettings.Development.json
dotnet build
dotnet run --no-launch-profile -- hash "LaContraseñaQueQuieras"
# Pegar la salida (PBKDF2-SHA256$...) en ContrasenaHash de appsettings.Development.json
```

En ningún archivo queda la contraseña en texto plano; solo su hash.

Cada usuario necesita su propio hash (la plantilla trae las tres entradas). Se puede usar la misma contraseña para los tres; cada hash tendrá una sal distinta.

**Migrar a SQL Server:**
1. Crear la tabla de empleados con la columna `ContrasenaHash NVARCHAR(200) NOT NULL` y `Correo` único (normalizado en minúsculas).
2. Implementar `IEmpleadoRepository` con acceso a SQL Server (p. ej. `EmpleadoRepositorySqlServer`).
3. En `Program.cs`, reemplazar el registro de `EmpleadoRepositoryEnMemoria` por la nueva implementación y quitar la sección `UsuariosPrueba`.
4. Los hashes existentes son compatibles: se insertan tal cual. `AuthService`, el controlador y la web no cambian.

## 8. Pruebas de AB#65 (flujo de inicio de sesión)

### Pruebas automatizadas

| Proyecto | Archivo | Qué cubre |
|---|---|---|
| API | `Unitarias/Pbkdf2PasswordHasherTests.cs` | Formato del hash, sal distinta por hash, verificación correcta e incorrecta, hashes mal formados sin excepción. |
| API | `Unitarias/AuthServiceTests.cs` | Login válido, normalización del correo, contraseña incorrecta, correo inexistente. |
| API | `Integracion/LoginEndpointTests.cs` | Login válido por rol (token con el rol), 401 con el mismo mensaje para contraseña incorrecta y correo inexistente, 400 por campos vacíos, correo inválido o cuerpo ausente, la respuesta nunca incluye contraseña ni hash, 429 al superar el límite. |
| Web | `core/auth/auth.service.spec.ts` | Sesión: guardado sin contraseña, ruta de inicio por rol, rol desconocido, sesión vencida o corrupta, recarga de página, cierre de sesión. |
| Web | `core/auth/auth.guards.spec.ts` | Acceso sin sesión → login con `returnUrl`; matriz rol × vista (permitido / no autorizado); login con sesión → inicio del rol. |
| Web | `core/auth/auth.interceptor.spec.ts` | Token solo hacia la API; un 401 cierra la sesión, salvo en el propio login. |
| Web | `core/auth/auth-errors.spec.ts` | Mensaje para cada código HTTP. |
| Web | `features/auth/login/login.spec.ts` | Campos vacíos, correo inválido, estado de carga y doble clic, credenciales inválidas, sin conexión, redirección por rol, `returnUrl` interno y externo, mostrar/ocultar contraseña. |
| Web | `core/layout/shell.spec.ts` | Nombre y rol en el encabezado; cerrar sesión. |

Resultado (2026-12-18): **API 27/27** y **web 58/58**. Se comprobó que las pruebas detectan regresiones al alterar a propósito la ruta del chef y la limpieza del formulario (4 pruebas fallaron, como se esperaba).

### Prueba manual en navegador (API + web reales)

Para cada rol (DUENO, ADMIN, CHEF): acceso sin sesión a su vista → login con `returnUrl`; contraseña incorrecta → alerta; login válido → su vista y la etiqueta del rol; `/` → su vista; las vistas de los otros dos roles → `/no-autorizado`; recargar la página conserva la sesión; cerrar sesión → `/login`; volver a la vista → login. También: campos vacíos y API caída.
Resultado: 31/31 verificaciones correctas, sin excepciones ni errores en la consola.

### Problemas encontrados y soluciones

| Problema | Causa | Solución |
|---|---|---|
| La API respondía 500 en cada login. | Las validaciones (`[Required]`) del `record LoginRequest` estaban en las propiedades; ASP.NET Core exige ponerlas en los parámetros del constructor. | Se movieron al constructor del record. Hay una prueba de integración que lo cubre. |
| La página "No autorizado" fallaría al abrirse. | Se llamaba a `inject()` dentro de un `computed`, fuera del contexto de inyección. | Se inyecta el servicio en un campo del componente. |
| Tras una contraseña incorrecta aparecía también "Escribe tu contraseña." | Al limpiar la contraseña el formulario seguía marcado como enviado. | Se reinicia el estado de envío al mostrar la alerta. |
| Con la API caída, el mensaje decía "El servidor tuvo un problema". | El proxy o IIS responden 502/503/504, no 0. | Esos códigos muestran "No hay conexión con el servidor" (D-24). |
| Al generar el hash, la salida incluía un mensaje de `launchSettings`. | `dotnet run` imprime el perfil de arranque. | Usar `dotnet run --no-launch-profile -- hash "<contraseña>"`. |
| Aviso de vulnerabilidad alta en `Microsoft.Bcl.Cryptography` 10.0.2. | Dependencia indirecta del paquete JWT. | Se fijó la versión 10.0.16. |
