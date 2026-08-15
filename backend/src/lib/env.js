const fs = require('fs');
const path = require('path');

/**
 * Cargador de variables de entorno (.env) sin dependencias externas.
 * Reemplaza al paquete "dotenv" con una implementación mínima equivalente.
 */
function loadEnv(envPath = path.join(__dirname, '..', '..', '.env')) {
  if (!fs.existsSync(envPath)) return;
  const contenido = fs.readFileSync(envPath, 'utf-8');
  contenido.split('\n').forEach((linea) => {
    const l = linea.trim();
    if (!l || l.startsWith('#')) return;
    const idx = l.indexOf('=');
    if (idx === -1) return;
    const clave = l.slice(0, idx).trim();
    let valor = l.slice(idx + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    if (!(clave in process.env)) {
      process.env[clave] = valor;
    }
  });
}

module.exports = { loadEnv };
