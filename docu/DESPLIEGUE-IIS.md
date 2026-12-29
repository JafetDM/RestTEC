# Despliegue de RestTEC en IIS (red local)

Guía para publicar la web y la API de RestTEC en **IIS** (Internet Information Services, el servidor web de Windows) y abrirlas desde cualquier dispositivo de la misma red con un link como `http://192.168.1.20/` (D-68). Es la base del despliegue del Sprint 2 y del Documento de instalación.

## Cómo funciona

- Un solo sitio de IIS: la API C# .NET sirve la web Angular compilada en `/` y responde en `/api`.
- No hace falta CORS ni configurar direcciones: la web llama a `/api` en el mismo sitio (D-14).
- La carpeta se genera con `node scripts/publicar.mjs`, desde cualquier computadora (Mac, Linux o Windows), y se copia a la computadora con IIS.

```
publish/RestTEC/
├── RestTEC.Api.dll, *.dll       ← API
├── web.config                   ← lo lee IIS (módulo ASP.NET Core)
├── appsettings.json
├── appsettings.Production.json  ← clave JWT y cadenas de conexión (se genera; NO se sube a git)
└── wwwroot/                     ← web Angular compilada
```

## Opción rápida para la defensa: ejecutable de doble clic (D-69)

Sin IIS, sin terminales y sin instalar .NET: el ejecutable es autocontenido.

1. Generar el ejecutable para la computadora que va a presentar:
   ```bash
   node scripts/publicar.mjs --ejecutable              # para esta computadora
   node scripts/publicar.mjs --ejecutable win-x64       # para una computadora con Windows (desde cualquier sistema)
   node scripts/publicar.mjs --ejecutable osx-arm64     # para una Mac con Apple Silicon
   ```
   Resultado: `publish/RestTEC-<plataforma>/` (unos 100 MB). Se puede comprimir en `.zip` y pasar a otra computadora.
2. El día de la defensa, doble clic en:
   - Windows: **`Iniciar RestTEC.bat`**
   - Mac: **`Iniciar RestTEC.command`**
3. Se abre una ventana que muestra el link y se abre el navegador:
   ```
   En esta computadora:   http://localhost:8080
   En la misma red Wi-Fi: http://192.168.x.x:8080   ← este link se le pasa al profesor
   ```
4. Dejar esa ventana abierta durante la defensa; cerrarla detiene RestTEC.

Avisos la primera vez:
- **Windows**: si aparece *Windows protegió su PC* (SmartScreen), elegir *Más información → Ejecutar de todas formas*. El firewall preguntará si permite el acceso: marcar **Redes privadas** y aceptar.
- **Mac**: si la carpeta llegó descargada o por AirDrop y macOS dice que no puede abrirla, clic derecho sobre `Iniciar RestTEC.command` → *Abrir*, o en Terminal: `xattr -dr com.apple.quarantine publish/RestTEC-osx-arm64`.
- Si el puerto 8080 está ocupado, cerrar el programa que lo usa (p. ej. otra copia de RestTEC).

## 1. Generar la carpeta para IIS (en cualquier computadora del equipo)

Requisitos: Node.js, npm, .NET 10 SDK y el archivo local `api/RestTEC.Api/appsettings.Development.json` con las cadenas de conexión a SQL Server y MongoDB (ver `docu/DOCU.md` §7).

```bash
node scripts/publicar.mjs
```

El script compila la web, publica la API, copia la web a `wwwroot` y genera `appsettings.Production.json` con una clave JWT aleatoria nueva y las cadenas de conexión. Los usuarios están en la BD.

**Probarla antes de llevarla a IIS** (opcional):

```bash
cd publish/RestTEC
dotnet RestTEC.Api.dll --urls http://0.0.0.0:8080
# abrir http://localhost:8080 y entrar con admin@resttec.test
```

## 2. Preparar la computadora con Windows (una sola vez)

1. **Activar IIS**: Panel de control → Programas → *Activar o desactivar las características de Windows* → marcar **Internet Information Services** (con *Herramientas de administración web → Consola de administración de IIS* y *Servicios World Wide Web*). Aceptar y esperar.
2. **Instalar el ASP.NET Core Hosting Bundle (.NET 10)**: descargarlo de <https://dotnet.microsoft.com/download/dotnet/10.0> (sección *ASP.NET Core Runtime → Windows → Hosting Bundle*) e instalarlo **después** de activar IIS.
3. Reiniciar IIS desde una consola como administrador:
   ```powershell
   net stop was /y
   net start w3svc
   ```

