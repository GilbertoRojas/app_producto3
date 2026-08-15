const http = require('http');
const { URL } = require('url');

/**
 * Micro-framework HTTP propio, construido sobre el módulo nativo `http` de
 * Node.js. Provee enrutamiento con parámetros (:id), parseo de JSON,
 * cadenas de middleware y manejo centralizado de errores — el mismo rol
 * que cumpliría Express en la arquitectura de 3 niveles del Producto 1,
 * sin depender del registro npm en tiempo de ejecución.
 */

function compilarRuta(patron) {
  const nombresParametros = [];
  const regexTexto = patron
    .split('/')
    .filter(Boolean)
    .map((segmento) => {
      if (segmento.startsWith(':')) {
        nombresParametros.push(segmento.slice(1));
        return '([^/]+)';
      }
      return segmento.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^/${regexTexto}/?$`), nombresParametros };
}

class Router {
  constructor() {
    this.capas = []; // { metodo, regex, nombresParametros, manejadores }
    this.middlewaresGlobales = [];
  }

  use(fn) {
    this.middlewaresGlobales.push(fn);
    return this;
  }

  agregar(metodo, patron, ...manejadores) {
    const { regex, nombresParametros } = compilarRuta(patron);
    this.capas.push({ metodo, regex, nombresParametros, manejadores });
    return this;
  }

  get(patron, ...h) { return this.agregar('GET', patron, ...h); }

  post(patron, ...h) { return this.agregar('POST', patron, ...h); }

  match(metodo, pathname) {
    for (const capa of this.capas) {
      if (capa.metodo !== metodo) continue;
      const m = capa.regex.exec(pathname);
      if (m) {
        const params = {};
        capa.nombresParametros.forEach((nombre, i) => { params[nombre] = decodeURIComponent(m[i + 1]); });
        return { manejadores: [...this.middlewaresGlobales, ...capa.manejadores], params };
      }
    }
    return null;
  }
}

function crearRespuestaExtendida(res) {
  res.status = function status(codigo) { res.statusCode = codigo; return res; };
  res.json = function json(obj) {
    const cuerpo = JSON.stringify(obj);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(cuerpo);
  };
  res.download = function download(rutaArchivo, nombreDescarga) {
    const fs = require('fs');
    if (!fs.existsSync(rutaArchivo)) {
      res.status(404).json({ error: 'Archivo no encontrado.' });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreDescarga}"`);
    fs.createReadStream(rutaArchivo).pipe(res);
  };
  return res;
}

function parsearJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.method === 'GET' || req.method === 'HEAD') return resolve({});
    let datos = '';
    let tamano = 0;
    req.on('data', (chunk) => {
      tamano += chunk.length;
      if (tamano > 1024 * 1024) { // límite de 1MB (mecanismo de seguridad anti-DoS)
        reject(new Error('Cuerpo de la petición demasiado grande.'));
        req.destroy();
        return;
      }
      datos += chunk;
    });
    req.on('end', () => {
      if (!datos) return resolve({});
      try {
        resolve(JSON.parse(datos));
      } catch (err) {
        reject(new Error('JSON inválido en el cuerpo de la petición.'));
      }
    });
    req.on('error', reject);
  });
}

function crearApp() {
  const router = new Router();
  const capasApp = []; // middlewares de aplicación global (helmet/cors/etc.)
  let manejadorErrores = (err, req, res) => {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(err.status || 500).json({ error: 'Ocurrió un error inesperado en el servidor.' });
  };

  const app = {
    use(pathOrMw, mw) {
      if (typeof pathOrMw === 'string' && mw) {
        // sub-router montado en un prefijo, p. ej. app.use('/api/auth', authRouter)
        capasApp.push({ prefijo: pathOrMw, router: mw });
      } else if (typeof pathOrMw === 'function') {
        capasApp.push({ prefijo: '', mw: pathOrMw });
      }
      return app;
    },
    get(patron, ...h) { router.get(patron, ...h); return app; },
    post(patron, ...h) { router.post(patron, ...h); return app; },
    onError(fn) { manejadorErrores = fn; },
    listen(port, cb) {
      const servidor = http.createServer(async (req, res) => {
        crearRespuestaExtendida(res);
        const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        req.query = Object.fromEntries(url.searchParams.entries());
        req.path = url.pathname;
        req.ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

        try {
          // Middlewares globales de la app (helmet, cors, rate-limit, logging).
          // Se reutiliza ejecutarCadena para que una respuesta terminada
          // anticipadamente (p. ej. preflight OPTIONS) detenga la cadena sin
          // bloquear la petición esperando un `next()` que nunca llegará.
          const middlewaresGlobales = capasApp.filter((c) => c.mw).map((c) => c.mw);
          await ejecutarCadena(middlewaresGlobales, req, res, manejadorErrores);
          if (res.writableEnded) return undefined;

          req.body = await parsearJsonBody(req);

          // Enrutamiento: primero sub-routers montados por prefijo, luego rutas propias.
          for (const capa of capasApp) {
            if (capa.router && req.path.startsWith(capa.prefijo)) {
              const subPath = req.path.slice(capa.prefijo.length) || '/';
              const resultado = capa.router.match(req.method, subPath);
              if (resultado) {
                req.params = resultado.params;
                return ejecutarCadena(resultado.manejadores, req, res, manejadorErrores);
              }
            }
          }

          const resultadoLocal = router.match(req.method, req.path);
          if (resultadoLocal) {
            req.params = resultadoLocal.params;
            return ejecutarCadena(resultadoLocal.manejadores, req, res, manejadorErrores);
          }

          res.status(404).json({ error: 'Ruta no encontrada.' });
        } catch (err) {
          manejadorErrores(err, req, res);
        }
        return undefined;
      });
      servidor.listen(port, cb);
      return servidor;
    },
  };

  return app;
}

async function ejecutarCadena(manejadores, req, res, manejadorErrores) {
  let i = 0;
  async function siguiente(err) {
    if (err) return manejadorErrores(err, req, res);
    if (res.writableEnded) return undefined;
    const manejador = manejadores[i++];
    if (!manejador) return undefined;
    try {
      await manejador(req, res, siguiente);
    } catch (e) {
      manejadorErrores(e, req, res);
    }
    return undefined;
  }
  return siguiente();
}

module.exports = { crearApp, Router };
