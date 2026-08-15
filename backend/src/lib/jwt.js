const crypto = require('crypto');

/**
 * Implementación mínima de JSON Web Tokens (HS256) usando el módulo nativo
 * `crypto` de Node.js — equivalente funcional del paquete "jsonwebtoken",
 * usado como mecanismo de seguridad para el control de acceso (login) y
 * la autorización de los endpoints propios.
 */

function base64url(input) {
  return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(input) {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf-8');
}

function parseExpiracion(exp) {
  if (typeof exp === 'number') return exp;
  const match = /^(-?\d+)([smhd])$/.exec(String(exp));
  if (!match) return 3600;
  const valor = Number(match[1]);
  const unidades = { s: 1, m: 60, h: 3600, d: 86400 };
  return valor * unidades[match[2]];
}

function sign(payload, secret, { expiresIn = '8h' } = {}) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const ahora = Math.floor(Date.now() / 1000);
  const cuerpo = { ...payload, iat: ahora, exp: ahora + parseExpiracion(expiresIn) };

  const encabezadoB64 = base64url(JSON.stringify(header));
  const cuerpoB64 = base64url(JSON.stringify(cuerpo));
  const firma = crypto
    .createHmac('sha256', secret)
    .update(`${encabezadoB64}.${cuerpoB64}`)
    .digest('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  return `${encabezadoB64}.${cuerpoB64}.${firma}`;
}

class TokenExpiradoError extends Error {}
class TokenInvalidoError extends Error {}

function verify(token, secret) {
  const partes = String(token).split('.');
  if (partes.length !== 3) throw new TokenInvalidoError('Formato de token inválido.');
  const [encabezadoB64, cuerpoB64, firma] = partes;

  const firmaEsperada = crypto
    .createHmac('sha256', secret)
    .update(`${encabezadoB64}.${cuerpoB64}`)
    .digest('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  const firmaBuf = Buffer.from(firma);
  const esperadaBuf = Buffer.from(firmaEsperada);
  if (firmaBuf.length !== esperadaBuf.length || !crypto.timingSafeEqual(firmaBuf, esperadaBuf)) {
    throw new TokenInvalidoError('Firma del token inválida (posible manipulación).');
  }

  const payload = JSON.parse(base64urlDecode(cuerpoB64));
  if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
    throw new TokenExpiradoError('El token ha expirado.');
  }
  return payload;
}

module.exports = { sign, verify, TokenExpiradoError, TokenInvalidoError };
