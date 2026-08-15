const https = require('https');
const { URL } = require('url');

/**
 * Web Service de terceros (requisito 2 del Producto 3).
 * Consume el servicio público SOAP "NumberConversion" de DataAccess
 * (https://www.dataaccess.com/webservicesserver/NumberConversion.wso), el
 * mismo servicio explorado en el Producto 2 (Cliente_Soap_Multilenguaje),
 * para obtener la conversión de un monto numérico a palabras y así construir
 * la "concordancia numérica-literal" que exige el Artículo 170 de la LGTOC.
 *
 * Se invoca mediante una petición HTTPS POST con un sobre SOAP 1.1 crudo
 * (mismo enfoque documentado en el cliente .NET del Producto 1/2, evitando
 * así depender de una librería SOAP de terceros vía npm).
 *
 * Ante cualquier falla de red o indisponibilidad del servicio externo, se
 * aplica un mecanismo de reserva (fallback) local para no bloquear la
 * operación del despacho.
 */

const ENDPOINT = 'https://www.dataaccess.com/webservicesserver/NumberConversion.wso';

function construirSobreSoap(numeroEntero) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <NumberToWords xmlns="https://www.dataaccess.com/webservicesserver/">
      <ubiNum>${numeroEntero}</ubiNum>
    </NumberToWords>
  </soap:Body>
</soap:Envelope>`;
}

function peticionSoap(xmlEnvelope, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const url = new URL(ENDPOINT);
    const datos = Buffer.from(xmlEnvelope, 'utf-8');

    const req = https.request({
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'Content-Length': datos.length,
        SOAPAction: 'https://www.dataaccess.com/webservicesserver/NumberToWords',
      },
      timeout: timeoutMs,
    }, (res) => {
      let cuerpo = '';
      res.on('data', (chunk) => { cuerpo += chunk; });
      res.on('end', () => resolve(cuerpo));
    });

    req.on('timeout', () => req.destroy(new Error('Tiempo de espera agotado consultando el servicio de terceros.')));
    req.on('error', reject);
    req.write(datos);
    req.end();
  });
}

/** Conversión local de respaldo (español) si el servicio externo no responde. */
function numeroALetrasFallback(monto) {
  const entero = Math.floor(Number(monto));
  const centavos = Math.round((Number(monto) - entero) * 100);
  return `${entero} PESOS ${String(centavos).padStart(2, '0')}/100 M.N. (conversión local de respaldo)`;
}

async function convertirMontoALetras(montoNumero) {
  const enteroParaWs = Math.floor(Number(montoNumero));
  try {
    const xmlRespuesta = await peticionSoap(construirSobreSoap(enteroParaWs));
    const match = /<NumberToWordsResult>([\s\S]*?)<\/NumberToWordsResult>/i.exec(xmlRespuesta);
    if (!match) throw new Error('Respuesta SOAP sin el campo NumberToWordsResult esperado.');

    const enLetrasIngles = match[1].trim();
    const centavos = Math.round((Number(montoNumero) - enteroParaWs) * 100);
    return {
      fuente: 'third-party-soap:NumberConversion',
      monto_letra: `${enLetrasIngles.toUpperCase()} PESOS ${String(centavos).padStart(2, '0')}/100 M.N.`,
      respuesta_cruda: enLetrasIngles,
    };
  } catch (err) {
    return {
      fuente: 'fallback-local',
      monto_letra: numeroALetrasFallback(montoNumero),
      error_servicio_terceros: err.message,
    };
  }
}

module.exports = { convertirMontoALetras, construirSobreSoap, peticionSoap };
