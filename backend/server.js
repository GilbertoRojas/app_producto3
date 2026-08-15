const { loadEnv } = require('./src/lib/env');

loadEnv();

const { crearAplicacion } = require('./src/app');

const app = crearAplicacion();
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Servidor "pagare-service" escuchando en http://localhost:${PORT}`);
});
