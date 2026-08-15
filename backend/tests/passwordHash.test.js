const test = require('node:test');
const assert = require('node:assert/strict');
const passwordHash = require('../src/lib/passwordHash');

test('un password correcto se verifica exitosamente contra su hash', () => {
  const hash = passwordHash.hash('Admin#2026');
  assert.equal(passwordHash.verificar('Admin#2026', hash), true);
});

test('un password incorrecto es rechazado', () => {
  const hash = passwordHash.hash('Admin#2026');
  assert.equal(passwordHash.verificar('OtraClave123', hash), false);
});

test('dos hashes del mismo password son distintos (salting)', () => {
  const h1 = passwordHash.hash('Admin#2026');
  const h2 = passwordHash.hash('Admin#2026');
  assert.notEqual(h1, h2);
});
