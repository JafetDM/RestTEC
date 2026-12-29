#!/usr/bin/env node
/**
 * Administra las bases de datos de desarrollo de RestTEC (SQL Server y MongoDB en Docker, US01).
 *
 * Uso (desde la raíz del repositorio, en Mac, Linux o Windows):
 *   node scripts/bd.mjs reiniciar                     → borra y crea las BD: SQL Server 00 a 05 y MongoDB 01 a 02
 *   node scripts/bd.mjs reiniciar --sin-datos-prueba  → sin datos de prueba (SQL Server 00 a 04, MongoDB 01)
 *   node scripts/bd.mjs probar                        → pruebas de triggers, vistas y feedback
 *   node scripts/bd.mjs sql "SELECT * FROM VW_PLATO"  → ejecuta una consulta en RestTEC
 *
 * Requisitos: Node.js y los dos contenedores levantados (`docker compose up -d`, ver docker-compose.yml).
 *
 * Contraseña de los usuarios de prueba: los scripts 02 y 05 reciben el hash en la variable
 * HASH_PRUEBA. Se busca, en este orden:
 *   1. La variable de entorno HASH_PRUEBA.
 *   2. HASH_PRUEBA en el archivo .env de la raíz (local, ignorado por git), entre comillas simples.
 *   3. El primer ContrasenaHash de "UsuariosPrueba" en api/RestTEC.Api/appsettings.Development.json
 *      (configuración anterior a US02; se acepta para no obligar a migrar de inmediato).
 * El hash nunca se muestra en pantalla.
 *
 * Por qué Node y no un script de bash o PowerShell: corre igual en los tres sistemas, y los
 * comandos se lanzan sin pasar por una terminal (spawnSync con lista de argumentos), así que
 * no hay problemas de comillas ni con el '$' que trae el hash.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const carpetaSql = join(raiz, 'db', 'sqlserver');
const carpetaMongo = join(raiz, 'db', 'mongodb');
const configApi = join(raiz, 'api', 'RestTEC.Api', 'appsettings.Development.json');
const archivoEnv = join(raiz, '.env');
const CONTENEDOR = 'resttec-sqlserver';
const DESTINO = '/tmp/resttec-sql';
const CONTENEDOR_MONGO = 'resttec-mongodb';
const DESTINO_MONGO = '/tmp/resttec-mongo';
const SQLCMD = '/opt/mssql-tools18/bin/sqlcmd';

const SCRIPTS = [
  '00-crear-bd.sql',
  '01-esquema.sql',
  '02-datos-iniciales.sql',
  '03-triggers.sql',
  '04-vistas.sql',
  '05-datos-prueba.sql',
];
const PRUEBAS = ['pruebas/pruebas-triggers.sql', 'pruebas/pruebas-vistas.sql'];
const SCRIPTS_MONGO = ['01-coleccion-feedback.js', '02-datos-prueba.js'];
const PRUEBAS_MONGO = ['pruebas/pruebas-feedback.js'];

/**
 * Pedidos ENTREGADO con su restaurante, cliente y platos, en JSON. Las pruebas de MongoDB lo
 * usan para revisar que cada feedback corresponda a un pedido real (MongoDB no ve SQL Server).
 */
const CONSULTA_PEDIDOS_ENTREGADOS = `SET NOCOUNT ON;
SELECT (SELECT p.Id_pedido, p.Id_restaurante, p.Cedula_cliente,
               JSON_QUERY('[' + STRING_AGG(CAST(i.Id_plato AS VARCHAR(10)), ',') + ']') AS Platos
        FROM PEDIDO p JOIN INCLUYE i ON i.Id_pedido = p.Id_pedido
        WHERE p.Estado = 'ENTREGADO'
        GROUP BY p.Id_pedido, p.Id_restaurante, p.Cedula_cliente
        FOR JSON PATH)`;

function fallar(mensaje) {
  console.error(`\n✗ ${mensaje}`);
  process.exit(1);
}

/** Ejecuta un programa sin terminal intermedia y devuelve su salida. */
function ejecutar(programa, argumentos, opciones = {}) {
  const r = spawnSync(programa, argumentos, { encoding: 'utf8', ...opciones });
  if (r.error?.code === 'ENOENT') {
    fallar(`No se encontró "${programa}". ¿Está instalado y en el PATH?`);
  }
  return r;
}

/** Comprueba que un contenedor exista, esté corriendo y responda (healthcheck de docker-compose.yml). */
function verificarContenedor(contenedor = CONTENEDOR) {
  const r = ejecutar('docker', ['inspect', '-f', '{{.State.Status}} {{.State.Health.Status}}', contenedor]);
  if (r.status !== 0) {
    fallar(`No existe el contenedor ${contenedor}. Levántalo con: docker compose up -d`);
  }
  const [estado, salud] = r.stdout.trim().split(' ');
  if (estado !== 'running') {
    fallar(`El contenedor ${contenedor} está detenido (${estado}). Inícialo con: docker compose start`);
  }
  if (salud !== 'healthy') {
    fallar(`${contenedor} todavía está arrancando (${salud}). Espera unos segundos y vuelve a intentar.`);
  }
}

