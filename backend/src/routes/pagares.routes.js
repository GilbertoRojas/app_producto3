const { Router } = require('../lib/httpKit');
const { requireAuth } = require('../middleware/auth');
const pagareController = require('../controllers/pagareController');

const router = new Router();
router.use(requireAuth);

const CAMPOS_REQUERIDOS = [
  'numero_expediente', 'nombre_deudor', 'nombre_beneficiario',
  'monto_numero', 'lugar_suscripcion', 'fecha_suscripcion',
  'lugar_pago', 'fecha_vencimiento',
];

function validarCamposPagare(req, res, next) {
  const faltantes = CAMPOS_REQUERIDOS.filter((campo) => {
    const valor = req.body[campo];
    return valor === undefined || valor === null || String(valor).trim() === '';
  });
  if (faltantes.length > 0) {
    return res.status(400).json({ error: 'Campos obligatorios faltantes.', campos: faltantes });
  }
  if (Number.isNaN(Number(req.body.monto_numero)) || Number(req.body.monto_numero) <= 0) {
    return res.status(400).json({ error: 'monto_numero debe ser un número mayor a cero.' });
  }
  if (Number.isNaN(Date.parse(req.body.fecha_suscripcion)) || Number.isNaN(Date.parse(req.body.fecha_vencimiento))) {
    return res.status(400).json({ error: 'Las fechas deben tener formato ISO 8601 (YYYY-MM-DD).' });
  }
  return next();
}

router.post('/', validarCamposPagare, pagareController.crear);
router.get('/', pagareController.listar);
router.get('/:id/pdf', pagareController.descargarPdf);
router.get('/:id', pagareController.obtener);

module.exports = router;
