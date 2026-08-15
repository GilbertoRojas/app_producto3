const auditoriaRepository = require('../models/auditoriaRepository');

async function listar(req, res) {
  const registros = await auditoriaRepository.listar({
    abogadoId: req.abogado.id,
    rol: req.abogado.rol,
    pagareId: req.query.pagareId,
  });
  return res.json(registros);
}

module.exports = { listar };