/** Lee una variable del archivo .env (formato NOMBRE=valor, con o sin comillas). */
function leerDeEnv(nombre) {
  if (!existsSync(archivoEnv)) return undefined;
  for (const linea of readFileSync(archivoEnv, 'utf8').split(/\r?\n/)) {
    const m = linea.match(new RegExp(`^\\s*${nombre}\\s*=\\s*(.*)$`));
    if (m) return m[1].trim().replace(/^(['"])(.*)\1$/, '$2') || undefined;
  }
  return undefined;
}

/** Busca el hash de los usuarios de prueba (ver el comentario del inicio). */
function obtenerHash() {
  const esHash = (h) => typeof h === 'string' && h.startsWith('PBKDF2-SHA256$');
  if (process.env.HASH_PRUEBA) {
    console.log('Contraseña de prueba: variable de entorno HASH_PRUEBA.');
    return process.env.HASH_PRUEBA;
  }
  const enEnv = leerDeEnv('HASH_PRUEBA');
  if (esHash(enEnv)) {
    console.log('Contraseña de prueba: HASH_PRUEBA del archivo .env.');
    return enEnv;
  }
  if (existsSync(configApi)) {
    let config;
    try {
      config = JSON.parse(readFileSync(configApi, 'utf8'));
    } catch {
      fallar(`${configApi} no es un JSON válido.`);
    }
    const hash = config.UsuariosPrueba?.find((u) => esHash(u.ContrasenaHash))?.ContrasenaHash;
    if (hash) {
      console.log('Contraseña de prueba: UsuariosPrueba de appsettings.Development.json (configuración anterior; pásala a .env).');
      return hash;
    }
  }
  fallar(
    'No hay hash para la contraseña de los usuarios de prueba (docu/DOCU.md §7).\n' +
      '  1. Genera el hash:  cd api/RestTEC.Api && dotnet run --no-launch-profile -- hash "TuContraseña"\n' +
      "  2. Agrégalo al .env de la raíz, entre comillas simples:  HASH_PRUEBA='PBKDF2-SHA256$...'",
  );
}

/** Copia una carpeta de scripts al contenedor (siempre la versión actual de los scripts). */
function copiarScripts(carpeta = carpetaSql, contenedor = CONTENEDOR, destino = DESTINO) {
  ejecutar('docker', ['exec', contenedor, 'rm', '-rf', destino]);
  // "carpeta/." copia el contenido de la carpeta; sep es "/" o "\\" según el sistema.
  const r = ejecutar('docker', ['cp', `${carpeta}${sep}.`, `${contenedor}:${destino}`]);
  if (r.status !== 0) fallar(`No se pudieron copiar los scripts al contenedor ${contenedor}:\n${r.stderr}`);
}

/**
 * Ejecuta sqlcmd dentro del contenedor.
 * La contraseña de sa y el hash viajan como variables de entorno: no aparecen en el comando ni en
 * la salida. El hash NO se pasa con "-v HASH_PRUEBA=...": sqlcmd corta el valor de -v en el primer
 * '=' y el hash trae '=' (relleno base64 de la sal), así que se guardaba recortado y nadie podía
 * iniciar sesión. sqlcmd también toma las variables de entorno como variables de script, así que
 * $(HASH_PRUEBA) en 02 y 05 recibe el valor completo.
 *   -b: detenerse ante el primer error   -I: QUOTED_IDENTIFIER ON   -f 65001: UTF-8 (tildes)
 *   -C: confiar en el certificado del servidor (desarrollo local)
 */
function sqlcmd(argumentosSql, hash = '') {
  const comando = `${SQLCMD} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -I -W -f 65001 ${argumentosSql}`;
  const r = ejecutar('docker', ['exec', '-e', `HASH_PRUEBA=${hash}`, CONTENEDOR, 'bash', '-c', comando]);
  // "Changed database context" lo imprime cada USE; no aporta nada.
  const salida = `${r.stdout}${r.stderr}`
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('Changed database context'))
    .join('\n');
  return { ok: r.status === 0, salida };
}

/**
 * Ejecuta un script con mongosh dentro del contenedor de MongoDB, con el usuario root de
 * docker-compose.yml. Igual que en sqlcmd, la contraseña la expande el bash del contenedor.
 * `entorno` son variables extra para el script (las lee con process.env).
 */
function mongosh(script, entorno = {}) {
  const comando =
    'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" ' +
    `--authenticationDatabase admin ${DESTINO_MONGO}/${script}`;
  const variables = Object.entries(entorno).flatMap(([k, v]) => ['-e', `${k}=${v}`]);
  const r = ejecutar('docker', ['exec', ...variables, CONTENEDOR_MONGO, 'bash', '-c', comando]);
  return { ok: r.status === 0, salida: `${r.stdout}${r.stderr}`.trim() };
}

/**
 * Ejecuta una consulta FOR JSON en RestTEC y devuelve el arreglo JSON como texto, o falla.
 * -y 0 evita que sqlcmd recorte el texto largo; el encabezado de la columna se descarta
 * tomando solo lo que va del primer '[' al último ']'.
 */
function consultaJson(consulta) {
  const comando = `${SQLCMD} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -I -y 0 -f 65001 -d RestTEC -Q "$CONSULTA"`;
  const r = ejecutar('docker', ['exec', '-e', `CONSULTA=${consulta}`, CONTENEDOR, 'bash', '-c', comando]);
  if (r.status !== 0) fallar(`Falló la consulta a SQL Server:\n${r.stdout}${r.stderr}`);
  const inicio = r.stdout.indexOf('[');
  const fin = r.stdout.lastIndexOf(']');
  return inicio >= 0 && fin > inicio ? r.stdout.slice(inicio, fin + 1).replace(/\s+/g, ' ') : '[]';
}

function reiniciar(sinDatosPrueba) {
  const scripts = sinDatosPrueba ? SCRIPTS.slice(0, -1) : SCRIPTS;
  const scriptsMongo = sinDatosPrueba ? SCRIPTS_MONGO.slice(0, -1) : SCRIPTS_MONGO;
  verificarContenedor();
  verificarContenedor(CONTENEDOR_MONGO);
  const hash = obtenerHash();
  copiarScripts();
  copiarScripts(carpetaMongo, CONTENEDOR_MONGO, DESTINO_MONGO);
  console.log('Se borran y se crean de nuevo las bases de datos RestTEC (SQL Server y MongoDB).\n');
  for (const script of scripts) {
    const inicio = Date.now();
    const { ok, salida } = sqlcmd(`-i ${DESTINO}/${script}`, hash);
    if (!ok) fallar(`Falló ${script}:\n${salida}`);
    console.log(`✓ ${script} (${((Date.now() - inicio) / 1000).toFixed(1)} s)`);
    if (salida) console.log(salida);
  }
  for (const script of scriptsMongo) {
    const { ok, salida } = mongosh(script);
    if (!ok) fallar(`Falló mongodb/${script}:\n${salida}`);
    console.log(`✓ mongodb/${script}${salida ? `: ${salida}` : ''}`);
  }
  console.log(`\nBases de datos listas${sinDatosPrueba ? ' (sin datos de prueba)' : ''}.`);
}

function probar() {
  verificarContenedor();
  verificarContenedor(CONTENEDOR_MONGO);
  copiarScripts();
  copiarScripts(carpetaMongo, CONTENEDOR_MONGO, DESTINO_MONGO);
  let fallas = 0;
  for (const script of PRUEBAS) {
    console.log(`\n=== ${script}`);
    const { ok, salida } = sqlcmd(`-i ${DESTINO}/${script}`);
    console.log(salida);
    if (!ok) fallar(`Error al ejecutar ${script}. ¿Corriste antes "node scripts/bd.mjs reiniciar"?`);
    fallas += salida.split('\n').filter((l) => l.startsWith('FALLA')).length;
  }
  const pedidosEntregados = consultaJson(CONSULTA_PEDIDOS_ENTREGADOS);
  for (const script of PRUEBAS_MONGO) {
    console.log(`\n=== mongodb/${script}`);
    const { ok, salida } = mongosh(script, { PEDIDOS_JSON: pedidosEntregados });
    console.log(salida);
    if (!ok) fallar(`Error al ejecutar mongodb/${script}. ¿Corriste antes "node scripts/bd.mjs reiniciar"?`);
    fallas += salida.split('\n').filter((l) => l.startsWith('FALLA')).length;
  }
  if (fallas > 0) fallar(`${fallas} prueba(s) fallaron.`);
  console.log('\n✓ Todas las pruebas pasaron. Revisa arriba que las vistas y el Top 10 de feedback den lo esperado.');
}

function consultar(consulta) {
  if (!consulta) fallar('Falta la consulta. Ejemplo: node scripts/bd.mjs sql "SELECT * FROM VW_PLATO"');
  verificarContenedor();
  // La consulta viaja como variable de entorno, igual que el hash: sin problemas de comillas.
  const comando = `${SQLCMD} -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -C -b -I -W -f 65001 -d RestTEC -Q "$CONSULTA"`;
  const r = ejecutar('docker', ['exec', '-e', `CONSULTA=SET NOCOUNT ON; ${consulta}`, CONTENEDOR, 'bash', '-c', comando]);
  console.log(`${r.stdout}${r.stderr}`.trim());
  if (r.status !== 0) process.exit(1);
}

const [comando, ...resto] = process.argv.slice(2);
switch (comando) {
  case 'reiniciar':
    reiniciar(resto.includes('--sin-datos-prueba'));
    break;
  case 'probar':
    probar();
    break;
  case 'sql':
    consultar(resto.join(' '));
    break;
  default:
    console.log(
      'Uso:\n' +
        '  node scripts/bd.mjs reiniciar [--sin-datos-prueba]\n' +
        '  node scripts/bd.mjs probar\n' +
        '  node scripts/bd.mjs sql "SELECT ..."',
    );
    process.exit(comando ? 1 : 0);
}
