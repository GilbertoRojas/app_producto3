const { spawnSync } = require('child_process');

/**
 * Nivel de Persistencia (Arquitectura de 3 niveles — Producto 1).
 *
 * Acceso a PostgreSQL mediante el cliente oficial `psql` invocado como
 * subproceso (child_process), en lugar del driver npm "pg". Esta decisión
 * se tomó para que la capa de datos funcione sin depender del registro npm
 * en tiempo de ejecución, aislada detrás del patrón Repository de modo que
 * pueda sustituirse por el driver "pg" sin tocar controladores ni servicios.
 *
 * Seguridad: los parámetros se envían como variables de psql (`-v`) y se
 * interpolan en el SQL con la sintaxis `:'variable'`, que psql sustituye
 * como literal SQL correctamente escapado (protección equivalente a un
 * query parametrizado, evitando inyección SQL).
 */

function ejecutarPsql(sqlEnvueltoConCTE, variables = {}) {
  const args = [
    '-h', process.env.DB_HOST,
    '-p', String(process.env.DB_PORT || 5432),
    '-U', process.env.DB_USER,
    '-d', process.env.DB_NAME,
    '-X', '-q', '-t', '-A',
    '--no-psqlrc',
  ];

  Object.entries(variables).forEach(([clave, valor]) => {
    args.push('-v', `${clave}=${valor === null || valor === undefined ? '' : String(valor)}`);
  });

  // Importante: la interpolación de variables (:'var') de psql solo se
  // aplica al SQL leído del buffer de entrada (stdin/-f), NO al que se pasa
  // con -c. Por ello el SQL se envía por stdin en lugar de usar -c.
  const resultado = spawnSync('psql', args, {
    env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD },
    encoding: 'utf-8',
    input: `${sqlEnvueltoConCTE}\n`,
    maxBuffer: 10 * 1024 * 1024,
  });

  if (resultado.error) {
    throw new Error(`No fue posible ejecutar psql: ${resultado.error.message}`);
  }
  if (resultado.status !== 0) {
    throw new Error(`Error de base de datos: ${resultado.stderr.trim()}`);
  }
  return resultado.stdout;
}

function parsearFilas(salida) {
  return salida
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

/**
 * Ejecuta SQL ya preparado por el llamante para producir directamente
 * filas `row_to_json` (usado por sentencias con múltiples CTEs
 * encadenados, como el alta atómica de un pagaré junto con su registro de
 * auditoría — PostgreSQL no permite anidar un WITH con escritura dentro de
 * otro CTE, por lo que ese SQL debe construir su propio SELECT final).
 */
function ejecutarRaw(sql, variables = {}) {
  return parsearFilas(ejecutarPsql(sql, variables));
}

/** Ejecuta una sentencia SELECT simple (sin WITH propio) y devuelve todas las filas como objetos JS. */
function queryMany(sql, variables = {}) {
  const envuelto = `SELECT row_to_json(fila) FROM (${sql}) fila`;
  return ejecutarRaw(envuelto, variables);
}

/** Igual que queryMany pero regresa solo la primera fila (o null). */
function queryOne(sql, variables = {}) {
  const filas = queryMany(sql, variables);
  return filas[0] || null;
}

/**
 * Ejecuta una sentencia de escritura simple (INSERT/UPDATE/DELETE ...
 * RETURNING, sin WITH propio) envolviéndola en un CTE. Una única sentencia
 * SQL en PostgreSQL —incluso con CTEs— es siempre atómica.
 */
function ejecutarEscritura(sql, variables = {}) {
  const envuelto = `WITH resultado_cte AS (${sql}) SELECT row_to_json(resultado_cte) FROM resultado_cte`;
  return ejecutarRaw(envuelto, variables);
}

function ejecutarEscrituraUna(sql, variables = {}) {
  return ejecutarEscritura(sql, variables)[0] || null;
}

module.exports = {
  queryMany, queryOne, ejecutarEscritura, ejecutarEscrituraUna, ejecutarRaw,
};
