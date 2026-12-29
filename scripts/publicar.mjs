#!/usr/bin/env node
/**
 * Publica RestTEC (web Angular + API C# .NET) en una carpeta donde la API sirve la web (D-68).
 *
 * Uso (desde la raíz del repositorio, en Mac, Linux o Windows):
 *   node scripts/publicar.mjs                        → publish/RestTEC/ para IIS (requiere el Hosting Bundle)
 *   node scripts/publicar.mjs --ejecutable           → además, ejecutable de doble clic para esta computadora
 *   node scripts/publicar.mjs --ejecutable win-x64 osx-arm64
 *                                                    → ejecutables para esas plataformas (D-69)
 *
 * Plataformas: win-x64 (Windows), osx-arm64 (Mac con Apple Silicon), osx-x64 (Mac Intel), linux-x64.
 *
 * Cada carpeta incluye:
 *   - wwwroot/: la web compilada; la API la sirve en "/" y responde en "/api".
 *   - appsettings.Production.json: clave JWT aleatoria y las cadenas de conexión a SQL Server y
 *     MongoDB (D-75). Los usuarios están en la BD (US02).
 *     Se genera a partir de api/RestTEC.Api/appsettings.Development.json (archivo local, ignorado
 *     por git). Nunca se sube al repositorio.
 *   - Ejecutables: el programa autocontenido (no necesita .NET instalado) y "Iniciar RestTEC",
 *     que lo arranca en el puerto 8080, abre el navegador y muestra el link para la red local.
 *
 * Requisitos: Node.js, npm y el SDK de .NET 10. Ver docu/DESPLIEGUE-IIS.md.
 */
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { arch, platform } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const web = join(raiz, 'web');
const api = join(raiz, 'api', 'RestTEC.Api');
const publish = join(raiz, 'publish');
const configLocal = join(api, 'appsettings.Development.json');
const PUERTO = 8080;
const PLATAFORMAS = ['win-x64', 'osx-arm64', 'osx-x64', 'linux-x64'];

/** Ejecuta un comando mostrando su salida; si falla, detiene la publicación. */
function ejecutar(comando, carpeta) {
  console.log(`\n> ${comando}`);
  execSync(comando, { cwd: carpeta, stdio: 'inherit' });
}

function fallar(mensaje) {
  console.error(`\nNo se pudo publicar: ${mensaje}`);
  process.exit(1);
}

/** Plataforma .NET de esta computadora, para `--ejecutable` sin argumentos. */
function plataformaActual() {
  const so = { win32: 'win', darwin: 'osx', linux: 'linux' }[platform()];
  return `${so}-${arch() === 'arm64' ? 'arm64' : 'x64'}`;
}

// Argumentos: --ejecutable [plataformas...]
const argumentos = process.argv.slice(2);
const conEjecutable = argumentos.includes('--ejecutable');
const pedidas = argumentos.filter((a) => !a.startsWith('--'));
const plataformas = conEjecutable ? (pedidas.length ? pedidas : [plataformaActual()]) : [];
for (const p of plataformas) {
  if (!PLATAFORMAS.includes(p)) fallar(`plataforma desconocida "${p}". Opciones: ${PLATAFORMAS.join(', ')}.`);
}

// 1. Cadenas de conexión: se toman de la configuración local.
if (!existsSync(configLocal)) {
  fallar(`falta ${configLocal}. Créalo a partir de appsettings.Development.example.json (ver docu/DOCU.md §7).`);
}
const local = JSON.parse(readFileSync(configLocal, 'utf8'));
// Sin las dos cadenas la API publicada no arranca (D-75): mejor avisar aquí que con un error 500.30 en IIS.
const cadenas = local.ConnectionStrings ?? {};
for (const nombre of ['RestTEC', 'MongoDB']) {
  if (!cadenas[nombre] || cadenas[nombre].includes('REEMPLAZAR')) {
    fallar(`appsettings.Development.json no tiene ConnectionStrings:${nombre} (ver docu/DOCU.md §7).`);
  }
}
const produccion = `${JSON.stringify(
  { Jwt: { Clave: randomBytes(48).toString('base64') }, ConnectionStrings: cadenas },
  null,
  2,
)}\n`;

