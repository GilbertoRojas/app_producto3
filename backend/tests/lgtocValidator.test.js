const test = require('node:test');
const assert = require('node:assert/strict');
const { validarArticulo170 } = require('../src/services/lgtocValidator');

const pagareValido = {
  numero_expediente: '2026-AR-15',
  nombre_deudor: 'Juan Pérez',
  nombre_beneficiario: 'Despacho de Abogados S.C.',
  monto_numero: 15000,
  monto_letra: 'QUINCE MIL PESOS 00/100 M.N.',
  lugar_pago: 'Puebla, Puebla',
  fecha_vencimiento: '2026-12-01',
  lugar_suscripcion: 'Puebla, Puebla',
  fecha_suscripcion: '2026-08-14',
};

test('un pagaré con todos los campos del Art. 170 LGTOC es válido', () => {
  const { cumple, errores } = validarArticulo170(pagareValido);
  assert.equal(cumple, true);
  assert.deepEqual(errores, []);
});

test('rechaza un pagaré sin monto (falta promesa incondicional de pago)', () => {
  const { cumple, errores } = validarArticulo170({ ...pagareValido, monto_numero: 0 });
  assert.equal(cumple, false);
  assert.ok(errores.some((e) => e.includes('promesa incondicional')));
});

test('rechaza un pagaré sin nombre de beneficiario', () => {
  const { cumple, errores } = validarArticulo170({ ...pagareValido, nombre_beneficiario: '' });
  assert.equal(cumple, false);
  assert.ok(errores.some((e) => e.includes('persona a quien ha de hacerse el pago')));
});

test('rechaza un pagaré sin lugar de pago', () => {
  const { cumple, errores } = validarArticulo170({ ...pagareValido, lugar_pago: '' });
  assert.equal(cumple, false);
  assert.ok(errores.some((e) => e.includes('lugar del pago')));
});

test('rechaza un pagaré sin fecha de vencimiento (falta la época del pago)', () => {
  const { cumple, errores } = validarArticulo170({ ...pagareValido, fecha_vencimiento: null });
  assert.equal(cumple, false);
  assert.ok(errores.some((e) => e.includes('época')));
});

test('rechaza un pagaré sin firma representada (nombre del deudor)', () => {
  const { cumple, errores } = validarArticulo170({ ...pagareValido, nombre_deudor: '' });
  assert.equal(cumple, false);
  assert.ok(errores.some((e) => e.includes('firma')));
});
