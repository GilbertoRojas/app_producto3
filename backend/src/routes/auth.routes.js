const { Router } = require('../lib/httpKit');
const { limitarPeticiones } = require('../middleware/security');
const authController = require('../controllers/authController');

const router = new Router();

// Mecanismo de seguridad: limita intentos de login para mitigar fuerza bruta.
const loginLimiter = limitarPeticiones({
  ventanaMs: 15 * 60 * 1000,
  maximo: 10,
  mensaje: 'Demasiados intentos de inicio de sesión. Intente más tarde.',
});

router.post('/login', loginLimiter, authController.login);
router.post('/registrar', authController.registrar);

module.exports = router;
