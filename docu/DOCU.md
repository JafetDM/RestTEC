# RestTEC: decisiones de diseño y estado del proyecto

Registro vivo de las decisiones técnicas tomadas por el equipo y del estado de cada componente.
Las reglas generales están en `.claude/AGENTS.md`; este documento registra **qué se decidió, cuándo y por qué**.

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
| Web (Angular) | `web/` | Proyecto base (AB#62), login (AB#63) y navegación por rol (AB#64) listos. Vistas de cada rol vacías. |
| API (C# .NET) | `api/RestTEC.Api` | Login (`POST /api/auth/login`) con usuario de prueba en memoria, hash PBKDF2 y JWT. Sin BD todavía. |
| BD SQL Server | — | No iniciado |
| BD PostgreSQL | — | No iniciado (Sprint 3) |
| MongoDB (feedback) | — | No iniciado |
| Móvil (React Native) | — | No iniciado |

## 4. Seguimiento de User Stories

### AB#61: US03 – Inicio de sesión web por rol

| Tarea | Descripción | Estado |
|---|---|---|
| AB#62 | Crear el proyecto web base | Hecho (pendiente de commit) |
| AB#63 | Diseñar la pantalla de inicio de sesión | Hecho (pendiente de commit) |
| AB#64 | Crear la navegación por rol | Hecho (pendiente de commit) |
| AB#65 | Probar el flujo de inicio de sesión | Pendiente |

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

**Usuario de prueba (solo desarrollo):** `dueno@resttec.test`, rol `DUENO`.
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

Para probar los otros roles basta con agregar otra entrada en `UsuariosPrueba` con `"Rol": "ADMIN"` o `"Rol": "CHEF"`.

**Migrar a SQL Server:**
1. Crear la tabla de empleados con la columna `ContrasenaHash NVARCHAR(200) NOT NULL` y `Correo` único (normalizado en minúsculas).
2. Implementar `IEmpleadoRepository` con acceso a SQL Server (p. ej. `EmpleadoRepositorySqlServer`).
3. En `Program.cs`, reemplazar el registro de `EmpleadoRepositoryEnMemoria` por la nueva implementación y quitar la sección `UsuariosPrueba`.
4. Los hashes existentes son compatibles: se insertan tal cual. `AuthService`, el controlador y la web no cambian.
