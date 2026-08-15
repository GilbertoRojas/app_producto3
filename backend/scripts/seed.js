const path = require('path');
const { loadEnv } = require('../src/lib/env');

loadEnv(path.join(__dirname, '..', '.env'));

const passwordHash = require('../src/lib/passwordHash');
const abogadoRepository = require('../src/models/abogadoRepository');

async function seed() {
  const email = 'admin@despacho.com';
  const passwordPlano = 'Admin#2026';

  const existente = await abogadoRepository.buscarPorEmail(email);
  if (existente) {
    console.log('El usuario administrador ya existe. No se realizaron cambios.');
    return;
  }

  await abogadoRepository.crear({
    nombreCompleto: 'Administrador del Despacho',
    email,
    passwordHash: passwordHash.hash(passwordPlano),
    cedulaProfesional: 'ADMIN-0001',
    rol: 'admin',
  });

  console.log('Usuario administrador creado:');
  console.log(`  email:    ${email}`);
  console.log(`  password: ${passwordPlano}`);
}

seed().catch((err) => {
  console.error('Error al ejecutar el seed:', err);
  process.exit(1);
});
