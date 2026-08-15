const { queryMany, ejecutarEscrituraUna } = require('../config/db');

/** Repository para la bitácora inmutable de auditoría. */
class AuditoriaRepository {
  async listar({ abogadoId, rol, pagareId }) {
    const condiciones = ['1=1'];
    const variables = {};

    if (rol !== 'admin') {
      condiciones.push("a.abogado_id = :'abogado_id'::int");
      variables.abogado_id = abogadoId;
    }
    if (pagareId) {
      condiciones.push("a.pagare_id = :'pagare_id'::int");
      variables.pagare_id = pagareId;
    }

    return queryMany(
      `SELECT a.*, ab.nombre_completo AS abogado_nombre
       FROM auditoria a
       JOIN abogados ab ON ab.id = a.abogado_id
       WHERE ${condiciones.join(' AND ')}
       ORDER BY a.fecha_hora DESC LIMIT 200`,
      variables,
    );
  }

  async registrar({ pagareId = null, abogadoId, accion, detalle, ipOrigen }) {
    return ejecutarEscrituraUna(
      `INSERT INTO auditoria (pagare_id, abogado_id, accion, detalle, ip_origen)
       VALUES (NULLIF(:'pagare_id', '')::int, :'abogado_id'::int, :'accion', :'detalle', :'ip_origen')
       RETURNING *`,
      {
        pagare_id: pagareId,
        abogado_id: abogadoId,
        accion,
        detalle: detalle || '',
        ip_origen: ipOrigen || '',
      },
    );
  }
}

module.exports = new AuditoriaRepository();
