/**
 * Mecanismos de seguridad a nivel HTTP — equivalentes funcionales de los
 * paquetes "helmet", "cors" y "express-rate-limit", implementados sobre el
 * módulo nativo `http` para no depender del registro npm en tiempo de
 * ejecución.
 */

/** Cabeceras HTTP de seguridad (equivalente a helmet). */
function cabecerasSeguras(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  next();
}

/** Control de CORS (equivalente a cors()). */
function cors(origenPermitido = '*') {
  return (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', origenPermitido);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    next();
  };
}

/**
 * Limitador de peticiones en memoria por IP (equivalente a
 * express-rate-limit). Mitiga ataques de fuerza bruta y abuso básico.
 */
function limitarPeticiones({ ventanaMs, maximo, mensaje }) {
  const registro = new Map();
  return (req, res, next) => {
    const ahora = Date.now();
    const clave = req.ip || 'desconocido';
    const entrada = registro.get(clave) || { conteo: 0, inicio: ahora };

    if (ahora - entrada.inicio > ventanaMs) {
      entrada.conteo = 0;
      entrada.inicio = ahora;
    }
    entrada.conteo += 1;
    registro.set(clave, entrada);

    if (entrada.conteo > maximo) {
      res.status(429).json({ error: mensaje || 'Demasiadas peticiones. Intente más tarde.' });
      return;
    }
    next();
  };
}

/** Registro de peticiones (equivalente a morgan). */
function logger(req, res, next) {
  const inicio = Date.now();
  res.on('finish', () => {
    // eslint-disable-next-line no-console
    console.log(`${req.method} ${req.path} ${res.statusCode} - ${Date.now() - inicio}ms`);
  });
  next();
}

module.exports = { cabecerasSeguras, cors, limitarPeticiones, logger };