## 3. Crear el sitio

1. Copiar la carpeta `publish/RestTEC` a `C:\inetpub\RestTEC`.
2. Abrir el **Administrador de IIS** (`inetmgr`).
3. **Grupos de aplicaciones → Agregar grupo de aplicaciones**: nombre `RestTEC`, versión de .NET CLR **Sin código administrado**.
4. **Sitios**: detener el *Default Web Site* (usa el puerto 80).
5. **Sitios → Agregar sitio web**: nombre `RestTEC`, grupo de aplicaciones `RestTEC`, ruta física `C:\inetpub\RestTEC`, enlace **http**, puerto **80**, nombre de host vacío.
6. Probar en esa misma computadora: <http://localhost/> → pantalla de login → entrar con `admin@resttec.test`.

## 4. Abrirlo desde la red

1. La red Wi-Fi debe estar marcada como **Privada** en Windows (Configuración → Red e Internet → propiedades de la red).
2. Permitir el puerto 80 en el firewall (PowerShell como administrador):
   ```powershell
   New-NetFirewallRule -DisplayName "RestTEC HTTP" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow -Profile Private
   ```
3. Ver la IP de la computadora con `ipconfig` (*Dirección IPv4*, p. ej. `192.168.1.20`).
4. Link para el profesor: `http://192.168.1.20/`

Si el Wi-Fi de la universidad no deja que los dispositivos se vean entre sí, usar el hotspot de un celular para la computadora con IIS y el dispositivo del profesor.

## 5. Actualizar a una versión nueva

1. Generar la carpeta otra vez (`node scripts/publicar.mjs`).
2. En el Administrador de IIS, **detener** el sitio `RestTEC` (libera los archivos).
3. Reemplazar el contenido de `C:\inetpub\RestTEC` con la carpeta nueva.
4. **Iniciar** el sitio.

Cada publicación genera una clave JWT nueva: las sesiones abiertas se cierran y hay que volver a iniciar sesión.

## Problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| Error **500.19** | Falta el Hosting Bundle o se instaló antes que IIS. | Instalar o *Reparar* el Hosting Bundle y reiniciar IIS (paso 2.3). |
| Error **500.30** / **502.5** | La API no arrancó (p. ej. falta `appsettings.Production.json` o le falta una cadena de conexión). | En `web.config` poner `stdoutLogEnabled="true"`, crear la carpeta `C:\inetpub\RestTEC\logs`, recargar y leer el archivo de `logs`. Volver a `false` al terminar. |
| Login: "El correo o la contraseña no coinciden" | La BD se cargó con otro `HASH_PRUEBA` o no tiene los datos de prueba. | En la computadora del servidor: revisar `HASH_PRUEBA` en el `.env` y ejecutar `node scripts/bd.mjs reiniciar` (DOCU §7). Abrir `/api/salud` para confirmar que la API llega a la BD. |
| Funciona en `localhost` pero no desde otro dispositivo | Firewall o red Pública, o red que aísla dispositivos. | Revisar el paso 4 o usar un hotspot. |
| En los registros: *Failed to determine the https port for redirect* | El sitio solo tiene enlace http. | Es un aviso sin efecto: la API no redirige a https si el sitio no tiene enlace https. |

## Seguridad

- `appsettings.Production.json` contiene la clave que firma las sesiones (JWT): no subirlo a git (`/publish/` y ese archivo están en `.gitignore`) ni compartirlo fuera del equipo.
- La carpeta no lleva contraseñas de usuarios (están en la BD como hash), pero `appsettings.Production.json` sí lleva las contraseñas de conexión a la BD: no compartirlo fuera del equipo.
- `appsettings.Production.json` también lleva las cadenas de conexión a SQL Server y MongoDB, copiadas de `appsettings.Development.json` (D-75). Las BD deben estar corriendo en la misma computadora (`docker compose up -d`). Para comprobarlo, abrir `/api/salud` en el sitio publicado: debe decir `Healthy`.
