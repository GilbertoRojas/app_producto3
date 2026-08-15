const { queryOne, ejecutarEscrituraUna } = require('../config/db');

/**
 * Patrón de diseño Repository: aísla el acceso a datos de la tabla
 * `abogados` del resto de la lógica de negocio, tal como se justificó en
 * el Producto 1 ("patrones de diseño probados en la industria como
 * Factory Method y Repository").
 */
class AbogadoRepository {
  async buscarPorEmail(email) {
    return queryOne(
      "SELECT * FROM abogados WHERE email = :'email' AND activo = TRUE",
      { email },
    );
  }

  async buscarPorId(id) {
    return queryOne(
      "SELECT id, nombre_completo, email, cedula_profesional, rol, activo FROM abogados WHERE id = :'id'::int",
      { id },
    );
  }

  async crear({ nombreCompleto, email, passwordHash, cedulaProfesional, rol = 'abogado' }) {
    return ejecutarEscrituraUna(
      `INSERT INTO abogados (nombre_completo, email, password_hash, cedula_profesional, rol)
       VALUES (:'nombreCompleto', :'email', :'passwordHash', :'cedulaProfesional', :'rol')
       RETURNING id, nombre_completo, email, cedula_profesional, rol`,
      { nombreCompleto, email, passwordHash, cedulaProfesional, rol },
    );
  }
}

module.exports = new AbogadoRepository();
