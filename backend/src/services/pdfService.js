const fs = require('fs');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'storage', 'pagares');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function partirTexto(texto, maxCaracteres) {
  const palabras = texto.split(' ');
  const lineas = [];
  let actual = '';
  palabras.forEach((palabra) => {
    if ((actual + ' ' + palabra).trim().length > maxCaracteres) {
      lineas.push(actual.trim());
      actual = palabra;
    } else {
      actual = `${actual} ${palabra}`.trim();
    }
  });
  if (actual) lineas.push(actual);
  return lineas;
}

/**
 * Motor de Generación de Archivos PDF (Producto 1, Día 6-7 del sprint).
 * Renderiza el documento emulando el formato comercial "Formitec",
 * incluyendo únicamente los campos validados por el Artículo 170 LGTOC.
 * Implementado con la librería "pdf-lib" (JavaScript puro, sin binarios
 * nativos), consistente con la elección de frameworks del Producto 1.
 */
async function generarPdfPagare(pagare) {
  const doc = await PDFDocument.create();
  const pagina = doc.addPage([612, 792]); // carta
  const fuente = await doc.embedFont(StandardFonts.Helvetica);
  const fuenteNegrita = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 740;
  const margenX = 55;

  pagina.drawText(pagare.leyenda || 'PAGARÉ', {
    x: margenX, y, size: 16, font: fuenteNegrita, color: rgb(0, 0, 0),
  });
  y -= 28;
  pagina.drawText(`Expediente: ${pagare.numero_expediente}`, { x: margenX, y, size: 10, font: fuente });
  y -= 26;

  const fechaSuscripcion = new Date(pagare.fecha_suscripcion).toLocaleDateString('es-MX');
  const fechaVencimiento = new Date(pagare.fecha_vencimiento).toLocaleDateString('es-MX');

  pagina.drawText(`${pagare.lugar_suscripcion}, a ${fechaSuscripcion}`, { x: margenX, y, size: 11, font: fuente });
  y -= 24;

  const cuerpo = `Debo(emos) y pagaré(mos) incondicionalmente a la orden de ${pagare.nombre_beneficiario}, `
    + `en ${pagare.lugar_pago}, el día ${fechaVencimiento}, la cantidad de `
    + `$${Number(pagare.monto_numero).toFixed(2)} (${pagare.monto_letra}).`;

  partirTexto(cuerpo, 88).forEach((linea) => {
    pagina.drawText(linea, { x: margenX, y, size: 11, font: fuente });
    y -= 16;
  });
  y -= 10;

  pagina.drawText(`Deudor: ${pagare.nombre_deudor}`, { x: margenX, y, size: 11, font: fuente });
  y -= 18;
  if (pagare.nombre_aval) {
    pagina.drawText(`Aval: ${pagare.nombre_aval}`, { x: margenX, y, size: 11, font: fuente });
    y -= 18;
  }

  y -= 40;
  pagina.drawLine({
    start: { x: 206, y }, end: { x: 406, y }, thickness: 1, color: rgb(0, 0, 0),
  });
  y -= 14;
  pagina.drawText('Firma del suscriptor', { x: 256, y, size: 10, font: fuente });

  pagina.drawText(
    'Documento generado automáticamente por el Sistema de Generación, Consulta y Auditoría de',
    { x: margenX, y: 60, size: 8, font: fuente, color: rgb(0.4, 0.4, 0.4) },
  );
  pagina.drawText(
    'Pagarés. Válido conforme al Artículo 170 de la Ley General de Títulos y Operaciones de Crédito.',
    { x: margenX, y: 48, size: 8, font: fuente, color: rgb(0.4, 0.4, 0.4) },
  );

  const bytes = await doc.save();
  const nombreArchivo = `pagare_${pagare.id}_${Date.now()}.pdf`;
  const rutaCompleta = path.join(OUTPUT_DIR, nombreArchivo);
  fs.writeFileSync(rutaCompleta, bytes);
  return rutaCompleta;
}

module.exports = { generarPdfPagare, OUTPUT_DIR };
