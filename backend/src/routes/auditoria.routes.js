const { Router } = require('../lib/httpKit');
const { requireAuth } = require('../middleware/auth');
const auditoriaController = require('../controllers/auditoriaController');

const router = new Router();
router.use(requireAuth);
router.get('/', auditoriaController.listar);

module.exports = router;
