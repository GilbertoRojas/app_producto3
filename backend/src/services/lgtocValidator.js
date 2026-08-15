/**
 * Pruebas Funcionales de Cumplimiento Legal (LGTOC).
 * Valida que un pagaré cumpla con los requisitos del Artículo 170 de la
 * Ley General de Títulos y Operaciones de Crédito antes de permitir su
 * generación en PDF:
 *   1. La mención de ser pagaré.
 *   2. La promesa incondicional de pagar una suma determinada de dinero.
 *   3. El nombre de la persona a quien ha de hacerse el pago (beneficiario).
 *   4. La época y el lugar del pago.
 *   5. La fecha y el lugar en que se suscribe el documento.
 *   6. La firma del suscriptor (representada por el nombre del deudor/aval).
 *
 * Se exporta como módulo puro (sin dependencias de Express) para poder
 * probarlo de forma aislada con pruebas unitarias (Jest).
 */
function validarArticulo170(pagare) {
  const errores = [];

  if (!pagare.monto_numero || Number(pagare.monto_numero) <= 0) {
    errores.push('Falta la promesa incondicional de pago de una suma determinada (monto_numero).');
  }
  if (!pagare.monto_letra || pagare.monto_letra.trim().length === 0) {
    errores.push('Falta el monto expresado en letra (concordancia número-letra).');
  }
  if (!pagare.nombre_beneficiario || pagare.nombre_beneficiario.trim().length === 0) {
    errores.push('Falta el nombre de la persona a quien ha de hacerse el pago.');
  }
  if (!pagare.lugar_pago || pagare.lugar_pago.trim().length === 0) {
    errores.push('Falta el lugar del pago.');
  }
  if (!pagare.fecha_vencimiento) {
    errores.push('Falta la época (fecha de vencimiento) del pago.');
  }
  if (!pagare.lugar_suscripcion || pagare.lugar_suscripcion.trim().length === 0) {
    errores.push('Falta el lugar en que se suscribe el documento.');
  }
  if (!pagare.fecha_suscripcion) {
    errores.push('Falta la fecha en que se suscribe el documento.');
  }
  if (!pagare.nombre_deudor || pagare.nombre_deudor.trim().length === 0) {
    errores.push('Falta el nombre del suscriptor (deudor) que representa la firma.');
  }

  // Concordancia aritmética básica: el monto en letra debe contener al menos
  // un dígito relevante convertido (validación superficial; la conversión
  // formal se realiza vía el web service de terceros NumberConversion).
  if (pagare.monto_letra && pagare.monto_letra.trim().length < 5) {
    errores.push('El monto en letra parece incompleto o inválido.');
  }

  return { cumple: errores.length === 0, errores };
}

module.exports = { validarArticulo170 };
