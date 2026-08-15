const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('../src/lib/jwt');

const SECRETO = 'secreto-de-pruebas';

test('firma y verifica un token válido correctamente', () => {
  const token = jwt.sign({ id: 1, rol: 'abogado' }, SECRETO, { expiresIn: '1h' });
  const payload = jwt.verify(token, SECRETO);
  assert.equal(payload.id, 1);
  assert.equal(payload.rol, 'abogado');
});

test('rechaza un token con firma manipulada', () => {
  const token = jwt.sign({ id: 1 }, SECRETO, { expiresIn: '1h' });
  const partes = token.split('.');
  const tokenManipulado = `${partes[0]}.${partes[1]}.firmaInventada`;
  assert.throws(() => jwt.verify(tokenManipulado, SECRETO), jwt.TokenInvalidoError);
});

test('rechaza un token expirado', () => {
  const token = jwt.sign({ id: 1 }, SECRETO, { expiresIn: '-1s' });
  assert.throws(() => jwt.verify(token, SECRETO), jwt.TokenExpiradoError);
});

test('rechaza un token firmado con otro secreto', () => {
  const token = jwt.sign({ id: 1 }, 'otro-secreto', { expiresIn: '1h' });
  assert.throws(() => jwt.verify(token, SECRETO), jwt.TokenInvalidoError);
});
