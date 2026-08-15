const fs = require('fs');
const { generarPagare } = require('../services/pagareService');
const pagareRepository = require('../models/pagareRepository');

async function crear(req, res) {
  try {
    const { tipo = 'general', ...datos } = req.body;
    const pagare = await generarPagare({
      tipo,
      datos,
      abogadoId: req.abogado.id,
      ipOrigen: req.ip,
    });
    return res.status(201).json(pagare);
  } catch (err) {
    if (err.status === 422) {
      return res.status(422).json({ error: err.message, detalles: err.detalles });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ error: 'Error interno al generar el pagaré.' });
  }
}

async function listar(req, res) {
  const { expediente, desde, hasta } = req.query;
  const pagares = await pagareRepository.listar({
    abogadoId: req.abogado.id,
    rol: req.abogado.rol,
    numeroExpediente: expediente,
    desde,
    hasta,
  });
  return res.json(pagares);
}

async function obtener(req, res) {
  const pagare = await pagareRepository.buscarPorId(req.params.id);
  if (!pagare) return res.status(404).json({ error: 'Pagaré no encontrado.' });
  if (req.abogado.rol !== 'admin' && pagare.abogado_id !== req.abogado.id) {
    return res.status(403).json({ error: 'No autorizado para consultar este pagaré.' });
  }
  return res.json(pagare);
}

async function descargarPdf(req, res) {
  const pagare = await pagareRepository.buscarPorId(req.params.id);
  if (!pagare) return res.status(404).json({ error: 'Pagaré no encontrado.' });
  if (req.abogado.rol !== 'admin' && pagare.abogado_id !== req.abogado.id) {
    return res.status(403).json({ error: 'No autorizado para descargar este documento.' });
  }
  if (!pagare.pdf_ruta || !fs.existsSync(pagare.pdf_ruta)) {
    return res.status(404).json({ error: 'El archivo PDF no está disponible.' });
  }
  return res.download(pagare.pdf_ruta, `pagare-${pagare.numero_expediente}.pdf`);
}

module.exports = { crear, listar, obtener, descargarPdf };
