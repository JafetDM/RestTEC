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
| D-13 | 2026-12-18 | ~~Bootstrap se carga como **CSS compilado** (`bootstrap.min.css`)~~ **Reemplazada por D-34.** Se mantiene: sin el JS de Bootstrap. | Su JS excedía el presupuesto de 500 kB. Los componentes interactivos se hacen con Angular. |
| D-14 | 2026-12-18 | `apiBaseUrl` = `/api` en desarrollo y producción. En desarrollo, `ng serve` reenvía `/api` a la API en `http://localhost:5081` (`web/proxy.conf.json`). | Sin CORS ni URLs distintas por entorno; en producción web y API se sirven desde el mismo IIS. |
| D-15 | 2026-12-18 | Contrato provisional de login (ver sección 6). La web depende de la abstracción `AuthApi`; `HttpAuthApi` es la implementación real. | Permite avanzar el front sin la API y sustituir la implementación en pruebas. |
| D-16 | 2026-12-18 | Identidad visual: paleta "cocina tica" (culantro `#1E4D3B`, culantro oscuro `#143528`, maduro `#F2B33D`, chile `#B93A2E`, papel `#FFFFFF`, fondo `#E8EEEA`, tinta `#1A2420`) y tipografía **Bricolage Grotesque** autoalojada (`@fontsource-variable`). El formulario de login tiene forma de comanda de cocina. | Identidad propia del dominio (restaurantes en Costa Rica). La fuente se instala localmente porque en el Sprint 2 la app corre en red local sin depender de internet. |
| D-17 | 2026-12-18 | Los tokens de diseño se definen como variables CSS (`--rt-*`) en `src/styles.scss` y se mapean a las variables `--bs-*` de Bootstrap. | Un solo lugar para cambiar colores y fuente en toda la web. |
| D-18 | 2026-12-18 | Mientras no hay BD, la API usa **un único usuario de prueba** definido en `appsettings.Development.json` (sección `UsuariosPrueba`) detrás de `IEmpleadoRepository` (implementación `EmpleadoRepositoryEnMemoria`). **Reemplazada por D-77 (US02):** los usuarios están en la BD. | Permite probar el login real sin BD. Migrar a SQL Server = nueva implementación del repositorio + cambiar una línea en `Program.cs` (ver sección 7). |
| D-19 | 2026-12-18 | Contraseñas guardadas como hash **PBKDF2-HMAC-SHA256, 600 000 iteraciones, sal aleatoria de 16 bytes**, formato `PBKDF2-SHA256$iteraciones$sal$hash`; verificación en tiempo constante. | Requisito del enunciado (pwd encriptado). Recomendación OWASP. El formato es autodescriptivo y se copia tal cual a la columna `ContrasenaHash` de la BD. |
| D-20 | 2026-12-18 | La API emite un **JWT** (HMAC-SHA256, 8 h) con id, correo, nombre, rol y restaurante. La web lo guarda en `sessionStorage` y lo envía con un interceptor. | Las vistas futuras usarán `[Authorize(Roles = ...)]` en la API. `sessionStorage` se borra al cerrar la pestaña. |
| D-21 | 2026-12-18 | La clave de firma JWT **no está en el repo**: en desarrollo se genera aleatoria al arrancar; en producción es obligatoria vía variable de entorno `Jwt__Clave`. | Regla de `AGENTS.md`: secretos fuera del repositorio. |
| D-22 | 2026-12-18 | Login limitado a **10 intentos por minuto por IP** (HTTP 429). Si el correo no existe se verifica contra un hash ficticio. | Mitiga fuerza bruta y evita revelar qué correos existen. |
| D-23 | 2026-12-18 | Navegación por rol: guards `autenticadoGuard` (sin sesión → `/login?returnUrl=…`), `rolGuard` (rol incorrecto → `/no-autorizado`) e `invitadoGuard` (con sesión, `/login` → inicio del rol). Rutas: `/administracion` (DUENO), `/restaurante` (ADMIN), `/cocina` (CHEF). | Implementa D-09. Si la API responde 401 a una petición autenticada, el interceptor cierra la sesión. |
| D-24 | 2026-12-18 | Los errores HTTP 502, 503 y 504 en el login se muestran como "No hay conexión con el servidor". | Con la API caída, IIS o el proxy de desarrollo responden 502/503/504; "el servidor tuvo un problema" confundía al usuario. |
| D-25 | 2026-12-18 | La configuración de JWT y del límite de intentos se lee mediante el patrón de opciones (al usarse), no antes de construir la app. El límite es configurable con `RateLimit:LoginPorMinuto` (10 por defecto). | Permite que las pruebas de integración inyecten su propia configuración y evita leer valores sin validar. |
| D-26 | 2026-12-18 | Se adopta el modelo conceptual `docu/Modelo conceptual RestTEC v3.drawio` (reemplaza a `v3_copy`). Resumen de cambios en la sección 9. | Ajustes de diseño del equipo: ubicaciones como catálogos, feedback por plato y nuevos atributos derivados. |
| D-27 | 2026-12-18 | La sección de platos del administrador de restaurante vive en `features/restaurante/platos/`, con ruta hermana `restaurante/platos` y una navegación propia de la sección (`features/restaurante/nav-restaurante`), sin tocar el Shell compartido ni la vista de pedidos (US07). | Evita conflictos con el trabajo de otros integrantes en la misma vista. |
| D-28 | 2026-12-18 | `PlatosApi` sigue el mismo patrón que `AuthApi` y `PedidosApi`: abstracción con `PlatosApiPrueba` (datos en memoria) registrada con `useFactory`. La regla "los 6 predeterminados no se eliminan" se valida en la vista **y** en la API de prueba. | En el Sprint 2 solo se cambia la implementación por la que llama a la API C# .NET; la API real también deberá validar la regla. |
| D-29 | 2026-12-18 | Los platos predeterminados **se pueden editar**, pero **su nombre no se puede cambiar** (campo bloqueado en el formulario y validado en `PlatosApiPrueba`). | El enunciado solo prohíbe eliminarlos; cambiarles el nombre equivaldría a quitarlos del menú. **Confirmado por el equipo (2026-12-23):** cambiarle el nombre equivaldría a eliminarlo. |
| D-30 | 2026-12-18 | Crear y editar un plato usan el mismo formulario (`/restaurante/platos/nuevo` y `/restaurante/platos/:idPlato/editar`). Reglas: nombre único (sin importar tildes ni mayúsculas), calorías enteras de 0 a 5000, tiempo entero de 1 a 240 min, al menos una categoría y un ingrediente. Se validan en el formulario **y** en la API de prueba. | Participación total de PLATO en PERTENECE y CONTIENE; los límites numéricos evitan datos absurdos. La API C# .NET deberá aplicar las mismas reglas. |
| D-31 | 2026-12-18 | **Revisada (2026-12-18, a pedido de Jafet):** los platos predeterminados **se pueden quitar del menú** de un restaurante (relación OFRECE) y volver a agregarse, pero **no se pueden eliminar del catálogo de platos** (entidad PLATO). Al quitarlos no vuelven solos al menú. ~~Antes: siempre estaban en el menú y no se podían quitar.~~ | Cada restaurante decide qué ofrece; el catálogo general conserva siempre los 6 platos. Se valida en la web (vista y API de prueba); en el Sprint 2 la BD lo refuerza con un trigger (sección 11). **Confirmado por el profesor (2026-12-18):** el "menú" del que el enunciado dice que esos platos "NO pueden ser eliminados" es el catálogo general de platos, no el menú de cada restaurante. |
| D-32 | 2026-12-18 | El menú (relación OFRECE) tiene su propia abstracción `MenuApi` en `features/restaurante/menu/`. La implementación de prueba usa `PlatosApi` como catálogo, así los platos creados en el formulario quedan disponibles para el menú. El restaurante no se envía desde la web: lo determina la sesión (en el Sprint 2, el token). | Regla de seguridad de `AGENTS.md`: un administrador solo opera sobre su restaurante. |
| D-33 | 2026-12-18 | Costo y precio en **colones enteros**: costo de ₡0 a ₡1 000 000 y precio de ₡1 a ₡1 000 000. Se permite un precio menor que el costo, pero la ganancia (precio − costo) se muestra en rojo. | Puede haber promociones; la ganancia es la base del reporte "Top 10 platos con más ganancia". |
| D-34 | 2026-12-18 | **Bootstrap parcial**: se compila desde su SCSS solo con los componentes y utilidades que usan las vistas (`web/src/styles/bootstrap.scss`). Los avisos de deprecación de Sass de Bootstrap se silencian en `angular.json`. Reemplaza a D-13. Detalle y cómo agregar clases en la sección 10. | El paquete inicial pasaba el presupuesto (505 kB) y 234 kB eran CSS de Bootstrap que casi no se usaba. Con el parcial baja a 354 kB sin ningún cambio visual. |
| D-35 | 2026-12-18 | Presupuesto del paquete inicial: **aviso a 450 kB, error a 600 kB** (antes 500 kB / 1 MB). Toda vista nueva se carga **bajo demanda** (`loadComponent` en `app.routes.ts`), nunca con import directo en el paquete inicial. | El aviso deja ~100 kB de margen y vuelve a servir de alarma; el error frena un crecimiento accidental grande (p. ej. una librería pesada importada en `main`). |
| D-36 | 2026-12-18 | Los pedidos de la Vista Administrador de Restaurante se obtienen por la abstracción `PedidosApi`. En el Sprint 1 la implementación `PedidosApiPrueba` devuelve datos de prueba en memoria. Se registra con `providedIn: 'root'` en `pedidos-api.ts`, no en `app.config.ts`. | Mismo patrón que `AuthApi` (D-15). Así los datos de prueba quedan en el chunk de la vista y no aumentan el paquete inicial (presupuesto del paquete inicial, D-35). En el Sprint 2 se cambia la implementación por la que llama a la API. |
| D-37 | 2026-12-18 | Estados de pedido en código: `NO_REALIZADO`, `EN_PREPARACION`, `LISTO`, `ENTREGADO`. En pantalla: Pendiente, En preparación, Listo, Entregado. | Mismo criterio que los roles (D-08), sin tildes en los códigos. |
| D-38 | 2026-12-18 | Un pedido es **activo** mientras tenga platos sin facturar. La lista se ordena por `Fecha_hora` ascendente y, si dos pedidos empatan, por `Id_pedido`. | Requisito del enunciado: pedidos activos ordenados del primero al último solicitado. |
| D-39 | 2026-12-18 | La hora y los montos se formatean con funciones propias (`horaPedido`, `formatoColones`) en lugar de `DatePipe`. | `DatePipe` subía el paquete inicial de 486 kB a 508 kB y superaba el presupuesto de entonces (500 kB, antes de D-34 y D-35). |
| D-40 | 2026-12-18 | Solo se pueden facturar pedidos en estado **Entregado**. La lista de pedidos muestra el botón Facturar únicamente en esos pedidos. | El enunciado dice que se factura "una vez el cliente haya terminado de consumir". Si el equipo decide otra regla, se cambia en `validarSeleccion` (`pedidos-api.ts`) y en la lista. |
| D-41 | 2026-12-18 | La facturación parcial se maneja por **unidades**: de cada plato se eligen cuántas unidades entran en la factura (entre 0 y lo pendiente). Lo facturado se acumula en `cantidadFacturada` y un pedido deja de estar activo cuando ya no tiene unidades pendientes. | Permite dividir la cuenta de una mesa (por ejemplo, 2 de 4 cafés). Las reglas están en `validarSeleccion` y la API del Sprint 2 debe validar lo mismo. |
| D-42 | 2026-12-18 | La factura se ve en `/restaurante/facturas/:idFactura` con forma de tiquete e incluye el encabezado del restaurante, consecutivo, fecha, hora, pedido, mesa, cliente, platos con su subtotal y el monto total. Se imprime con el botón Imprimir; las reglas `@media print` de `styles.scss` ocultan la barra superior y los botones (clase `no-imprimir`). | El enunciado pide que la factura muestre fecha, hora, platos incluidos, monto total y consecutivo por restaurante. Se agregan restaurante, mesa y cliente porque una factura real los lleva. |
| D-43 | 2026-12-18 | Los datos de prueba incluyen la factura N.º 57 del pedido 1038, que cuadra con lo que ese pedido ya tenía facturado (2 ollas de carne y 2 cafés). | Que los datos de prueba sean coherentes entre sí: lo facturado de un pedido siempre corresponde a facturas existentes. |
| D-44 | 2026-12-18 | Los datos de prueba de la vista del restaurante viven en `pedidos/datos-prueba.ts`, separados de la lógica. Los precios salen de un único `MENU_PRUEBA` (como la relación OFRECE) y `datos-prueba.spec.ts` verifica que sigan siendo coherentes. | Que un mismo plato nunca tenga dos precios, que el estado de cada pedido corresponda a sus platos y que lo facturado cuadre con las facturas. Si alguien cambia los datos y rompe algo, la prueba lo avisa. |
| D-45 | 2026-12-19 | Los 4 reportes gerenciales viven en `features/restaurante/reportes/` (ruta lazy `/restaurante/reportes`, `rolGuard('ADMIN')`, pestaña **Reportes** en `nav-restaurante`) detrás de la abstracción `ReportesApi` (`ReportesApiPrueba` registrada con `providedIn: 'root'` en `reportes-api.ts`). | Mismo patrón que `PlatosApi` (D-28) y `PedidosApi` (D-36): mantiene los datos fuera del paquete inicial y en el Sprint 2 solo se reemplaza por `HttpReportesApi` sin tocar la vista ni el generador de PDF. |
| D-46 | 2026-12-19 | Generación de PDF en el navegador con `jspdf` + `jspdf-autotable` cargados de forma diferida (`await import(...)`) en `GeneradorPdfService`. Se agregan las dependencias internas opcionales de `jspdf` (`canvg`, `core-js`, `html2canvas`, `raf`, `rgbcolor`) a `allowedCommonJsDependencies` en `angular.json`. | Mantiene el paquete inicial en 355 kB (sin avisos de presupuesto, D-35), funciona 100 % offline en red local (IIS, Sprint 2) y evita dependencias nativas en el servidor al desplegar en Azure (Sprint 3). |
| D-47 | 2026-12-19 | Los montos dentro del PDF se formatean como `CRC 42,000` (`formatoColonesPdf`), mientras que en pantalla se mantiene `₡` (`formatoColones`). | La fuente Helvetica estándar de `jspdf` no incluye el glifo `₡` ni los espacios finos de `Intl.NumberFormat('es-CR')`; usar ASCII evita caracteres corruptos en los visores de PDF. |
| D-48 | 2026-12-19 | Móvil en `mobile/`, con Expo SDK 58, React Native 0.88.2 y TypeScript en modo estricto. | Facilita pruebas en el emulador Android y permite compilar una APK con el SDK local. |
| D-49 | 2026-12-19 | Registro móvil con formulario controlado por React, listas dependientes de provincia, cantón y distrito y catálogo de ubicaciones de prueba. | Permite validar la interacción requerida en el Sprint 1. El catálogo completo y la creación de la cuenta se conectarán al API en el Sprint 2. |
| D-50 | 2026-12-19 | Login y registro móvil comparten paleta y tipografía Bricolage Grotesque de la web. El login adopta la tarjeta con forma de comanda y la fuente se incluye localmente mediante Expo Font. | Identidad visual coherente en ambos canales y disponibilidad de la fuente sin conexiones externas. |
| D-51 | 2026-12-19 | Alta y edición del cliente comparten el formulario. Las cuentas ficticias y la sesión se mantienen en memoria durante el Sprint 1, con cédula como identificador estable, correo único y contraseña representada por una huella SHA-256 con sal para las pruebas. | Permite demostrar alta, acceso, edición y eliminación integrados. El API aplicará la autenticación real con PBKDF2 en el Sprint 2. |
| D-52 | 2026-12-18 | Los pedidos de la Vista Chef se obtienen por la abstracción `CocinaApi` (`features/cocina/cocina-api.ts`), con `CocinaApiPrueba` y datos de prueba en memoria. Se registra con `providedIn: 'root'` y `useFactory`. | Mismo patrón que `PedidosApi` (D-36). En el Sprint 2 se cambia la implementación por la que llama a la API C# .NET. |
| D-53 | 2026-12-18 | Para la cocina, un pedido es **activo** mientras no se haya entregado (Pendiente, En preparación o Listo). | La cocina deja de ocuparse del pedido cuando se entrega; la facturación (D-38) sigue su propio criterio. |
| D-54 | 2026-12-18 | La vista agrupa los pedidos así: **Sin asignar** y **Mis pedidos** siempre aparecen (aunque estén vacíos), y después un grupo por cada otro chef con pedidos, ordenados por nombre. Dentro de cada grupo, del primero al último solicitado. "Mis pedidos" se decide con el `idEmpleado` de la sesión. | Requisito del enunciado ("agruparse por chef y los que aún no han sido asignados"). Los dos primeros grupos son los que el chef usa para trabajar, por eso van arriba. |
| D-55 | 2026-12-18 | `ordenarPorAntiguedad` (`restaurante/pedidos/pedidos.utils.ts`) es genérica y la usan la vista del restaurante y la de cocina. | Un solo criterio de orden para todos los pedidos. |
| D-56 | 2026-12-19 | **Tomar un pedido** (AB#88): solo se pueden tomar pedidos activos **sin chef**. Al tomarlo se asigna al chef de la sesión (relación PREPARA) y pasa a **En preparación**. El chef no se envía desde la web: lo determina la sesión (en el Sprint 2, el token). Si otro chef lo tomó primero, la API responde con un error que dice quién lo tiene y la vista recarga la lista. Mientras se toma un pedido, todos los botones "Tomar pedido" se bloquean. | Evita que dos chefs preparen el mismo pedido y que un doble clic mande dos solicitudes. La API C# .NET deberá hacer la asignación con una condición `WHERE Id_chef IS NULL` (o equivalente) para que la regla se cumpla aunque dos chefs tomen el pedido al mismo tiempo. |
| D-57 | 2026-12-19 | **Control de tiempos por plato** (AB#89): en "Mis pedidos" cada plato muestra el tiempo restante, una barra con el porcentaje del tiempo estimado que ya pasó y la hora estimada de fin, calculada con la fórmula del modelo (`Hora_estimada_fin = PEDIDO.Fecha_hora + INCLUYE.Tiempo_estimado`). **Nota (D-66):** el modelo cambió a `Hora_estimada_fin = PEDIDO.Inicio_ocupacion + INCLUYE.Tiempo_estimado`. Con los datos de prueba actuales (sin reservas) da lo mismo, porque en modalidad Ahora `Inicio_ocupacion = Fecha_hora`; al conectar la vista Chef con la API hay que usar `Inicio_ocupacion` en `cocina.utils.ts` para que los pedidos con reserva muestren la hora correcta. Los tiempos se actualizan solos cada 30 s. Al cumplirse el tiempo, el plato queda en rojo "esperando que confirmes", y el chef lo marca con el botón **Listo** (también puede hacerlo antes si terminó). Cuando todos los platos del pedido están listos, el pedido pasa a **Listo**. Solo el chef asignado puede confirmar platos. | El enunciado pide "tiempo transcurrido versus tiempo estimado" y que al completarse el tiempo el sistema espere la confirmación del chef. Como el tiempo cuenta desde que se generó el pedido (fórmula del modelo), un pedido que se toma tarde puede aparecer con tiempos ya cumplidos; es lo esperado porque el tiempo estimado ya considera la carga del chef. |
| D-58 | 2026-12-19 | Los datos de prueba de la cocina (`cocina/datos-prueba.ts`) **se arman a partir de los del administrador** (`restaurante/pedidos/datos-prueba.ts`): son los mismos pedidos sin entregar, con las mismas horas, mesas, chefs y platos. Solo se agrega el tiempo estimado de cada plato (`TIEMPO_ESTIMADO_PRUEBA`, el tiempo base del plato). Se movieron las horas de los pedidos #1042, #1043 y #1044 (38, 30 y 22 minutos antes de abrir la página) para que el control de tiempos muestre todos sus casos, sin cambiar el orden de la lista. `cocina/datos-prueba.spec.ts` verifica que todo cuadre. | Que las dos vistas cuenten siempre la misma historia y que un cambio en un lado no las desalinee. En el Sprint 2 el tiempo estimado lo calcula la API según los ingredientes del plato y los pedidos que ya tiene el chef. |
| D-59 | 2026-12-20 | Catálogo compartido de ubicaciones de Costa Rica (`PROVINCIAS_CR`, `CANTONES_CR`, `DISTRITOS_CR` y filtrado en cascada) en `web/src/app/core/ubicaciones/`. | Requisito del enunciado (provincia/cantón/distrito desde lista, nunca texto libre). Al vivir en `core/ubicaciones/` lo reutilizan Restaurantes (US04) y Empleados (US05). |
| D-60 | 2026-12-20 | La gestión de restaurantes y mesas (rol `DUENO`, US04) vive detrás de la abstracción `RestaurantesApi` (`RestaurantesApiPrueba` registrada con `providedIn: 'root'` en `features/administracion/restaurantes/restaurantes-api.ts`) con navegación propia (`NavAdministracion`). Rutas lazy: `/administracion`, `/administracion/restaurantes/nuevo`, `/administracion/restaurantes/:idRestaurante/editar`, `/administracion/mesas` y `/administracion/restaurantes/:idRestaurante/mesas`. | Mismo patrón desacoplado que `PlatosApi` (D-28), `PedidosApi` (D-36) y `ReportesApi` (D-45). En el Sprint 2 solo se reemplaza la implementación por la que llama a la API C# .NET. |
| D-61 | 2026-12-20 | Reglas de negocio en restaurantes y mesas (validadas en la vista y en `RestaurantesApiPrueba`; la API del Sprint 2 debe replicarlas): relación `GERENCIA` 1:1 (solo `ADMIN` disponibles + el actual al editar), al menos un teléfono válido y sin duplicados, número de mesa único por restaurante, suma de capacidades de mesas ≤ capacidad del restaurante, y bloqueo al eliminar mesas ocupadas o restaurantes con mesas ocupadas. | Mantiene coherencia con el modelo conceptual v3 (`GERENCIA` 1:1, `MESA` débil con `Ocupado` derivado) y evita inconsistencias sobre pedidos activos. |
| D-62 | 2026-12-20 | La gestión de empleados y su asignación a restaurantes (rol `DUENO`, US05) vive detrás de la abstracción `EmpleadosApi` (`EmpleadosApiPrueba` en `features/administracion/empleados/empleados-api.ts`, `providedIn: 'root'`) con rutas lazy `/administracion/empleados`, `/administracion/empleados/nuevo`, `/administracion/empleados/:idEmpleado/editar` y `/administracion/asignacion`, integradas en `NavAdministracion`. | Mismo patrón desacoplado que `RestaurantesApi` (D-60); en el Sprint 2 solo se reemplaza por `HttpEmpleadosApi` sin cambiar las vistas. |
| D-63 | 2026-12-20 | Reglas de negocio de empleados y asignación `TRABAJA_EN` (validadas en vista y `EmpleadosApiPrueba`, a replicar en API Sprint 2): contraseña obligatoria al crear (≥ 8 caracteres) y opcional al editar (nunca devuelta ni mostrada), correo único normalizado, edad ≥ 18 años, residencia desde `core/ubicaciones/`, ≥ 1 teléfono válido sin duplicados, bloqueo al eliminar al único `DUENO`, y asignación `N:1` exclusiva para `ADMIN` y `CHEF`. | Cumple el enunciado y el modelo v3 sin exponer credenciales ni dejar el sistema sin administrador general. |
| D-64 | 2026-12-22 | Se adopta el modelo conceptual `docu/Modelo conceptual RestTEC v4.drawio` (reemplaza a v3). Cambios en la sección 9. | Corrige errores detectados en la revisión: jerarquía de catálogos, feedback sin pedido, notas de atributos derivados y nombres de relaciones. |
| D-65 | 2026-12-22 | Modelo relacional **v2** (`docu/Modelo relacional RestTEC v2.drawio`) generado desde el conceptual v4 con el mapeo ER de Elmasri y Navathe: 25 tablas (23 en SQL Server, FEEDBACK y RECIBE en MongoDB) y 32 llaves foráneas. Detalle en la sección 9. | Debe ser equivalente al modelo conceptual; es la base de los scripts de SQL Server y PostgreSQL. |
| D-66 | 2026-12-23 | Cobertura del enunciado en el modelo v4 / relacional v2: precio y costo congelados en INCLUYE, periodo de ocupación del pedido (Modalidad, Inicio_ocupacion; fin = inicio + 2 h), EVALÚA 1:N, ESCRIBE (cliente autor del feedback), `PEDIDO.Observaciones`, regla de carga del chef y restricciones de integridad. Detalle en la sección 9. | Revisión de `docu/Proyecto2026.pdf` contra el modelo y contra lo ya implementado en la app móvil. |
| D-67 | 2026-12-23 | Nombres unificados en los diagramas: UBICACIÓN–DISTRITO se llama **ESTÁ_EN** (TIENE queda solo para RESTAURANTE–MESA); EMPLEADO usa `Nombre_completo` como CLIENTE; FACTURA y FEEDBACK usan `Fecha_hora` (un solo valor) como PEDIDO; UBICACIÓN y CANTÓN con tilde en el conceptual (el relacional sigue sin tildes); `RESTAURANTE.Capacidad` es almacenada, con Σ capacidad de mesas ≤ capacidad del restaurante. | Nombres únicos y consistentes para el mapeo y la defensa; `Fecha_hora` coincide con el código (`fechaHora` en la web y el móvil); la regla de capacidad ya la valida la vista de restaurantes (US04). |
| D-68 | 2026-12-23 | Despliegue en **IIS** con un solo sitio: la API sirve la web Angular compilada (`wwwroot`) en `/` y responde en `/api`; una ruta `/api` desconocida da 404 y cualquier otra ruta carga `index.html` (router de Angular). La carpeta se genera con `node scripts/publicar.mjs`, que crea `appsettings.Production.json` con una clave JWT aleatoria y los usuarios de prueba (solo hashes), fuera del repositorio. Guía: `docu/DESPLIEGUE-IIS.md`. | El enunciado exige IIS en el Sprint 2 y el profesor solo debe abrir un link en la red local. Un solo sitio evita CORS y configurar URLs (D-14). El script es Node para funcionar igual en Mac y Windows. |
| D-69 | 2026-12-23 | **Ejecutable de doble clic** para la defensa: `node scripts/publicar.mjs --ejecutable [win-x64 osx-arm64 …]` genera `publish/RestTEC-<plataforma>/` con la API autocontenida (sin instalar .NET), la web en `wwwroot` y un iniciador (`Iniciar RestTEC.bat` / `.command`) que arranca en el puerto 8080, abre el navegador y muestra el link de la red local. | El profesor solo debe abrir un link en la misma red Wi-Fi; el equipo levanta todo con un doble clic, sin VS Code ni terminales. Reutiliza la publicación de IIS (D-68). |
| D-70 | 2026-12-24 | **Reservas por franja horaria** (reemplaza la regla fija de 2 h de D-66): `Fin_ocupacion = Inicio_ocupacion + duración de la franja` (almuerzo de 11:00 a 15:00: 75 min; cena de viernes y sábado desde las 18:00: 120 min; resto: 90 min), y **se guarda** al crear el pedido. Margen de limpieza de 15 min entre pedidos de una mesa (no se guarda; se suma al validar traslapes). El 20 % de las mesas de cada franja (redondeado hacia abajo) no se puede reservar y queda para la modalidad Ahora. Franjas, margen y porcentaje van en la configuración de la API. La confirmación al cliente muestra "Tu mesa está reservada de HH:MM a HH:MM". En el conceptual v4, `Fin_ocupacion` deja de ser derivado; en el relacional v2 es una columna. | Turnos más realistas (almuerzo corto, cena larga), tiempo para limpiar la mesa y mesas libres para clientes sin reserva o que se quedan más tiempo. `Fin_ocupacion` ya no se puede recalcular si cambian las franjas, por eso se guarda (mismo criterio que `Tiempo_estimado`). Un cliente que se queda más tiempo no se modela: lo cubren el margen y las mesas libres (problema conocido). |
| D-71 | 2026-12-24 | **Acceso a datos combinado (Sprint 2):** el esquema, las restricciones, los datos iniciales y los triggers se escriben **en SQL a mano** (scripts en el repo, fuente de verdad); los reportes Top 10 y las consultas complejas son **vistas SQL** que la API solo lee; el CRUD simple usa **EF Core** (base de datos primero: EF Core mapea las tablas existentes, sin migraciones automáticas). El feedback usa **`MongoDB.Driver`** (EF Core no se usa con MongoDB). Reparto en Azure: Jafet US01, US02, US03, US04, US11; Mathias US05, US06, US07; Saddy US09, US10; Emanuel US08, US12, US13. | Curso de Bases de Datos: cada integrante escribe SQL real (DDL, triggers, JOIN y GROUP BY) y lo puede defender, sin gastar el sprint en CRUD repetitivo. EF Core facilita pasar a PostgreSQL en el Sprint 3 (cambiar el proveedor a Npgsql); las vistas y triggers se traducen a mano. |
| D-72 | 2026-12-24 | **Esquema de SQL Server (US01, `db/sqlserver/`):** (1) `Rol`, `Estado` y `Modalidad` guardan los mismos códigos que la web, el móvil y la API (`DUENO`/`ADMIN`/`CHEF`; `NO_REALIZADO`/`EN_PREPARACION`/`LISTO`/`ENTREGADO`; `AHORA`/`RESERVA`), validados con `CHECK`; (2) `PLATO.Nombre` es único; (3) pueden quedar vacíos `Nombre2`, `Apellido2`, `PLATO.Descripcion`, `PEDIDO.Observaciones` y `PEDIDO.Id_chef`; (4) `CLIENTE.Cedula` solo dígitos, mínimo 9; (5) las fechas no usan la hora del servidor como valor por defecto (el contenedor está en UTC): la API envía la hora. La FK circular EMPLEADO↔RESTAURANTE se resuelve creando EMPLEADO sin su FK y agregándola con `ALTER TABLE` después de crear RESTAURANTE. Toda restricción tiene nombre (`PK_`, `FK_`, `UQ_`, `CK_`, `DF_`, `IX_`) para que la API traduzca los errores. | Un solo vocabulario en todas las capas evita traducir valores. Los predeterminados se identifican por nombre. Las restricciones con nombre permiten respuestas 409 con mensajes claros. |
| D-73 | 2026-12-26 | **Reportes: vendido = facturado.** Los reportes Top 10 de platos más vendidos y con más ganancia cuentan lo **facturado** (DETALLA), no lo pedido (INCLUYE), con los precios y costos congelados de cada pedido (`INCLUYE.Precio_unitario` y `Costo_unitario`); el precio y el costo que muestra el reporte son el promedio ponderado de esas ventas. "Top 10 clientes con más órdenes" cuenta **pedidos** (cada pedido una vez, aunque se divida en varias facturas) y el monto gastado sale de sus facturas. Empates: se ordena por nombre (o cédula). Implementado en `db/sqlserver/04-vistas.sql` (`VW_REPORTE_*`, columna `Posicion` por restaurante); el Top 10 de feedback lo calcula la API desde MongoDB. | "Vendido" y "ganancia" son términos de dinero: un plato pedido y no cobrado no es venta. Así los ingresos del reporte cuadran con la suma de `Monto_total` de las facturas. Riesgo: sin facturas los reportes salen vacíos; los datos de prueba (`05`) traen pedidos facturados, completos y parciales. |
| D-74 | 2026-12-28 | **Colección FEEDBACK en MongoDB (US01, `db/mongodb/`):** un documento por FEEDBACK con los nombres del modelo relacional (`Id_pedido`, `Cedula_cliente`, `Fecha_hora`, `Calificacion`, `Comentario`); `_id` es el `Id_feedback` (ObjectId). RECIBE va **dentro** del documento como el arreglo `Platos` (ids de plato), no como otra colección. MongoDB valida con `$jsonSchema` (campos obligatorios, tipos, `Calificacion` entera de 1 a 5, al menos un plato, sin repetidos, sin campos fuera del modelo) y con el índice único multiclave `UQ_FEEDBACK_Pedido_Plato` sobre `{Id_pedido, Platos}`, que impide calificar dos veces el mismo plato de un pedido. `Fecha_hora` es un `Date` de MongoDB, es decir un instante en UTC (la API lo convierte a la hora de Costa Rica). No se copia el restaurante en el documento: para el Top 10 de un restaurante, la API obtiene de SQL Server los pedidos de ese restaurante y filtra con `$in` (consulta de referencia en `db/mongodb/pruebas/pruebas-feedback.js`). | RECIBE son pocos platos que siempre se leen con su feedback: embeberlos es el diseño natural de MongoDB y evita un join. El índice multiclave hace cumplir en la BD la regla "cada plato una sola vez" aunque haya varios feedback del mismo pedido. Lo que cruza bases de datos (pedido ENTREGADO, cliente del pedido, platos en INCLUYE) lo valida la API. US10 y US08 parten de esta forma; si se cambia, actualizar los scripts y las pruebas. |
| D-75 | 2026-12-28 | **Conexión de la API a las BD (US02, AB#122):** `Datos/RegistroBaseDatos.cs` registra todo el acceso a datos en un solo lugar: `RestTecDbContext` (EF Core, sin migraciones; las entidades se escriben a mano y se agregan por User Story), un único `IMongoClient` para toda la API y la ruta pública **`GET /api/salud`** (200 o 503 con el estado de `principal` y `mongodb`, sin detalles internos). Las cadenas van en la sección estándar `ConnectionStrings` (`RestTEC` y `MongoDB`); si falta alguna, la API **no arranca** y dice cuál. `BaseDatos:Proveedor` elige el motor (hoy solo `SqlServer`). Paquetes en la rama 10.0 (EF Core 11 exige .NET 11). No se activa `EnableRetryOnFailure` de EF Core. | Un solo lugar conoce el motor: en el Sprint 3 se agrega `UseNpgsql` ahí y el resto de la API no cambia. `/api/salud` permite revisar en segundos una instalación en IIS o Azure. `ConnectionStrings` es la sección que leen IIS y Azure (variable `ConnectionStrings__RestTEC`). Los reintentos automáticos chocan con las transacciones manuales que necesita el consecutivo de factura (US07). |
| D-76 | 2026-12-28 | **Entidades de EF Core escritas a mano (US02, AB#123), en `api/RestTEC.Api/Datos/Entidades/`.** (1) Una clase por tabla, con `[Table]` y `[Column]` para que cada propiedad muestre su tabla y su columna; en C# los nombres van sin guion bajo (`Id_empleado` → `IdEmpleado`). En `RestTecDbContext.OnModelCreating` va solo lo que no cabe en atributos: llaves compuestas, relaciones, el enum `Rol` guardado como texto y `HasTrigger`. (2) Las clases llevan el sufijo `Entidad` cuando existe otra clase con el mismo nombre en la API (`EmpleadoEntidad` frente a `Dominio.Empleado`); las entidades nunca se devuelven por la API (traen el hash), siempre un DTO. (3) Se mapean solo las tablas que necesita cada User Story; hoy: PROVINCIA, CANTON, DISTRITO, EMPLEADO, TELEFONO_EMPLEADO, CLIENTE y TELEFONO_CLIENTE. (4) La hora que se guarda sale siempre de `IReloj` (`RelojCostaRica`: UTC−6, sin fracciones de segundo), nunca de `DateTime.Now`. (5) `EsquemaBdTests` compara el modelo con la BD real: cada tabla y columna existe con la misma nulabilidad, y cada tabla con triggers los declara con `HasTrigger`. Las pruebas de BD (`[FactBd]`) se saltan si la BD de Docker no responde. | Escribir las clases a mano permite documentarlas y explicarlas en la defensa. El riesgo, un nombre mal escrito, lo cubre la prueba de esquema: falla en `dotnet test` y no como excepción en la defensa. `DateTime.Now` depende de la zona del servidor (en Azure es UTC). |
| D-77 | 2026-12-28 | **Inicio de sesión contra la BD (US02, AB#124).** (1) Dos rutas: `POST /api/auth/login` (web, tabla EMPLEADO) y `POST /api/auth/login-cliente` (móvil, tabla CLIENTE), con el mismo cuerpo `{correo, contrasena}` y el mismo límite de intentos. (2) Si la cuenta existe en la **otra** tabla y la contraseña es correcta, responde **403** (un cliente en la web, un empleado en el móvil); en cualquier otro caso, **401** con el mismo mensaje. La contraseña se verifica **una sola vez** por intento (contra un hash ficticio si el correo no existe). (3) El token del cliente lleva `sub` = cédula y rol `CLIENTE` (constante `Roles.Cliente`; no está en el enum `Rol`, que refleja la columna EMPLEADO.Rol). (4) El nombre de la sesión se arma con `NombreCompleto.Unir` (Nombre1 Nombre2 Apellido1 Apellido2, sin las partes vacías). (5) Se eliminan `UsuariosPrueba`, `EmpleadoRepositoryEnMemoria` y `UsuarioPruebaOptions`; las pruebas sin BD usan repositorios en memoria (`ApiFactory`). (6) La contraseña de los usuarios de prueba de la BD se configura con `HASH_PRUEBA` en el `.env` (§7). **Error corregido:** `bd.mjs` pasaba el hash con `sqlcmd -v`, que corta el valor en el primer `=`; todos los hashes quedaban recortados (43 de 90 caracteres) y nadie podía entrar. Ahora va como variable de entorno, y `Todo_usuario_tiene_el_hash_completo` lo revisa. | Un 403 solo con la contraseña correcta permite decirle a la persona que se equivocó de app sin revelar a un atacante qué correos existen; verificar siempre una vez iguala los tiempos de respuesta. La identidad del cliente sale del token firmado (cédula en `sub`), base de US11 (un cliente nunca ve pedidos ajenos). |
| D-78 | 2026-12-29 | **Manejo global de errores (US02, AB#125), carpeta `api/RestTEC.Api/Errores/`.** Todo error responde **ProblemDetails** (`application/problem+json`) con `title` en español, `status`, `codigo` y `traceId`, nunca con el texto de la excepción ni la pila (§6). `ManejadorExcepciones` (un `IExceptionHandler`) traduce, en orden: (1) errores de la BD principal con `ITraductorErroresBd`; (2) `DbUpdateConcurrencyException` → 409; (3) BD sin responder (SQL Server o MongoDB) → 503; (4) cualquier otro → 500 genérico. `TraductorErroresSqlServer` es la **única** parte que depende del motor: THROW de trigger (50001–50099) → 409 con el mensaje del trigger; 2627/2601 (PK o UNIQUE repetido) → 409; 547 con `CK_` → 400; 547 con `REFERENCE` (borrar algo en uso) → 409; otro 547 (apuntar a algo que no existe) → 400; errores de conexión → 503. Los mensajes por restricción están en `MensajesRestricciones`, que sirve también para PostgreSQL (mismos nombres; la búsqueda no distingue mayúsculas porque PostgreSQL las pasa a minúsculas). La clasificación no compara el texto completo del motor, porque cambia con el idioma del servidor. Los títulos en inglés de ASP.NET Core (404, 401, 429 y validación) se cambian por mensajes en español. Los servicios **no** necesitan try/catch para estos errores: basta con dejar que la excepción suba. | AGENTS.md §7: cada excepción no controlada en la defensa resta 2 puntos. Un solo formato le permite a la web y al móvil mostrar `title` sin casos especiales, y `codigo` les permite reaccionar a un caso concreto (p. ej. marcar el campo correo si llega `UQ_EMPLEADO_Correo`). Las restricciones con nombre (D-72) existen justamente para esto. Nota: los triggers `AFTER` corren después de revisar las FK, así que borrar un plato predeterminado que está en pedidos responde con la FK ("No se puede eliminar el plato: está en pedidos.") y no con el trigger 50001; ambos son 409. |
| D-79 | 2026-12-29 | **Catálogos de ubicación en la API (US02, criterio 8).** `GET /api/catalogos/provincias`, `/provincias/{id}/cantones`, `/cantones/{id}/distritos` y `/distritos/{id}` (el distrito con su cantón y su provincia, para precargar las listas al editar, porque la BD solo guarda el distrito). Son **públicas** (el registro del móvil las usa antes de iniciar sesión), van en el **orden oficial de los códigos** y el navegador puede guardarlas una hora (`Cache-Control: public, max-age=3600`). Un padre que no existe responde **404** con mensaje en español y sin caché. Los DTOs tienen los nombres y campos de `web/src/app/core/ubicaciones/ubicaciones.models.ts`. | Selección desde lista en cascada (AGENTS.md §5) con el catálogo oficial completo (84 cantones, 492 distritos), que la web y el móvil hoy tienen recortado en sus datos de prueba. Al conectar la web (US03) y el móvil (US09), sus listas pasan a leer estas rutas sin cambiar sus modelos. |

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
| Web (Angular) | `web/` | US03 (AB#61) completa. US04 (AB#66) completa: lista de restaurantes, formulario crear/editar con ubicaciones en cascada y vista de mesas por restaurante. US05 (AB#71) completa: lista de empleados, formulario crear/editar y vista de asignación a restaurantes. US06 (AB#76) completa: lista de platos, formulario y menú, con datos de prueba. US07 (AB#81) completa: lista de pedidos activos, selección de platos a facturar y factura, con datos de prueba. US08 (AB#86) completa: pedidos de la cocina agrupados por chef, tomar pedido, control de tiempos por plato y datos de prueba. US12 completa: vista de los 4 reportes Top 10 y generador de PDF (individual y consolidado) con carga diferida. 329 pruebas unitarias. Bootstrap parcial (D-34): paquete inicial de 354 kB, sin avisos de presupuesto. |
| API (C# .NET) | `api/RestTEC.Api` | Login (`POST /api/auth/login`) con usuarios de prueba en memoria (uno por rol), hash PBKDF2 y JWT; 31 pruebas en `api/RestTEC.Api.Tests`. También sirve la web compilada para publicar ambas en un solo sitio de IIS (D-68). US02 en curso: AB#122 listo (EF Core y MongoDB configurados, `GET /api/salud`, D-75); AB#123 listo (entidades de ubicación, empleado y cliente escritas a mano, `IReloj`, D-76); AB#124 listo: login de empleados (web) y clientes (móvil) contra la BD (D-77); AB#125 listo: manejo global de errores en ProblemDetails en español (D-78); catálogos de ubicación (D-79). Cumple los 9 criterios de US02. 100 pruebas (22 usan la BD de Docker y se saltan si no está encendida). La web y el móvil todavía usan sus datos de prueba: se conectan en US03 y US09. |
| BD SQL Server | `db/sqlserver/` | US01 (AB#116) completa: 23 tablas con restricciones con nombre, catálogos de ubicación oficiales, 10 triggers, 8 vistas (derivados y 3 reportes Top 10) y datos de prueba con fechas relativas. Pruebas en `db/sqlserver/pruebas/` (todas OK). Se administra con `node scripts/bd.mjs` (§5). |
| BD PostgreSQL | — | No iniciado (Sprint 3) |
| MongoDB (feedback) | `db/mongodb/` | US01 (AB#116): colección `FEEDBACK` con validador e índice único (D-74) y 40 feedback de prueba coherentes con los pedidos de SQL Server. Pruebas en `db/mongodb/pruebas/` (todas OK). Falta la API (US10) y el reporte desde la API (US08). |
| Móvil (React Native) | `mobile/` | US09 (AB#92–AB#95) implementada y probada con datos ficticios en Expo Go. US10 (AB#97–AB#100) implementada y probada con datos ficticios en el emulador. US11 (AB#102–AB#105) implementada y probada con datos ficticios en el emulador. APK nativa pendiente. |

## 4. Seguimiento de User Stories

### AB#61: US03 – Inicio de sesión web por rol (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#62 | Crear el proyecto web base | Hecho |
| AB#63 | Diseñar la pantalla de inicio de sesión | Hecho |
| AB#64 | Crear la navegación por rol | Hecho |
| AB#65 | Probar el flujo de inicio de sesión | Hecho |

### AB#66: US04 – Vistas de gestión de restaurantes y mesas (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#67 | Maquetar la lista de restaurantes | Hecho |
| AB#68 | Crear el formulario de restaurante | Hecho |
| AB#69 | Crear la vista de mesas por restaurante | Hecho |
| AB#70 | Cargar datos de prueba en las vistas | Hecho |

- **AB#67** (`web/src/app/features/administracion/restaurantes/lista-restaurantes/`, ruta `/administracion`, solo rol DUENO): al iniciar sesión el dueño ve el listado de restaurantes con ubicación, gerente, teléfonos, capacidad (total y asignada en mesas) y mesas (total y ocupadas). Incluye búsqueda sin distinguir tildes/mayúsculas, filtro por provincia, confirmación en fila para eliminar (bloqueada si tiene mesas ocupadas) y navegación propia (`NavAdministracion`).
- **AB#68** (`formulario-restaurante/`, rutas `/administracion/restaurantes/nuevo` y `/administracion/restaurantes/:idRestaurante/editar`): formulario reactivo con selectores en cascada Provincia → Cantón → Distrito (`core/ubicaciones/`), selector de gerente `ADMIN` disponible (D-61), lista dinámica de teléfonos (mínimo 1, agregar/quitar, sin duplicados) y aviso de confirmación al volver al listado.
- **AB#69** (`features/administracion/mesas/vista-mesas/`, rutas `/administracion/mesas` y `/administracion/restaurantes/:idRestaurante/mesas`): selector de restaurante (preseleccionado al entrar desde la lista), resumen de capacidad usada vs disponible, creación de mesa, edición en fila y eliminación con confirmación (botón deshabilitado y bloqueado en API si la mesa está ocupada).
- **AB#70** (`restaurantes.datos-prueba.ts`): 4 restaurantes (incluyendo *RestTEC Cartago Centro* con sus mesas #1–#9 coherentes con US07) y 6 gerentes `ADMIN` (4 asignados y 2 libres). Pruebas: `ubicaciones.datos.spec.ts`, `restaurantes.utils.spec.ts`, `restaurantes-api.spec.ts`, `lista-restaurantes.spec.ts`, `formulario-restaurante.spec.ts` y `vista-mesas.spec.ts` (25 pruebas).

### AB#71: US05 – Vistas de gestión de empleados y asignación a restaurantes (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#72 | Maquetar la lista de empleados | Hecho |
| AB#73 | Crear el formulario de empleado | Hecho |
| AB#74 | Crear la vista de asignación | Hecho |
| AB#75 | Cargar datos de prueba en las vistas | Hecho |

- **AB#72** (`web/src/app/features/administracion/empleados/lista-empleados/`, ruta `/administracion/empleados`, solo rol DUENO): listado con nombre completo, rol, correo, teléfonos, residencia, fecha de nacimiento, salario en `₡` y restaurante asignado. Incluye buscador, filtro por rol y confirmación en fila para eliminar (bloquea eliminar al único Dueño).
- **AB#73** (`formulario-empleado/`, rutas `/administracion/empleados/nuevo` y `/administracion/empleados/:idEmpleado/editar`): formulario reactivo con `Nombre1`, `Nombre2` (opcional), `Apellido1`, `Apellido2`, fecha de nacimiento (≥ 18 años), residencia en cascada (`core/ubicaciones/`), salario, rol, correo único, contraseña con Mostrar/Ocultar (obligatoria al crear, opcional al editar) y teléfonos múltiples (≥ 1).
- **AB#74** (`vista-asignacion/`, ruta `/administracion/asignacion`): selector de restaurante con tabla de personal asignado (**Desasignar**) y tabla de empleados `ADMIN`/`CHEF` disponibles o en otros locales (**Asignar** / **Trasladar aquí**), con búsqueda y filtro *Solo sin asignar*.
- **AB#75** (`empleados.datos-prueba.ts`): 10 empleados coherentes con Auth, US04, US07 y US08 (incluyendo empleados sin asignar). Pruebas: `empleados.utils.spec.ts`, `empleados-api.spec.ts`, `lista-empleados.spec.ts`, `formulario-empleado.spec.ts` y `vista-asignacion.spec.ts` (18 pruebas).

### AB#76: US06 – Vistas de gestión de platos y menú (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#77 | Maquetar la lista de platos | Hecho |
| AB#78 | Crear el formulario de plato | Hecho |
| AB#79 | Crear la vista del menú | Hecho |
| AB#80 | Cargar datos de prueba en las vistas | Hecho: incluye los 6 platos predeterminados, las 11 categorías y 4 platos propios (`platos.datos-prueba.ts`). |

**AB#77 en detalle** (`/restaurante/platos`, solo rol ADMIN):
- Tabla con nombre, descripción, categorías, calorías, tiempo de preparación y cantidad de ingredientes (atributo derivado `PLATO.Cantidad`).
- Los 6 platos predeterminados aparecen primero, marcados como "Predeterminado" y **sin** botón Eliminar.
- Eliminar pide confirmación en la misma fila; mientras se elimina, los botones se bloquean.
- Búsqueda por nombre, descripción o ingrediente (sin importar tildes) y filtro por categoría.
- Estados de carga, error con reintento y lista vacía; ningún error técnico llega al usuario.
- Pruebas: `platos-api.spec.ts`, `platos.utils.spec.ts` y `lista-platos.spec.ts`.

**AB#78 en detalle** (`/restaurante/platos/nuevo` y `/restaurante/platos/:idPlato/editar`, solo rol ADMIN):
- Campos: nombre, descripción, calorías (kcal), tiempo de preparación (min), categorías (casillas) e ingredientes (lista con búsqueda y los elegidos como etiquetas que se pueden quitar).
- Muestra la cantidad de ingredientes elegidos (atributo derivado `PLATO.Cantidad`).
- Valida antes de enviar y muestra un aviso general más el error de cada campo; los errores de negocio de la API (p. ej. nombre repetido) se muestran tal cual y se conserva lo escrito.
- Mientras guarda bloquea el formulario; al terminar vuelve a la lista con un aviso ("Se creó «…»." / "Se guardaron los cambios de «…».").
- La lista agrega el botón "Nuevo plato" y un enlace "Editar" en cada fila.
- Pruebas: `formulario-plato.spec.ts` y casos nuevos en `platos-api.spec.ts` y `lista-platos.spec.ts`.

**AB#79 en detalle** (`/restaurante/menu`, solo rol ADMIN):
- Tabla del menú con categorías, costo, precio y ganancia por plato (en colones); predeterminados primero.
- "Agregar plato al menú": elige un plato del catálogo que aún no esté en el menú y define su costo y precio. Si no quedan, ofrece crear un plato nuevo.
- "Editar" cambia costo y precio en la misma fila; "Quitar" pide confirmación y devuelve el plato a los disponibles. También se pueden quitar los predeterminados: salen del menú del restaurante, pero siguen en el catálogo de platos, donde no se pueden eliminar (D-31).
- Estados de carga, error con reintento, bloqueo mientras guarda y mensajes de error sin detalles técnicos.
- La navegación de la sección agrega la pestaña "Menú".
- Pruebas: `menu-api.spec.ts`, `menu.utils.spec.ts` y `vista-menu.spec.ts`. Total web: 157.

**Integración con US07 (hecha al unir develop con `feature/us07-pedidos-facturacion`):** la vista de pedidos activos (`features/restaurante/inicio.html`) ya incluye `<app-nav-restaurante />` arriba del título, así que desde `/restaurante` se llega a Platos y Menú.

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

### AB#86: US08 – Vistas del chef (completa)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#87 | Maquetar la vista de pedidos agrupados | Hecho |
| AB#88 | Crear la opción de tomar pedido | Hecho |
| AB#89 | Maquetar el control de tiempos por plato | Hecho |
| AB#90 | Cargar datos de prueba en las vistas | Hecho |

**AB#87** (`web/src/app/features/cocina/`, ruta `/cocina`, solo rol CHEF): al iniciar sesión el chef ve los pedidos activos de su restaurante en tres bloques: **Sin asignar**, **Mis pedidos** y uno por cada otro chef (D-54). Cada pedido se muestra como una tarjeta con número, estado, mesa, comensales, hora y tiempo transcurrido, y sus platos con los que ya están listos marcados. Tiene estados de carga, error con botón Reintentar y grupos vacíos con su mensaje. Los datos de prueba (`cocina/datos-prueba.ts`) son los mismos pedidos sin entregar que ve el administrador (1041 a 1045); la chef de la sesión es el empleado 3 (María Fernández). Pruebas en `cocina.utils.spec.ts` (agrupación y orden), `cocina-api.spec.ts` y `pedidos-cocina.spec.ts` (grupos, orden, contenido de las tarjetas, grupos vacíos, carga, error y reintento).

**AB#88** (misma vista): cada pedido sin asignar tiene el botón **Tomar pedido**. Al tocarlo, el pedido pasa a "Mis pedidos" en preparación y aparece el aviso "Tomaste el pedido #…". Mientras se toma, los botones se bloquean (no se pueden tomar dos a la vez ni mandar dos solicitudes). Si otro chef lo tomó primero, muestra quién lo tiene y recarga la lista; ante un error inesperado muestra un mensaje sin detalles técnicos (D-56). En los datos de prueba solo los chefs del restaurante 1 (empleados 3 y 4) pueden tomar pedidos. Pruebas nuevas en `cocina-api.spec.ts` (asignación, pedido ajeno, pedido propio, dos chefs a la vez, pedido inexistente, sesión que no es de un chef) y `pedidos-cocina.spec.ts` (botón solo en sin asignar, el pedido cambia de grupo, bloqueo y doble clic, otro chef lo tomó primero y error inesperado).

**AB#89** (misma vista, grupo "Mis pedidos"): cada plato sin terminar muestra su tiempo restante ("Faltan 8 min" o "Tiempo cumplido hace 3 min"), una barra de tiempo (verde, amarilla desde el 80 % y roja al cumplirse), el tiempo estimado y la hora estimada de fin. Los tiempos avanzan solos cada 30 s. El botón **Listo** confirma el plato; cuando se confirma el último, el pedido pasa a Listo y aparece el aviso "El pedido #… está listo para entregar". Mientras se confirma un plato los demás botones se bloquean, y los errores se muestran sin detalles técnicos (D-57). En los grupos de otros chefs los platos se siguen viendo como lista simple. Pruebas nuevas en `cocina.utils.spec.ts` (hora de fin, minutos restantes, porcentaje, tiempo vencido, fecha inválida y textos), `cocina-api.spec.ts` (confirmar plato, pedido que pasa a Listo, pedido ajeno, plato repetido o inexistente) y `pedidos-cocina.spec.ts` (tiempos en pantalla, reloj, confirmar, pedido listo, bloqueo y errores).

**AB#90** (`web/src/app/features/cocina/datos-prueba.ts`): los pedidos de la cocina son los mismos pedidos sin entregar que ve el administrador del restaurante 1 (D-58). Al recargar la página vuelven a su estado inicial. Para probar todo el flujo, entrar con `chef@resttec.test` (empleada 3, María Fernández):

| Pedido | Grupo al entrar | Qué muestra |
|---|---|---|
| #1041 | Sin asignar | Lleva 42 min esperando chef. Al tomarlo, sus tres platos aparecen con el tiempo cumplido (rojo), esperando confirmación. |
| #1045 | Sin asignar | Recién llegó. Al tomarlo, sus platos aparecen con tiempo de sobra (verde). Confirmando el gallo pinto y el café pasa a Listo. |
| #1043 | Mis pedidos | Ya está Listo: todos sus platos confirmados. |
| #1044 | Mis pedidos | En preparación: el casado ya cumplió su tiempo (rojo) y el arroz con pollo está a punto de cumplirlo (amarillo, faltan 3 min). La cerveza ya está lista. |
| #1042 | Carlos Solano | Pedido de otro chef: se ve sin controles y no se puede tomar ni confirmar. |

Pruebas en `cocina/datos-prueba.spec.ts`: que sean los mismos pedidos del administrador, que cada plato tenga nombre del menú y tiempo estimado, que el estado cuadre con el chef y los platos, que existan los tres grupos, que se vean los casos rojo, amarillo y verde, y el flujo completo (tomar el #1045 y confirmar platos hasta que él y el #1044 queden Listos). Se comprobó que la prueba falla si alguien daña los datos.

### AB#91: US09 – Vistas de registro e inicio de sesión en la app móvil (completa en maqueta)

| Tarea | Descripción | Estado |
|---|---|---|
| AB#92 | Crear el proyecto de la app móvil | Implementado y probado localmente en el emulador Android |
| AB#93 | Maquetar la pantalla de registro | Implementado y probado con datos ficticios |
| AB#94 | Maquetar la pantalla de inicio de sesión | Implementado y probado con credenciales ficticias |
| AB#95 | Maquetar la edición del perfil | Implementado y probado con edición, cambio de credenciales y eliminación ficticios |

El proyecto se inicia desde `mobile/` con `npm run android`. La guía local está en `mobile/README.md`.

**AB#93** (`mobile/src/features/registro/`): formulario con cédula, nombres, apellidos, fecha de nacimiento, ubicación, teléfonos, correo y contraseña. Incluye confirmación de contraseña y opciones para ver u ocultar su contenido. Las listas de ubicación se filtran por la selección anterior y el usuario puede agregar y quitar teléfonos conservando al menos uno. El catálogo contiene ejemplos de las siete provincias. Se verificaron 12 casos de validación, selección de Cartago / La Unión / Tres Ríos, agregar y quitar teléfono, rechazo de campos obligatorios vacíos y confirmación de registro válido ficticio en el emulador. La creación de cuentas se integró posteriormente con el almacenamiento temporal de AB#95.

**AB#94** (`mobile/src/features/login/`): formulario de correo y contraseña con validación de campos, control de visibilidad de contraseña y rechazo de credenciales incorrectas. El acceso conduce inicialmente al perfil de la cuenta autenticada en US09. Con AB#97 se abrió la lista de restaurantes. Tras las mejoras de US10 se abre el inicio personalizado con acceso a restaurantes, perfil y pedidos. La autenticación del API se integrará en el Sprint 2. La navegación permite ir al registro desde el login y regresar mediante el botón Volver o Atrás de Android. Se verificaron los casos de error y acceso correcto en el emulador y la exportación Android con las cuatro fuentes locales.

**AB#95** (`mobile/src/features/perfil/` y `mobile/src/features/cliente/`): permite consultar y modificar los datos de la cuenta, cambiar opcionalmente la contraseña, cerrar sesión y eliminar la cuenta con confirmación. El alta y la edición reutilizan `FormularioCliente`. Las cuentas de prueba se reinician al recargar la aplicación. Se verificaron 10 casos de validación y transformación, edición personal y nueva autenticación con la contraseña anterior, cambio de correo y contraseña, cancelación de eliminación, eliminación y rechazo del acceso posterior, y alta de una nueva cuenta seguida de acceso y cierre de sesión en el emulador. También se comprobó TypeScript y la exportación Android.

### AB#96: US10 – Vistas de pedido y carrito en la app móvil

| Tarea | Descripción | Estado |
|---|---|---|
| AB#97 | Maquetar la lista de restaurantes y mesas | Implementado y probado con datos ficticios |
| AB#98 | Maquetar el menú del restaurante | Implementado y probado con datos ficticios |
| AB#99 | Maquetar el carrito de compras | Implementado y probado con datos ficticios |
| AB#100 | Maquetar la confirmación del pedido | Implementado y probado con datos ficticios |

**AB#97** (`mobile/src/features/restaurantes/`): la lista muestra restaurantes, ubicación, capacidad y mesas libres ahora. La pantalla de mesas permite elegir una mesa para uso inmediato o un horario futuro de prueba, indicar los comensales, consultar la capacidad y el periodo de disponibilidad. El modelo de prueba contempla ambas modalidades de manera provisional; la duración de los periodos y la confirmación de una reservación quedan sujetas a la definición del equipo. Se conserva la selección de restaurante, mesa, comensales, modalidad e intervalo para las siguientes vistas de US10. Las mesas de Cartago Centro coinciden con los números ocupados de los pedidos de US07. Se verificaron 15 casos de disponibilidad, capacidad y horarios, selección inmediata, bloqueo por capacidad, selección de fecha y horario futuro, restaurante sin mesas libres ahora y navegación al perfil y de regreso. También se comprobó TypeScript y la exportación Android.

**AB#98** (`mobile/src/features/menu/`): se navega al menú desde una mesa seleccionada. Se muestran los platos ofrecidos por el restaurante con descripción, categorías, calorías, tiempo de preparación y precio en colones. Se puede filtrar por categoría y agregar unidades de un mismo plato a una sola línea del carrito. El resumen calcula la cantidad y el total en memoria. Al regresar a las mesas se conserva la selección de platos y al cambiar de restaurante o cerrar sesión se limpia el carrito. Los precios e identificadores de Cartago usan el menú de prueba de US07, que difiere en algunos datos de la lista de US06. La fuente común será el API en el Sprint 2. Las vistas de carrito y confirmación corresponden a las tareas siguientes. Se verificaron los 10 precios de Cartago contra US07, las cantidades y los totales, las ofertas por restaurante, TypeScript y la exportación Android. En el emulador se comprobó el acceso al menú, la adición repetida de platos, el filtro por categoría y la conservación del carrito al regresar a las mesas.

**AB#99** (`mobile/src/features/carrito/`): el botón Ver carrito abre la pantalla con una línea por plato, precio unitario, cantidad y subtotal. Los botones de cantidad actualizan el mismo estado en memoria que utiliza el menú y se permite eliminar todas las unidades de un plato. La cantidad mínima de una línea es una unidad. El total se deriva de las cantidades y precios del menú y se actualiza al editar el carrito. Se conserva la información de restaurante, mesa, comensales y periodo seleccionado. Se verificaron en el emulador dos líneas con cantidades diferentes, aumento, disminución, eliminación, total, navegación al menú y estado vacío. TypeScript y exportación Android correctos. La confirmación del pedido se aborda en AB#100.

**AB#100** (`mobile/src/features/pedidos/`): desde el carrito con al menos un plato se revisan el restaurante, la mesa, la modalidad, el periodo y el importe. Se pueden ajustar los comensales entre uno y la capacidad de la mesa, conservando el dato al regresar al carrito. Antes de confirmar se valida la disponibilidad actual o futura y las cantidades del menú. El pedido de prueba se registra una vez en memoria con identificador, cédula del cliente, fecha y hora del pedido, selección de mesa, platos con precios y cantidades, y estado pendiente de preparación. Se muestra un comprobante, se limpia el carrito y se excluyen de la disponibilidad los intervalos superpuestos en esa mesa. Las reservas futuras utilizan la hora de inicio seleccionada como fecha y hora del pedido. Se verificaron 21 comprobaciones de lógica, TypeScript y exportación Android. En el emulador se comprobó la confirmación inmediata, el bloqueo del carrito vacío, el límite de comensales, la conservación al regresar, el comprobante, la disponibilidad posterior y la limpieza del carrito. Los pedidos locales están preparados para US11. El envío a los chefs y la persistencia con SQLite y API corresponden al Sprint 2.

**Mejoras de interacción tras AB#100**: el acceso lleva a un inicio personalizado con el primer nombre del cliente y las opciones Restaurantes, Mis pedidos y Mi perfil. El logo RestTEC permite regresar al inicio desde las vistas autenticadas, y las flechas de regreso utilizan la tipografía del sistema. Los botones proporcionan respuesta visual durante la pulsación, con un amarillo más oscuro en las acciones principales. Cada plato permite elegir la cantidad antes de agregarla al carrito, donde se acumula en una sola línea. La revisión del pedido incluye observaciones opcionales de preparación y alergias que se conservan al volver al carrito y se muestran en el comprobante. Mis pedidos lista los pedidos locales del cliente autenticado y permite consultar su detalle. El seguimiento en tiempo real y feedback se completarán en US11. Las observaciones se guardan solo en el modelo local de prueba y su incorporación al modelo de datos y API requiere acordarse con el equipo para Sprint 2. Se verificó en Android el inicio y la navegación, el color del botón durante la pulsación, la adición de tres unidades con una sola acción y las observaciones desde la revisión hasta el detalle del pedido. TypeScript y exportación Android correctos.

### AB#101: US11 – Seguimiento de pedidos y feedback en la app móvil

| Tarea | Descripción | Estado |
|---|---|---|
| AB#102 | Maquetar la lista de pedidos activos | Implementado y probado con datos ficticios |
| AB#103 | Maquetar el avance por plato | Implementado y probado con datos ficticios |
| AB#104 | Maquetar la pantalla de feedback | Implementado y probado con datos ficticios |
| AB#105 | Conectar la navegación entre pantallas | Implementado y probado con datos ficticios |

**AB#102** (`mobile/src/features/pedidos/`): Mis pedidos muestra por defecto los pedidos activos del cliente (pendientes, en preparación y listos) e incluye una pestaña para los entregados. Cada tarjeta muestra restaurante, mesa, comensales, periodo, importe y estado. Al abrir el detalle se conserva la pestaña seleccionada al regresar. Los estados usan los mismos identificadores que PEDIDO en la web (`NO_REALIZADO`, `EN_PREPARACION`, `LISTO`, `ENTREGADO`). Se incluyen tres pedidos activos y uno entregado de uso exclusivo de la cuenta de demostración, con precios del menú de cada restaurante. Los pedidos creados desde la app se añaden al mismo listado en memoria y las entregas no bloquean periodos de mesa. Se comprobaron el filtrado, los importes, la reserva, la navegación entre lista y detalle, la incorporación de un pedido nuevo, TypeScript y la exportación Android. Los porcentajes de preparación de cada plato se abordan en AB#103.

**AB#103** (`mobile/src/features/pedidos/avance.models.ts` y `AvancePlato.tsx`): el detalle del pedido muestra una barra individual por plato con el porcentaje estimado de avance, porcentaje restante y minutos aproximados. Como en la vista de cocina (D-57), se calcula con el tiempo transcurrido desde `PEDIDO.Fecha_hora` dividido entre `INCLUYE.Tiempo_estimado` y limitado al intervalo de 0 a 100 %. El reloj de la app se actualiza cada 30 s. En Sprint 1 el tiempo estimado se inicializa con el tiempo base del menú, y el Sprint 2 lo calculará en el API a partir de la carga de cocina y los ingredientes. Las reservas futuras muestran 0 % hasta su horario. El estado `completado` proviene de la confirmación del chef, por lo que una barra al 100 % sin confirmar permanece en espera. El pedido de prueba #1902 incluye platos en preparación, uno confirmado y otro cuyo tiempo se cumplió sin confirmación. Se verificaron 17 casos de cálculo, la exportación Android y TypeScript. En el emulador se comprobó el cambio automático de 50 % a 52 %, el estado confirmado y la espera de confirmación.

**AB#104** (`mobile/src/features/feedback/`): el detalle de un pedido entregado permite calificar uno o varios de sus platos con 1 a 5 estrellas y un comentario. Cada calificación registra el identificador de feedback, el pedido de origen, la cédula del cliente de la sesión, la fecha y hora, los platos seleccionados, las estrellas y el comentario. Esto refleja la relación RECIBE del modelo conceptual v3. En la maqueta se requiere seleccionar al menos un plato y escribir un comentario. Se permite una calificación por plato dentro del mismo pedido, con grupos distintos de platos si se desean valoraciones diferentes. Solo se pueden calificar pedidos entregados del cliente autenticado. Las calificaciones se conservan en memoria y se consultan desde el detalle, sin emitir un segundo registro para un plato ya calificado. Se verificaron 24 casos de validación, el bloqueo de envíos incompletos, calificaciones separadas y su recuperación en Android, TypeScript y la exportación Android. La persistencia en MongoDB a través del API se implementará según los sprints previstos.

**AB#105** (`mobile/App.tsx`): se integra la navegación del cliente desde el registro y login hasta el inicio, perfil, restaurantes, mesas, menú, carrito y confirmación. El comprobante permite entrar directamente al seguimiento del pedido recién creado. Mis pedidos identifica el acceso al avance o al detalle de una entrega, muestra el número de platos calificados y mantiene la pestaña anterior al regresar del detalle y feedback. Se centraliza la limpieza de selecciones al salir del flujo y se utilizan los mismos destinos para los botones de regreso y Atrás de Android. El detalle y el feedback solo se abren para pedidos de la cuenta autenticada. Se probó en Android el registro de una cuenta nueva, login, perfil, listas vacías, creación del pedido #2001, acceso directo al avance, retorno y cierre de sesión. Con la cuenta de demostración se comprobó el aislamiento de pedidos, la consulta de estados, el registro de una calificación conjunta, la actualización del contador y la recuperación de la calificación. TypeScript y exportación Android correctos. La integración real entre clientes y cocina mediante el API sigue prevista para el Sprint 2.

### US12 – Reportes gerenciales y generador de PDF con datos de prueba (completa)

- **Vista (`/restaurante/reportes`, solo rol ADMIN):** selector de los 4 reportes exigidos por el enunciado (Top 10 platos más vendidos, Top 10 platos con más ganancias, Top 10 platos con mejor feedback y Top 10 clientes con más órdenes), tabla de vista previa con fila de totales, estados de carga, error con reintento y lista vacía. Se integra mediante la pestaña **Reportes** en `nav-restaurante`.
- **Datos de prueba (`reportes.datos-prueba.ts`):** 12 platos (incluyendo los 6 predeterminados con los mismos costos y precios de `MENU_PRUEBA`) y 12 clientes coherentes con *RestTEC Cartago Centro* para verificar el ordenamiento y recorte real al Top 10.
- **Generador de PDF (`generador-pdf.service.ts`):** carga `jspdf` y `jspdf-autotable` de forma diferida (`await import(...)`) al pulsar **Descargar PDF** (reporte activo) o **Descargar todos (PDF)** (consolidado de 4 páginas, un reporte por página). Aplica la identidad visual "cocina tica" (`#1E4D3B` / `#F2B33D`), incluye encabezado del restaurante, fecha/hora de generación, tabla con totales y pie de página con numeración.
- **Preparado para Sprint 2:** la vista depende únicamente de `ReportesApi` (`restauranteActual`, `platosMasVendidos`, `platosMasGanancia`, `platosMejorFeedback`, `clientesMasOrdenes`); al conectar con la API C# .NET (SQL Server + MongoDB) solo se cambia la implementación en `reportes-api.ts`.
- **Pruebas:** `reportes.utils.spec.ts`, `reportes.datos-prueba.spec.ts`, `reportes-api.spec.ts`, `generador-pdf.service.spec.ts` y `vista-reportes.spec.ts` (28 pruebas).

## 5. Cómo ejecutar

### Base de datos (Sprint 2, US01)

SQL Server y MongoDB corren en Docker (`docker-compose.yml`). Requisito: Docker Desktop (Mac y Windows) o Docker Engine con el plugin `compose` (Linux).

```bash
cp .env.example .env              # una sola vez; poner contraseñas propias (no se sube al repo)
docker compose up -d              # levanta SQL Server y MongoDB; esperar a que digan "healthy"
node scripts/bd.mjs reiniciar     # borra y crea RestTEC en SQL Server (00 a 05) y en MongoDB (01 y 02)
node scripts/bd.mjs probar        # pruebas de triggers, vistas y feedback
node scripts/bd.mjs sql "SELECT * FROM VW_PLATO"   # consulta rápida
docker compose stop               # al terminar, para liberar memoria (los datos se conservan)
```

Los usuarios de prueba (`dueno@`, `admin@`, `chef@resttec.test`, `cliente@resttec.test`, etc.) usan todos la misma contraseña, cuyo hash se pone en `HASH_PRUEBA` del `.env` (§7). `bd.mjs` también acepta la variable de entorno `HASH_PRUEBA` o la sección `UsuariosPrueba` de un `appsettings.Development.json` anterior a US02, y nunca muestra el hash.

| Script (`db/sqlserver/`) | Contenido |
|---|---|
| `00-crear-bd.sql` | Borra y crea la BD (solo desarrollo). |
| `01-esquema.sql` | 23 tablas con PK, FK, UNIQUE y CHECK con nombre (D-72). |
| `02-datos-iniciales.sql` | Provincias, cantones y distritos oficiales (DTA 2025), categorías, ingredientes, platos predeterminados y el Dueño. |
| `03-triggers.sql` | 10 triggers de reglas de negocio (§11). |
| `04-vistas.sql` | Atributos derivados y reportes Top 10 (D-73). |
| `05-datos-prueba.sql` | 4 restaurantes, empleados, clientes, 47 pedidos con facturas; fechas relativas a la hora de ejecución. |
| `pruebas/` | Pruebas de triggers y vistas; dejan la BD como estaba. |

| Script (`db/mongodb/`) | Contenido |
|---|---|
| `01-coleccion-feedback.js` | Borra y crea la base RestTEC de MongoDB: colección `FEEDBACK` con validador `$jsonSchema` e índices (D-74). |
| `02-datos-prueba.js` | 40 feedback de pedidos entregados de `05-datos-prueba.sql`; en Cartago Centro se califican 11 platos para que el Top 10 recorte. |
| `pruebas/pruebas-feedback.js` | Intenta romper el validador y el índice único, revisa cada feedback contra los pedidos de SQL Server y calcula el Top 10 de referencia. |

`--sin-datos-prueba` omite `05-datos-prueba.sql` y `02-datos-prueba.js`.

### API y web

Primero la API (terminal 1), luego la web (terminal 2):

```bash
cd api/RestTEC.Api
dotnet run --launch-profile http   # http://localhost:5081
```

```bash
cd web
npm install       # primera vez y cada vez que cambie package.json
npm start         # http://localhost:4200 (recompila solo al guardar)
npm run build     # build de producción en web/dist/restec-web
npx ng test --watch=false
```

`npm start` recompila al guardar cualquier archivo de `src/`. Si cambia `angular.json` (como en D-34 y D-35), hay que detenerlo (Ctrl+C) y volver a ejecutarlo.

Vistas del administrador de restaurante (entrar con `admin@resttec.test`): `/restaurante` (pedidos activos), `/restaurante/platos`, `/restaurante/platos/nuevo`, `/restaurante/menu` y `/restaurante/reportes`. Las secciones principales tienen arriba la navegación compartida (Pedidos activos, Platos, Menú y Reportes). Desde la lista de pedidos, el botón Facturar lleva a `/restaurante/pedidos/:idPedido/facturar`, y cada factura se ve en `/restaurante/facturas/:idFactura`.

**Mostrarlo en la red local sin IIS** (p. ej. Sprint 1): con la API corriendo, levantar la web con `npx ng serve --host 0.0.0.0` y compartir el link *Network* que imprime (`http://<IP>:4200/`). La API no se abre a la red: el servidor de la web le reenvía `/api`.

**Ejecutable de doble clic para la defensa** (D-69): `node scripts/publicar.mjs --ejecutable` y luego doble clic en `publish/RestTEC-<plataforma>/Iniciar RestTEC.bat` (Windows) o `.command` (Mac). Detalle en `docu/DESPLIEGUE-IIS.md`.

**Publicar en IIS** (D-68): `node scripts/publicar.mjs` genera `publish/RestTEC/`; seguir `docu/DESPLIEGUE-IIS.md`.

Pruebas de la API:

```bash
cd api
dotnet test
```

Las pruebas de `RestTEC.Api.Tests/BaseDatos/` leen la BD de desarrollo (Docker, con los datos de `node scripts/bd.mjs reiniciar`) usando la cadena de `appsettings.Development.json` o la variable `ConnectionStrings__RestTEC`. Si la BD no responde aparecen como **omitidas**, no como fallidas. Antes de abrir un PR conviene correrlas con Docker encendido: revisan que las entidades escritas a mano coincidan con las tablas (D-76).

## 6. Contrato de autenticación (D-15, D-77)

Implementado en `api/RestTEC.Api/Controllers/AuthController.cs` contra la BD (US02). Si cambia, actualizar `web/src/app/core/auth/auth.models.ts` (y el móvil en US09).

### Web: empleados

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

El 403 solo se responde si la contraseña es correcta; con una contraseña incorrecta la respuesta es siempre 401, exista o no el correo (D-77).

### Móvil: clientes

`POST {apiBaseUrl}/auth/login-cliente`, con el mismo cuerpo `{ "correo", "contrasena" }`:

```json
// 200 OK
{
  "token": "<JWT: sub = cédula, rol CLIENTE>",
  "expira": "2027-01-16T18:00:00Z",
  "cliente": { "cedula": "123456789", "nombre": "Ana María Mora Solís", "correo": "cliente@resttec.test" }
}
```

Mismos códigos que la web: 401 credenciales inválidas, **403 si la cuenta es de un empleado** (con contraseña correcta), 400 campos inválidos y 429 demasiados intentos. Las rutas que usen ese token toman la cédula del token, nunca de la petición (AGENTS.md §6).

### Catálogos de ubicación (públicos, D-79)

| Ruta | Respuesta 200 | 404 |
|---|---|---|
| `GET /api/catalogos/provincias` | `[{ "idProvincia": 1, "nombre": "San José" }, …]` | — |
| `GET /api/catalogos/provincias/{idProvincia}/cantones` | `[{ "idCanton": 301, "idProvincia": 3, "nombre": "Cartago" }, …]` | "No existe la provincia indicada." |
| `GET /api/catalogos/cantones/{idCanton}/distritos` | `[{ "idDistrito": 30101, "idCanton": 301, "nombre": "Oriental" }, …]` | "No existe el cantón indicado." |
| `GET /api/catalogos/distritos/{idDistrito}` | `{ "idProvincia": 3, "provincia": "Cartago", "idCanton": 303, "canton": "La Unión", "idDistrito": 30303, "distrito": "San Juan" }` | "No existe el distrito indicado." |

Las listas van en el orden oficial de los códigos. Solo se guarda el distrito; la última ruta sirve para precargar provincia y cantón al editar.

### Formato de los errores (todas las rutas, D-78)

Toda respuesta de error es ProblemDetails. La web y el móvil muestran `title`; `codigo` sirve para reaccionar a un caso concreto.

```json
// 409 Conflict
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.10",
  "title": "Ese correo ya está registrado para otro empleado.",
  "status": 409,
  "codigo": "UQ_EMPLEADO_Correo",
  "traceId": "00-…"
}
```

| Código HTTP | Cuándo | `codigo` |
|---|---|---|
| 400 | Validación del modelo (trae `errors` por campo), CHECK de la BD, FK a algo que no existe | `CK_…`, `FK_…` (la validación no trae `codigo`) |
| 401 / 403 | Sin sesión o sin permiso | — |
| 404 | Ruta o recurso que no existe | — |
| 409 | Dato repetido, regla de un trigger, borrar algo en uso, cambio simultáneo | `UQ_…`, `PK_…`, `50001`–`50011`, `FK_…`, `CONCURRENCIA` |
| 429 | Demasiados intentos de inicio de sesión | — |
| 500 | Error no previsto (el detalle queda solo en el log del servidor) | `ERROR_INTERNO` |
| 503 | SQL Server o MongoDB no responde | `BD_NO_DISPONIBLE` |

## 7. Usuario de prueba y migración a la BD (D-18, D-19)

**Conexión a las bases de datos (US02, D-75).** La API lee las cadenas de `ConnectionStrings` en `appsettings.Development.json` (ignorado por git). La plantilla `appsettings.Development.example.json` trae el formato; se reemplazan las contraseñas por las del `.env` de Docker (§5):

```json
"ConnectionStrings": {
  "RestTEC": "Server=localhost,1433;Database=RestTEC;User Id=sa;Password=<SQLSERVER_SA_PASSWORD>;TrustServerCertificate=True;Connect Timeout=5",
  "MongoDB": "mongodb://resttec:<MONGO_ROOT_PASSWORD>@localhost:27017/?authSource=admin"
}
```

- En la cadena de MongoDB, los símbolos de la contraseña como `@`, `:`, `/` o `%` se escriben codificados (`@` → `%40`). En la de SQL Server, la contraseña no puede tener `;`.
- Si falta una cadena, la API no arranca y el error dice cuál (`Falta ConnectionStrings:MongoDB`).
- Con la API corriendo, `curl http://localhost:5081/api/salud` debe responder `{"estado":"Healthy","componentes":{"principal":"Healthy","mongodb":"Healthy"}}`. Si dice `Unhealthy`, revisar `docker compose ps` y las contraseñas.
- En IIS y Azure las cadenas van en variables de entorno: `ConnectionStrings__RestTEC` y `ConnectionStrings__MongoDB`.

**Usuarios de prueba (solo desarrollo, D-77):** están en la BD, cargados por `02-datos-iniciales.sql` y `05-datos-prueba.sql`: `dueno@resttec.test` (DUENO), `admin@resttec.test` (ADMIN, restaurante 1), `chef@resttec.test` (CHEF, restaurante 1), `cliente@resttec.test` (cliente de la app) y los demás de §5. Todos usan la misma contraseña.

**Configurar la contraseña de prueba (una vez por máquina):**

```bash
cd api/RestTEC.Api
dotnet run --no-launch-profile -- hash "LaContraseñaQueQuieras"
# Pegar la salida en el .env de la raíz, ENTRE COMILLAS SIMPLES (el hash trae '$'):
#   HASH_PRUEBA='PBKDF2-SHA256$600000$...'
cd ../..
node scripts/bd.mjs reiniciar
```

En ningún archivo queda la contraseña en texto plano; solo su hash, en el `.env` (ignorado por git) y en la BD. Quien todavía tenga la sección `UsuariosPrueba` en su `appsettings.Development.json` puede seguir así: `bd.mjs` toma de ahí el hash y avisa que conviene pasarlo al `.env`. La API ya no lee esa sección.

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

## 9. Modelo conceptual (D-26, D-64, D-66)

### Cambios de v3 a v4 (2026-12-22)

| Cambio | Antes (v3) | Ahora (v4) |
|---|---|---|
| Ubicación de personas | CLIENTE / EMPLEADO – UBICACIÓN con TIENE (N:1). | **REGISTRA** (CLIENTE – UBICACIÓN) y **RESIDE** (EMPLEADO – UBICACIÓN), ambas **M:N**: una persona puede tener varias direcciones y varias personas comparten ubicación. |
| Ubicación del restaurante | TIENE (N:1). | **SE_UBICA** (1:1): no puede haber más de un restaurante por distrito. |
| Jerarquía de catálogos | PROVINCIA, CANTÓN y DISTRITO se unían por separado a UBICACIÓN con tres relaciones TIENE 1:1, sin relación entre ellos (permitía combinaciones inválidas e impedía el filtro en cascada). | **COMPRENDE** (PROVINCIA 1:N CANTÓN) y **SE_DIVIDE_EN** (CANTÓN 1:N DISTRITO), con participación total de CANTÓN y DISTRITO. UBICACIÓN se une **solo a DISTRITO** (ESTÁ_EN, N:1); cantón y provincia se deducen. |
| Feedback | Solo RECIBE (FEEDBACK – PLATO): no se sabía qué pedido ni qué cliente. | Nueva **EVALÚA** (PEDIDO **1:N** FEEDBACK, total de FEEDBACK): un pedido entregado puede recibir varios feedback, como hace la app móvil, pero cada plato se califica una sola vez. Nueva **ESCRIBE** (CLIENTE 1:N FEEDBACK): el enunciado pide registrar al usuario y FEEDBACK vive en MongoDB, donde no se puede llegar al cliente por REALIZA sin cruzar de base de datos. Los platos de RECIBE deben estar en el pedido evaluado. |
| `MESA.Ocupado` | Atributo almacenado. | **Derivado**: algún pedido de la mesa tiene un periodo [Inicio_ocupacion, Fin_ocupacion) que incluye la hora actual. |
| Periodo de la mesa | Sin periodo (el enunciado pide mostrar "el periodo en que están disponibles"). | PEDIDO gana **Modalidad** (Ahora o Reserva), **Inicio_ocupacion** y **Fin_ocupacion (derivado = Inicio + 2 h)**. **Actualizado por D-70:** `Fin_ocupacion` se guarda y depende de la franja horaria, con margen de limpieza y mesas libres. Los horarios de reserva los genera la API; los periodos libres de una mesa son los huecos entre sus pedidos. En modalidad Ahora, `Inicio_ocupacion = Fecha_hora`. `Hora_estimada_fin` pasa a ser `Inicio_ocupacion + Tiempo_estimado` (coincide con el enunciado en modalidad Ahora; en Reserva el plato se prepara para la hora reservada). |
| Precio histórico | `Monto_total` y la ganancia se calculaban con el precio y costo **actuales** de OFRECE. | INCLUYE gana **Precio_unitario** y **Costo_unitario**, copiados de OFRECE al crear el pedido. `Monto_total = Σ DETALLA.Cantidad × INCLUYE.Precio_unitario`. Cambiar o quitar un plato del menú ya no altera facturas ni reportes. |
| `PEDIDO.Observaciones` | No existía (la app móvil sí lo guardaba). | Nuevo atributo. |
| UBICACIÓN | Solo `Id_ubicacion`. | Nuevo atributo **Señas** (detalle de la dirección). Distingue ubicaciones del mismo distrito, p. ej. dos casas de una misma persona (REGISTRA/RESIDE M:N). Se descartó eliminar UBICACIÓN porque sin ella no se pueden registrar dos casas en el mismo distrito. |
| Notas | `PLATO.Cantidad` como "sumatoria"; `Tiempo_estimado` como suma de todos los platos. | `Cantidad` = número de ingredientes. `Tiempo_estimado` = tiempo de **ese** plato en el pedido, ajustado por ingredientes y carga del chef. Notas nuevas para Ocupado, la jerarquía y el feedback. |
| Nombres | `Name1`/`Name2`; la relación del empleado se llamaba REGISTRA y la del cliente RESIDE. | `Nombre1`/`Nombre2`; los nombres se intercambiaron (el empleado RESIDE, el cliente REGISTRA su dirección). |

Cambios anteriores (v3_copy → v3): UBICACIÓN y catálogos en lugar de atributos compuestos; RECIBE (FEEDBACK–PLATO) en lugar de EVALÚA (FEEDBACK–PEDIDO); `PLATO.Cantidad` derivado; CONTIENE sin atributos; `INCLUYE.Tiempo_estimado` derivado.

### Modelo relacional v2 (D-65)

`docu/Modelo relacional RestTEC v2.drawio` reemplaza a la v1 (`Modelo relacional RestTEC v1.drawio`, basada en el conceptual v3), que se conserva como referencia. Mapeo del conceptual v4, paso a paso:

| Paso | Resultado |
|---|---|
| 1. Entidades fuertes | PROVINCIA, CANTON, DISTRITO, UBICACION (con `Senas`), CATEGORIA, INGREDIENTE, PLATO, RESTAURANTE, EMPLEADO, CLIENTE, PEDIDO, FACTURA y FEEDBACK. El nombre compuesto se guarda en sus partes. |
| 2. Entidad débil | MESA (`Id_restaurante`, `Numero`). |
| 3. Relaciones 1:1 | GERENCIA → `RESTAURANTE.Id_gerente` y SE_UBICA → `RESTAURANTE.Id_ubicacion` (ambas UNIQUE). |
| 4. Relaciones 1:N | `CANTON.Id_provincia`, `DISTRITO.Id_canton`, `UBICACION.Id_distrito`, `EMPLEADO.Id_restaurante`, `PEDIDO.Cedula_cliente`, `PEDIDO.(Id_restaurante, Numero_mesa)`, `PEDIDO.Id_chef`, `FACTURA.Id_pedido`, `FEEDBACK.Id_pedido` (EVALÚA) y `FEEDBACK.Cedula_cliente` (ESCRIBE). |
| 5. Relaciones M:N | Tablas REGISTRA, RESIDE, OFRECE, PERTENECE, CONTIENE, INCLUYE, DETALLA y RECIBE. |
| 6. Multivaluados | TELEFONO_CLIENTE, TELEFONO_EMPLEADO y TELEFONO_RESTAURANTE. |

Decisiones del mapeo:
- Los derivados no son columnas: en el diagrama aparecen como **caja punteada gris** junto a su tabla, y en los scripts se implementan como vistas o consultas (`Monto_total`, `PLATO.Cantidad`, `MESA.Ocupado`, `Hora_estimada_fin`). Se guardan **`PEDIDO.Fin_ocupacion`** (D-70: depende de la franja horaria, que puede cambiar) e **`INCLUYE.Tiempo_estimado`**: depende de la carga del chef al crear el pedido, que después cambia, así que no se puede recalcular. Como al crear el pedido todavía no hay chef asignado, se usa la carga (pedidos activos) del chef con menos pedidos del restaurante.
- CLIENTE y EMPLEADO ya no tienen `Id_ubicacion`: sus direcciones van en REGISTRA y RESIDE (M:N).
- `FEEDBACK.Id_pedido`, `FEEDBACK.Cedula_cliente` y `RECIBE.Id_plato` (MongoDB) referencian a SQL Server de forma lógica (**flecha punteada**): ninguna BD puede verificar esa llave foránea, así que la API valida la integridad.

### Restricciones que el diagrama no expresa (validar en API y BD)
- Selección en cascada en la web y el móvil: al elegir la provincia se cargan sus cantones; al elegir el cantón, sus distritos. Solo se guarda el distrito. Al editar, se parte del distrito guardado y se precargan su cantón y su provincia.
- Un solo restaurante por distrito (índice único sobre el distrito de la ubicación del restaurante).
- Un FEEDBACK solo se crea para un pedido Entregado, `Cedula_cliente` debe ser el cliente del pedido, y califica solo platos que estén en INCLUYE de ese pedido; cada plato se califica **una sola vez** por pedido.
- `Comensales` ≤ capacidad de la mesa del pedido.
- Dos pedidos de la misma mesa no pueden tener periodos de ocupación que se traslapen.
- `Correo` único en CLIENTE (en EMPLEADO ya lo es).
- El chef de un pedido (`Id_chef`) tiene rol Chef y trabaja (TRABAJA_EN) en el restaurante del pedido.
- El gerente (`Id_gerente`) tiene rol Admin y trabaja en el restaurante que gerencia.
- `Consecutivo` único por restaurante. FACTURA no tiene el restaurante directamente, así que no basta un índice único: se genera dentro de una transacción y se refuerza con un trigger (sección 11).
- Σ `MESA.Capacidad` de un restaurante ≤ `RESTAURANTE.Capacidad` (ya validado en la vista de restaurantes, US04).
- Al menos un teléfono por cliente, empleado y restaurante: la BD no lo puede exigir con una llave foránea; lo valida la API.
- La suma de cantidades facturadas de un plato en un pedido no excede lo pedido en INCLUYE.
- `Precio_unitario` y `Costo_unitario` se copian de OFRECE (restaurante del pedido) al crear el pedido y no se modifican después.

### Nombres unificados (D-67)
- ESTÁ_EN (UBICACIÓN – DISTRITO); TIENE queda solo para la relación identificadora RESTAURANTE – MESA.
- `Nombre_completo` en CLIENTE y EMPLEADO.
- `Fecha_hora` en PEDIDO, FACTURA y FEEDBACK (antes FACTURA y FEEDBACK tenían `Fecha` y `Hora`).
- UBICACIÓN y CANTÓN con tilde en el conceptual; en el relacional los nombres siguen sin tildes.
- `RESTAURANTE.Capacidad` es almacenada (ver restricción).

No queda nada pendiente de decidir sobre el modelo.

## 10. Bootstrap parcial y tamaño del paquete (D-34, D-35)

### Qué cambió

| Antes | Ahora |
|---|---|
| `angular.json` cargaba `node_modules/bootstrap/dist/css/bootstrap.min.css` (Bootstrap completo). | `angular.json` carga `src/styles/bootstrap.scss`, que compila solo lo que usan las vistas. |
| Presupuesto del paquete inicial: aviso 500 kB, error 1 MB. | Aviso 450 kB, error 600 kB. |
| — | `stylePreprocessorOptions.sass.silenceDeprecations` en `angular.json` silencia los avisos de Sass que genera el código de Bootstrap (`import`, `global-builtin`, `color-functions`, `if-function`). |

`src/styles.scss` (paleta y variables `--rt-*`, D-17) **no cambió**.

### Mediciones (`npm run build`)

| | `styles.css` | Paquete inicial | Descargado (comprimido) |
|---|---|---|---|
| Antes (Bootstrap completo) | 234 kB | 505 kB (pasaba el presupuesto) | 96,5 kB |
| Ahora (Bootstrap parcial) | 82 kB | 354 kB | 84,5 kB |

El resto del paquete inicial (`main.js`, 272 kB) es el propio Angular y su router: casi no se puede reducir. Las vistas ya se cargan bajo demanda.

### Qué incluye

- **Componentes:** base (`root`, `reboot`, `type`), `tables`, `forms` (incluye `input-group` y validación), `buttons`, `alert`, `spinners` y `helpers` (`visually-hidden`).
- **Utilidades:** `align-middle`, `d-*`, `flex-wrap`, `align-items-*`, `gap-*`, `mb-*`, `me-*`, `py-*`, `text-start/center/end`, `text-nowrap`/`text-wrap` y `w-*`.
- **No incluye** (comentados en el archivo, listos para activar): grid (`row`, `col-*`), `container`, `card`, `badge`, `nav`, `navbar`, `modal`, `dropdown`, `list-group`, `pagination`, `progress`, `toast`, etc. Tampoco utilidades como `mt-*`, `p-*`, `text-muted`, `bg-*` o `fw-*`. Las de `display` (`d-none`, `d-md-flex`, …) sí están todas.

### Qué debe hacer cada integrante

1. **Después de traer este cambio:** si `npm start` estaba corriendo, detenerlo (Ctrl+C) y volver a ejecutarlo (cambió `angular.json`). No hay que instalar nada.
2. **Antes de usar una clase de Bootstrap nueva**, revisar si está en `web/src/styles/bootstrap.scss`. Si falta:
   - Componente: descomentar su `@import` en ese archivo.
   - Utilidad: agregar su clave a la lista `$utilities` del mismo archivo. Las claves están en `node_modules/bootstrap/scss/_utilities.scss` y no siempre coinciden con la clase (`align-middle` → `"align"`, `mt-3` → `"margin-top"`, `text-muted` → `"color"`).
3. Una clase que falta **no da error**: simplemente no tiene estilo. Por eso hay que revisar la vista en el navegador después de agregar clases.
4. Ejecutar `npm run build` antes de abrir un PR: debe terminar **sin avisos de presupuesto**. Si aparece uno, revisar que la vista nueva use `loadComponent` y no importe librerías grandes.
5. Los estilos propios de Sass usan `@use`, no `@import`. El silenciador de `angular.json` es para Bootstrap, no para el código del equipo.

### Verificación (2026-12-18)

- Las 48 clases de Bootstrap que usan las plantillas, incluidas las de la rama `feature/us07-pedidos-facturacion` (`alert-info`, `btn-link`, `btn-success`, `form-control-sm`, `text-center`), existen en el CSS nuevo.
- Capturas de pantalla antes y después, **idénticas byte a byte**: 15 de esta rama (login con errores, login en móvil, administración, cocina, no autorizado, pedidos, platos, confirmar eliminación, formulario con errores, editar plato, formulario en móvil, menú, edición en el menú y errores del menú) y 6 de la rama de US07 aplicándole el mismo cambio (pedidos activos en escritorio y móvil, facturar, selección y factura). Sin errores en la consola.
- 155/155 pruebas unitarias y build sin avisos.

### Descartado

- **Solo subir el límite del presupuesto:** esconde el problema y el aviso deja de servir.
- **PurgeCSS u otra herramienta que borra CSS sin usar automáticamente:** con clases dinámicas (`[class.alert-success]`) puede borrar estilos que sí se usan y romper vistas sin avisar.

## 11. Reglas que la BD refuerza con triggers (SQL Server listo; PostgreSQL en el Sprint 3)

La web y las APIs de prueba ya validan estas reglas, pero la regla de `AGENTS.md` exige validarlas también **en la BD**. **Implementadas en SQL Server (US01, 2026-12-25)** en `db/sqlserver/03-triggers.sql`: 10 triggers `AFTER` que lanzan `THROW` con códigos propios, y la API los traduce a **409 Conflict** con el mensaje del trigger (`TraductorErroresSqlServer`, D-78):

| Código | Regla |
|---|---|
| 50001 | Plato predeterminado: no se elimina del catálogo. |
| 50002 | Plato predeterminado: no cambia de nombre ni de marca; no se crean predeterminados nuevos. |
| 50003 | Un restaurante por distrito (se revisa en `RESTAURANTE` y al cambiar el distrito de una `UBICACION`). |
| 50004 | El gerente es ADMIN y trabaja en ese restaurante (se acepta `Id_restaurante` vacío mientras se crea el restaurante). |
| 50005 | El chef es CHEF y trabaja en el restaurante del pedido; un chef con pedidos sin entregar no cambia de rol ni de restaurante. |
| 50006 | Comensales ≤ capacidad de la mesa. |
| 50007 | Sin traslape en una mesa, con 15 min de limpieza (fijo en el trigger: si cambia en la API, cambiarlo también aquí). |
| 50008 | Σ capacidad de mesas ≤ capacidad del restaurante (al tocar mesas o la capacidad del restaurante). |
| 50009 | Solo se facturan platos del pedido y nunca más de lo pedido; la cantidad pedida no baja de lo facturado. |
| 50010 | Consecutivo de factura único por restaurante (la API calcula MAX + 1 en una transacción). |
| 50011 | `Precio_unitario` y `Costo_unitario` de INCLUYE no se modifican. |

Pruebas: `db/sqlserver/pruebas/pruebas-triggers.sql` intenta romper cada regla (29 casos, todos OK). **EF Core:** las tablas con triggers se declaran con `.HasTrigger(...)`; si no, EF Core usa `OUTPUT` en el `INSERT` y SQL Server lo rechaza.

Las tablas siguientes son el diseño original de estas reglas.

| Regla | Tabla | Trigger | Comportamiento esperado |
|---|---|---|---|
| Un plato predeterminado no se elimina del catálogo (D-31). | `PLATO` | SQL Server: `INSTEAD OF DELETE` (o `AFTER DELETE` con `THROW`, que revierte). PostgreSQL: `BEFORE DELETE ... FOR EACH ROW` que lanza `RAISE EXCEPTION`. | Si alguna fila borrada tiene `Es_predeterminado = 1`, se rechaza **todo** el `DELETE` con un error propio. La API lo traduce a **409 Conflict** con un mensaje amigable. |
| No se puede quitar la marca de predeterminado ni cambiarle el nombre (D-29). | `PLATO` | `AFTER UPDATE` (SQL Server) / `BEFORE UPDATE` (PostgreSQL). | Rechazar si `Es_predeterminado` pasa de 1 a 0 o si cambia el `Nombre` de un predeterminado; si no, la primera regla se podría saltar en dos pasos. |
| Quitar un predeterminado **del menú** sí está permitido (D-31). | `OFRECE` | Ninguno. | `DELETE FROM OFRECE` de un predeterminado funciona normal. Si `OFRECE` tiene `ON DELETE CASCADE` hacia `PLATO`, el trigger de `PLATO` sigue protegiendo el catálogo. |

Notas:
- El trigger de SQL Server debe procesar todas las filas de `deleted` (los `DELETE` pueden afectar varias filas a la vez), no solo una.
- Agregar una prueba de integración en la API: `DELETE` de un predeterminado → 409 y el plato sigue existiendo; quitarlo del menú → 204/200.

### Triggers por restricciones del modelo (D-66)

Implementados en `03-triggers.sql` (ver la tabla de códigos de arriba):

| Regla | Tabla | Trigger sugerido |
|---|---|---|
| `Consecutivo` único por restaurante | `FACTURA` | Al insertar: calcular el siguiente consecutivo del restaurante (FACTURA → PEDIDO → MESA) y rechazar duplicados. |
| Periodos de una mesa sin traslape | `PEDIDO` | Al insertar o actualizar: rechazar si otro pedido de la misma mesa traslapa `[Inicio_ocupacion, Fin_ocupacion + 15 min)` (margen de limpieza, D-70). El 20 % de mesas sin reservar lo valida la API. |
| `Comensales` ≤ capacidad de la mesa | `PEDIDO` | Al insertar o actualizar: comparar con `MESA.Capacidad`. |
| Chef y gerente del restaurante correcto | `PEDIDO`, `RESTAURANTE` | Verificar rol y TRABAJA_EN de `Id_chef` e `Id_gerente`. |
| Cantidad facturada ≤ cantidad pedida | `DETALLA` | Al insertar: Σ `DETALLA.Cantidad` del plato en el pedido ≤ `INCLUYE.Cantidad`. |
| Capacidad de mesas ≤ capacidad del restaurante | `MESA`, `RESTAURANTE` | Al insertar o actualizar una mesa, o al bajar la capacidad del restaurante: Σ `MESA.Capacidad` ≤ `RESTAURANTE.Capacidad`. |
| Precio y costo congelados | `INCLUYE` | Al actualizar: rechazar cambios en `Precio_unitario` y `Costo_unitario`. |

## 12. Portabilidad a PostgreSQL (Sprint 3)

Los scripts de `db/sqlserver/` usan SQL estándar donde se puede (PK, FK, UNIQUE, CHECK, JOIN, GROUP BY, `COALESCE`, `ROW_NUMBER`/`RANK`, vistas) y lo propio de T-SQL queda en lugares conocidos. Al escribir `db/postgresql/` hay que traducir esto:

| T-SQL (SQL Server) | Dónde | PostgreSQL |
|---|---|---|
| `IDENTITY(1,1)` | `01` | `GENERATED BY DEFAULT AS IDENTITY` |
| `SET IDENTITY_INSERT … ON` (ids fijos en los datos) | `02`, `05` | Con `BY DEFAULT` se insertan ids explícitos sin más; al final, `SELECT setval(pg_get_serial_sequence('TABLA','Id'), MAX(Id))` en cada tabla. |
| `NVARCHAR` y literales `N'…'` | `01`, `02`, `05` | `VARCHAR`/`TEXT` (la BD ya es UTF-8) y literales sin `N`. |
| `DATETIME2(0)`, `BIT` | `01`, `04` | `TIMESTAMP(0)`, `BOOLEAN` (y `1`/`0` pasan a `TRUE`/`FALSE`). |
| Intercalación `Modern_Spanish_CI_AS` (correo único sin distinguir mayúsculas) | `00` | Índice único sobre `LOWER(Correo)` (o el tipo `citext`). |
| `CHECK (Telefono NOT LIKE '%[^0-9 +-]%' AND LEN(…) >= 8)` | `01` | `CHECK (Telefono ~ '^[0-9 +-]+$' AND char_length(Telefono) >= 8)` |
| `GO`, `USE`, `SET NOCOUNT/XACT_ABORT`, `BEGIN TRANSACTION` | todos | Se quitan; `BEGIN; … COMMIT;` y `psql -v ON_ERROR_STOP=1`. |
| `ALTER DATABASE … SINGLE_USER` + `DROP DATABASE` | `00` | `DROP DATABASE IF EXISTS RestTEC WITH (FORCE);` |
| Variable de sqlcmd `$(HASH_PRUEBA)` | `02`, `05` | Variable de psql `:'HASH_PRUEBA'` (`psql -v HASH_PRUEBA=…`). |
| `DECLARE @ahora …` | `05` | Una CTE o un bloque `DO $$ … $$`; o una tabla temporal con la hora. |
| `SYSDATETIMEOFFSET() AT TIME ZONE 'Central America Standard Time'` | `04`, `05` | `now() AT TIME ZONE 'America/Costa_Rica'` |
| `DATEADD(MINUTE, n, f)`, `DATEDIFF(…)` | `03`, `05` | `f + n * INTERVAL '1 minute'`, `EXTRACT(EPOCH FROM (b - a)) / 60` |
| `STRING_AGG(x, ', ') WITHIN GROUP (ORDER BY x)` | `04` | `STRING_AGG(x, ', ' ORDER BY x)` |
| `CREATE OR ALTER VIEW` | `04` | `CREATE OR REPLACE VIEW` |
| Trigger `AFTER … ` con tablas `inserted`/`deleted` | `03` | `CREATE FUNCTION … RETURNS trigger` + `CREATE TRIGGER … AFTER … FOR EACH STATEMENT REFERENCING NEW TABLE AS inserted OLD TABLE AS deleted`: las consultas del trigger se conservan casi iguales. |
| `UPDATE(columna)` dentro del trigger | `03` | `AFTER UPDATE OF columna` en la definición del trigger, o comparar `NEW`/`OLD` con `IS DISTINCT FROM`. |
| `THROW 50001, 'mensaje', 1` | `03` | `RAISE EXCEPTION 'mensaje' USING ERRCODE = 'P0001', HINT = '50001'`. La API debe leer el código desde `HINT` (o un SQLSTATE propio) en lugar de `SqlException.Number`: aislar esa traducción en una sola clase. |

MongoDB (`db/mongodb/`) no cambia en el Sprint 3.

