const jwt = require('../lib/jwt');
const passwordHash = require('../lib/passwordHash');
const abogadoRepository = require('../models/abogadoRepository');
const auditoriaRepository = require('../models/auditoriaRepository');

async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Correo y contraseña son obligatorios.' });
  }

  const abogado = await abogadoRepository.buscarPorEmail(email);

  // Respuesta genérica para no revelar si el correo existe (mitigación de
  // enumeración de usuarios) — mecanismo de seguridad.
  if (!abogado || !passwordHash.verificar(password, abogado.password_hash)) {
    return res.status(401).json({ error: 'Credenciales inválidas.' });
  }

  const token = jwt.sign(
    { id: abogado.id, email: abogado.email, rol: abogado.rol, nombre: abogado.nombre_completo },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRATION || '8h' },
  );

  await auditoriaRepository.registrar({
    abogadoId: abogado.id,
    accion: 'LOGIN',
    detalle: `Inicio de sesión de ${abogado.email}`,
    ipOrigen: req.ip,
  });

  return res.json({
    token,
    abogado: { id: abogado.id, nombre: abogado.nombre_completo, email: abogado.email, rol: abogado.rol },
  });
}

function validarPasswordFuerte(password) {
  return typeof password === 'string'
    && password.length >= 8
    && /[A-Z]/.test(password)
    && /[0-9]/.test(password);
}

async function registrar(req, res) {
  const { nombreCompleto, email, password, cedulaProfesional } = req.body;

  if (!nombreCompleto || !email || !cedulaProfesional) {
    return res.status(400).json({ error: 'nombreCompleto, email y cedulaProfesional son obligatorios.' });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'El correo electrónico no tiene un formato válido.' });
  }
  if (!validarPasswordFuerte(password)) {
    return res.status(400).json({
      error: 'La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.',
    });
  }

  const existente = await abogadoRepository.buscarPorEmail(email);
  if (existente) {
    return res.status(409).json({ error: 'Ya existe un abogado registrado con ese correo.' });
  }

  const hash = passwordHash.hash(password);
  const nuevo = await abogadoRepository.crear({
    nombreCompleto, email, passwordHash: hash, cedulaProfesional,
  });
  return res.status(201).json(nuevo);
}

module.exports = { login, registrar };
