const test = require('node:test');
const assert = require('node:assert/strict');
const { PagareFactory } = require('../src/services/pagareFactory');

test('Factory Method produce un PagareArrendamiento con su leyenda propia', () => {
  const pagare = PagareFactory.crear('arrendamiento', { nombre_deudor: 'X' });
  assert.equal(pagare.tipo, 'arrendamiento');
  assert.match(pagare.leyenda, /ARRENDAMIENTO/);
});

test('Factory Method produce un PagareMutuo con su leyenda propia', () => {
  const pagare = PagareFactory.crear('mutuo', { nombre_deudor: 'X' });
  assert.equal(pagare.tipo, 'mutuo');
  assert.match(pagare.leyenda, /MUTUO/);
});

test('Factory Method usa PagareBase ante un tipo desconocido', () => {
  const pagare = PagareFactory.crear('tipo-inexistente', { nombre_deudor: 'X' });
  assert.equal(pagare.tipo, 'general');
  assert.equal(pagare.leyenda, 'PAGARÉ');
});

test('Factory Method conserva los datos originales en la instancia', () => {
  const pagare = PagareFactory.crear('general', { monto_numero: 500, nombre_deudor: 'Ana' });
  assert.equal(pagare.monto_numero, 500);
  assert.equal(pagare.nombre_deudor, 'Ana');
});