// 2. Web: build de producción.
ejecutar('npm ci', web);
ejecutar('npm run build', web);
const webCompilada = join(web, 'dist', 'restec-web', 'browser');
if (!existsSync(join(webCompilada, 'index.html'))) {
  fallar(`no se encontró la web compilada en ${webCompilada}.`);
}

/** Copia la web y la configuración de producción a una carpeta publicada. */
function completar(salida) {
  const wwwroot = join(salida, 'wwwroot');
  mkdirSync(wwwroot, { recursive: true });
  cpSync(webCompilada, wwwroot, { recursive: true });
  writeFileSync(join(salida, 'appsettings.Production.json'), produccion);
  // La configuración local de desarrollo no debe viajar en la publicación.
  rmSync(join(salida, 'appsettings.Development.json'), { force: true });
  rmSync(join(salida, 'appsettings.Development.example.json'), { force: true });
}

// 3. Carpeta para IIS: publicación dependiente del framework (portable).
const salidaIis = join(publish, 'RestTEC');
rmSync(salidaIis, { recursive: true, force: true });
ejecutar(`dotnet publish -c Release -o "${salidaIis}"`, api);
completar(salidaIis);
const listas = [`IIS: ${salidaIis}  (docu/DESPLIEGUE-IIS.md)`];

// 4. Ejecutables de doble clic (autocontenidos: no necesitan .NET instalado).
for (const p of plataformas) {
  const salida = join(publish, `RestTEC-${p}`);
  rmSync(salida, { recursive: true, force: true });
  ejecutar(`dotnet publish -c Release -r ${p} --self-contained true -p:PublishSingleFile=true -o "${salida}"`, api);
  completar(salida);
  rmSync(join(salida, 'web.config'), { force: true }); // solo lo usa IIS
  if (p.startsWith('win')) {
    writeFileSync(join(salida, 'Iniciar RestTEC.bat'), iniciadorWindows().replace(/\n/g, '\r\n')); // CRLF para cmd.exe
    listas.push(`Windows: ${join(salida, 'Iniciar RestTEC.bat')}`);
  } else {
    const iniciador = join(salida, p.startsWith('osx') ? 'Iniciar RestTEC.command' : 'iniciar-resttec.sh');
    writeFileSync(iniciador, iniciadorUnix());
    chmodSync(iniciador, 0o755);
    listas.push(`${p}: ${iniciador}`);
  }
}

console.log(`\nListo:\n${listas.map((l) => `  - ${l}`).join('\n')}\n`);

/** Iniciador de Windows: arranca RestTEC, muestra el link de la red y abre el navegador. */
function iniciadorWindows() {
  return `@echo off
rem Inicia RestTEC (web + API) en el puerto ${PUERTO}. Generado por scripts/publicar.mjs (D-69).
cd /d "%~dp0"
title RestTEC
echo.
echo  RestTEC esta iniciando...
echo    En esta computadora:   http://localhost:${PUERTO}
powershell -NoProfile -Command "$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1).IPAddress; Write-Host ('   En la misma red Wi-Fi: http://' + $ip + ':${PUERTO}')"
echo.
echo  Deja esta ventana abierta. Para detener RestTEC, cierrala o presiona Ctrl+C.
echo.
start "" http://localhost:${PUERTO}
RestTEC.Api.exe --urls http://0.0.0.0:${PUERTO}
pause
`;
}

/** Iniciador de Mac y Linux: arranca RestTEC, muestra el link de la red y abre el navegador. */
function iniciadorUnix() {
  return `#!/bin/bash
# Inicia RestTEC (web + API) en el puerto ${PUERTO}. Generado por scripts/publicar.mjs (D-69).
cd "$(dirname "$0")"
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')
echo
echo " RestTEC esta iniciando..."
echo "   En esta computadora:   http://localhost:${PUERTO}"
echo "   En la misma red Wi-Fi: http://\${IP:-<IP de esta computadora>}:${PUERTO}"
echo
echo " Deja esta ventana abierta. Para detener RestTEC, cierrala o presiona Ctrl+C."
echo
(sleep 2; (open "http://localhost:${PUERTO}" 2>/dev/null || xdg-open "http://localhost:${PUERTO}" 2>/dev/null)) &
./RestTEC.Api --urls http://0.0.0.0:${PUERTO}
`;
}
