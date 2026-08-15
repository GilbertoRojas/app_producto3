const {
  queryOne, queryMany, ejecutarEscritura, ejecutarRaw,
} = require('../config/db');

/** Repository para la tabla `pagares`. */
class PagareRepository {
  /**
   * Crea el pagaré y su registro de auditoría en una única sentencia SQL
   * compuesta por dos CTEs de escritura encadenados. PostgreSQL ejecuta
   * toda la sentencia como una sola transacción atómica: si cualquiera de
   * las dos inserciones falla, ninguna de las dos se aplica (propiedad
   * ACID exigida en el Producto 1).
   */
  async crearConAuditoria(pagare, abogadoId, ipOrigen) {
    const sql = `
      WITH nuevo_pagare AS (
        INSERT INTO pagares
          (numero_expediente, nombre_deudor, nombre_aval, nombre_beneficiario,
           monto_numero, monto_letra, lugar_suscripcion, fecha_suscripcion,
           lugar_pago, fecha_vencimiento, cumple_articulo_170, abogado_id)
        VALUES (
          :'numero_expediente', :'nombre_deudor', NULLIF(:'nombre_aval', ''), :'nombre_beneficiario',
          :'monto_numero'::numeric, :'monto_letra', :'lugar_suscripcion', :'fecha_suscripcion'::date,
          :'lugar_pago', :'fecha_vencimiento'::date, :'cumple_articulo_170'::boolean, :'abogado_id'::int
        )
        RETURNING *
      ),
      registro_auditoria AS (
        INSERT INTO auditoria (pagare_id, abogado_id, accion, detalle, ip_origen)
        SELECT id, :'abogado_id'::int, 'CREACION_PAGARE',
               'Expediente ' || numero_expediente || ' generado', :'ip_origen'
        FROM nuevo_pagare
        RETURNING id
      )
      SELECT row_to_json(nuevo_pagare) FROM nuevo_pagare`;

    const filas = ejecutarRaw(sql, {
      numero_expediente: pagare.numero_expediente,
      nombre_deudor: pagare.nombre_deudor,
      nombre_aval: pagare.nombre_aval || '',
      nombre_beneficiario: pagare.nombre_beneficiario,
      monto_numero: pagare.monto_numero,
      monto_letra: pagare.monto_letra,
      lugar_suscripcion: pagare.lugar_suscripcion,
      fecha_suscripcion: pagare.fecha_suscripcion,
      lugar_pago: pagare.lugar_pago,
      fecha_vencimiento: pagare.fecha_vencimiento,
      cumple_articulo_170: pagare.cumple_articulo_170,
      abogado_id: abogadoId,
      ip_origen: ipOrigen || '',
    });
    return filas[0] || null;
  }

  async actualizarRutaPdf(id, rutaPdf) {
    ejecutarEscritura(
      "UPDATE pagares SET pdf_ruta = :'rutaPdf' WHERE id = :'id'::int RETURNING id",
      { rutaPdf, id },
    );
  }

  async buscarPorId(id) {
    return queryOne('SELECT * FROM pagares WHERE id = :\'id\'::int', { id });
  }

  async listar({ abogadoId, rol, numeroExpediente, desde, hasta }) {
    const condiciones = ["1=1"];
    const variables = {};

    if (rol !== 'admin') {
      condiciones.push("abogado_id = :'abogado_id'::int");
      variables.abogado_id = abogadoId;
    }
    if (numeroExpediente) {
      condiciones.push("numero_expediente ILIKE :'expediente'");
      variables.expediente = `%${numeroExpediente}%`;
    }
    if (desde) {
      condiciones.push("creado_en >= :'desde'::date");
      variables.desde = desde;
    }
    if (hasta) {
      condiciones.push("creado_en <= :'hasta'::date");
      variables.hasta = hasta;
    }

    return queryMany(
      `SELECT * FROM pagares WHERE ${condiciones.join(' AND ')} ORDER BY creado_en DESC LIMIT 200`,
      variables,
    );
  }
}

module.exports = new PagareRepository();
