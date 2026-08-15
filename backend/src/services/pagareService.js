const { PagareFactory } = require('./pagareFactory');
const { validarArticulo170 } = require('./lgtocValidator');
const { convertirMontoALetras } = require('./numberConversionService');
const { generarPdfPagare } = require('./pdfService');
const pagareRepository = require('../models/pagareRepository');

/**
 * Orquesta el caso de uso completo "generar pagaré":
 *  1. Construye la entidad con el Factory Method según el tipo de negocio.
 *  2. Consulta el Web Service de terceros para obtener el monto en letras.
 *  3. Valida el cumplimiento del Artículo 170 LGTOC (pruebas funcionales).
 *  4. Persiste el pagaré + registro de auditoría de forma atómica (Repository).
 *  5. Genera el PDF final y actualiza la ruta en la base de datos.
 */
async function generarPagare({ tipo, datos, abogadoId, ipOrigen }) {
  const conversion = await convertirMontoALetras(datos.monto_numero);

  const pagareCandidato = PagareFactory.crear(tipo, {
    ...datos,
    monto_letra: datos.monto_letra || conversion.monto_letra,
  });

  const { cumple, errores } = validarArticulo170(pagareCandidato);
  if (!cumple) {
    const error = new Error('El pagaré no cumple con el Artículo 170 de la LGTOC.');
    error.status = 422;
    error.detalles = errores;
    throw error;
  }
  pagareCandidato.cumple_articulo_170 = true;

  const pagareGuardado = await pagareRepository.crearConAuditoria(pagareCandidato, abogadoId, ipOrigen);

  const rutaPdf = await generarPdfPagare({ ...pagareGuardado, leyenda: pagareCandidato.leyenda });
  await pagareRepository.actualizarRutaPdf(pagareGuardado.id, rutaPdf);

  return {
    ...pagareGuardado,
    pdf_ruta: rutaPdf,
    fuente_conversion: conversion.fuente,
  };
}

module.exports = { generarPagare };
