/**
 * Patrón de diseño Factory Method (justificado en el Producto 1).
 * Encapsula la construcción de distintos "tipos" de pagaré según el
 * negocio jurídico que lo origina (arrendamiento, mutuo, general),
 * cada uno con leyendas y validaciones particulares, sin que el
 * controlador o el servicio necesiten conocer los detalles de cada
 * variante concreta.
 */

class PagareBase {
  constructor(datos) {
    Object.assign(this, datos);
    this.tipo = 'general';
    this.leyenda = 'PAGARÉ';
  }
}

class PagareArrendamiento extends PagareBase {
  constructor(datos) {
    super(datos);
    this.tipo = 'arrendamiento';
    this.leyenda = 'PAGARÉ DERIVADO DE CONTRATO DE ARRENDAMIENTO';
  }
}

class PagareMutuo extends PagareBase {
  constructor(datos) {
    super(datos);
    this.tipo = 'mutuo';
    this.leyenda = 'PAGARÉ DERIVADO DE CONTRATO DE MUTUO';
  }
}

const REGISTRO_TIPOS = {
  arrendamiento: PagareArrendamiento,
  mutuo: PagareMutuo,
  general: PagareBase,
};

class PagareFactory {
  /** Factory Method: crea la instancia concreta según el tipo solicitado. */
  static crear(tipo, datos) {
    const Constructor = REGISTRO_TIPOS[tipo] || PagareBase;
    return new Constructor(datos);
  }
}

module.exports = { PagareFactory };
