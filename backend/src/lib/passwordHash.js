const crypto = require('crypto');

/**
 * Hashing de contraseñas con scrypt (módulo nativo `crypto`, algoritmo
 * recomendado por OWASP cuando no se dispone de bcrypt/argon2). Equivalente
 * funcional del paquete "bcryptjs" usado en la propuesta original.
 * Formato de almacenamiento: scrypt$<salt-hex>$<hash-hex>
 */

function hash(passwordPlano) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivado = crypto.scryptSync(passwordPlano, salt, 64).toString('hex');
  return `scrypt$${salt}$${derivado}`;
}

function verificar(passwordPlano, hashAlmacenado) {
  if (!hashAlmacenado || !hashAlmacenado.startsWith('scrypt$')) return false;
  const [, salt, hashGuardado] = hashAlmacenado.split('$');
  const derivado = crypto.scryptSync(passwordPlano, salt, 64).toString('hex');
  const a = Buffer.from(derivado);
  const b = Buffer.from(hashGuardado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { hash, verificar };
