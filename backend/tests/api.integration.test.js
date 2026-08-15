const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

const PORT = 3099;
const BASE = `http://localhost:${PORT}/api`;
let proceso;

function esperar(ms) { return new Promise((resolve) => { setTimeout(resolve, ms); }); }

test.before(async () => {
  proceso = spawn('node', ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'pipe',
  });
  // Espera activa a que el servidor esté disponible.
  for (let intento = 0; intento < 30; intento += 1) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch {
      // servidor aún no listo
    }
    await esperar(200);
  }
  throw new Error('El servidor de pruebas no inició a tiempo.');
});

test.after(() => {
  if (proceso) proceso.kill();
});

test('GET /api/health responde ok', async () => {
  const res = await fetch(`${BASE}/health`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.status, 'ok');
});

test('flujo completo: registro -> login -> crear pagaré -> consultar -> auditoría', async () => {
  const email = `flujo_${Date.now()}@despacho.com`;

  const registro = await fetch(`${BASE}/auth/registrar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombreCompleto: 'Abogado Flujo E2E', email, password: 'Segura123', cedulaProfesional: 'CED-E2E',
    }),
  });
  assert.equal(registro.status, 201);

  const login = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Segura123' }),
  });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  assert.ok(token);

  const sinToken = await fetch(`${BASE}/pagares`);
  assert.equal(sinToken.status, 401);

  const crear = await fetch(`${BASE}/pagares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      tipo: 'mutuo',
      numero_expediente: `2026-MU-${Date.now()}`,
      nombre_deudor: 'Deudor de Prueba',
      nombre_beneficiario: 'Beneficiario de Prueba',
      monto_numero: 2500,
      lugar_suscripcion: 'Puebla',
      fecha_suscripcion: '2026-08-14',
      lugar_pago: 'Puebla',
      fecha_vencimiento: '2026-10-01',
    }),
  });
  const pagareCreado = await crear.json();
  assert.equal(crear.status, 201, JSON.stringify(pagareCreado));
  assert.equal(pagareCreado.cumple_articulo_170, true);
  assert.ok(pagareCreado.pdf_ruta);

  const listado = await fetch(`${BASE}/pagares`, { headers: { Authorization: `Bearer ${token}` } });
  const pagares = await listado.json();
  assert.equal(listado.status, 200);
  assert.ok(pagares.some((p) => p.id === pagareCreado.id));

  const auditoria = await fetch(`${BASE}/auditoria`, { headers: { Authorization: `Bearer ${token}` } });
  const registros = await auditoria.json();
  assert.equal(auditoria.status, 200);
  assert.ok(registros.some((r) => r.accion === 'CREACION_PAGARE'));

  const pdf = await fetch(`${BASE}/pagares/${pagareCreado.id}/pdf`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
});

test('rechaza la creación de un pagaré sin campos obligatorios (LGTOC Art. 170)', async () => {
  const email = `incompleto_${Date.now()}@despacho.com`;
  await fetch(`${BASE}/auth/registrar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombreCompleto: 'Abogado Incompleto', email, password: 'Segura123', cedulaProfesional: 'CED-INC',
    }),
  });
  const login = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Segura123' }),
  });
  const { token } = await login.json();

  const crear = await fetch(`${BASE}/pagares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ numero_expediente: 'INCOMPLETO' }),
  });
  assert.equal(crear.status, 400);
});
