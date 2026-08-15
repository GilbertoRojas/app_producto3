const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { loadEnv } = require('../src/lib/env');

loadEnv(path.join(__dirname, '..', '.env'));

const { queryOne, queryMany, ejecutarEscrituraUna, ejecutarEscritura } = require('../src/config/db');

test('la capa de persistencia (psql) ejecuta un SELECT simple', () => {
  const fila = queryOne('SELECT 1 AS uno, 2 AS dos');
  assert.deepEqual(fila, { uno: 1, dos: 2 });
});

test('los parámetros con comillas simples se escapan de forma segura (anti SQL-injection)', () => {
  const fila = queryOne("SELECT :'texto' AS resultado", { texto: "O'Brien'; DROP TABLE abogados; --" });
  assert.equal(fila.resultado, "O'Brien'; DROP TABLE abogados; --");
});

test('queryMany regresa múltiples filas', () => {
  const filas = queryMany('SELECT * FROM (VALUES (1),(2),(3)) AS t(n) ORDER BY n');
  assert.equal(filas.length, 3);
  assert.deepEqual(filas.map((f) => f.n), [1, 2, 3]);
});

test('ejecutarEscrituraUna inserta un registro real y lo regresa (con limpieza posterior)', () => {
  const emailPrueba = `temp_${Date.now()}@prueba.com`;
  const insertado = ejecutarEscrituraUna(
    `INSERT INTO abogados (nombre_completo, email, password_hash, cedula_profesional, rol)
     VALUES (:'nombre', :'email', 'hash-de-prueba', 'TEST-0001', 'abogado') RETURNING *`,
    { nombre: 'Abogado de Prueba', email: emailPrueba },
  );
  assert.equal(insertado.email, emailPrueba);

  const encontrado = queryOne("SELECT * FROM abogados WHERE email = :'email'", { email: emailPrueba });
  assert.equal(encontrado.id, insertado.id);

  // Limpieza
  ejecutarEscritura("DELETE FROM abogados WHERE email = :'email' RETURNING id", { email: emailPrueba });
  const yaNoExiste = queryOne("SELECT * FROM abogados WHERE email = :'email'", { email: emailPrueba });
  assert.equal(yaNoExiste, null);
});
