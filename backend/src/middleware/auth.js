const jwt = require('../lib/jwt');

/**
 * Mecanismo de seguridad: control de acceso restringido a abogados autorizados.
 * Verifica el token JWT enviado en el header Authorization: Bearer <token>.
 * Rechaza de forma absoluta tokens ausentes, expirados o manipulados.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Acceso denegado: token no proporcionado.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.abogado = payload; // { id, email, rol }
    return next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiradoError) {
      return res.status(401).json({ error: 'Sesión expirada, inicie sesión nuevamente.' });
    }
    return res.status(403).json({ error: 'Token inválido o manipulado.' });
  }
}

/**
 * Autorización basada en rol (RBAC) — restringe endpoints administrativos
 * (p. ej. consulta completa de auditoría) al rol 'admin'.
 */
function requireRole(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.abogado || !rolesPermitidos.includes(req.abogado.rol)) {
      return res.status(403).json({ error: 'No cuenta con permisos suficientes para esta operación.' });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
