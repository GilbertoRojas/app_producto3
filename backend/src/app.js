const { crearApp } = require('./lib/httpKit');
const { cabecerasSeguras, cors, limitarPeticiones, logger } = require('./middleware/security');

const authRoutes = require('./routes/auth.routes');
const pagaresRoutes = require('./routes/pagares.routes');
const auditoriaRoutes = require('./routes/auditoria.routes');

function crearAplicacion() {
  const app = crearApp();

  // --- Mecanismos de seguridad de nivel HTTP ---
  app.use(cabecerasSeguras); // Cabeceras HTTP seguras (equivalente a helmet)
  app.use(cors(process.env.FRONTEND_ORIGIN || '*'));
  app.use(logger);
  app.use(limitarPeticiones({ ventanaMs: 60 * 1000, maximo: 120, mensaje: 'Límite de peticiones excedido.' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', servicio: 'pagare-service', version: '1.0.0' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/pagares', pagaresRoutes);
  app.use('/api/auditoria', auditoriaRoutes);

  app.onError((err, req, res) => {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(err.status || 500).json({ error: err.expuesto ? err.message : 'Ocurrió un error inesperado en el servidor.' });
  });

  return app;
}

module.exports = { crearAplicacion };
