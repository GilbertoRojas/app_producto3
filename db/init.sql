-- ============================================================
-- Sistema de Generación, Consulta y Auditoría de Pagarés
-- Despacho de Abogados - Producto 3 (Desarrollo Web Integral)
-- Esquema relacional PostgreSQL
-- ============================================================

CREATE TABLE IF NOT EXISTS abogados (
    id                  SERIAL PRIMARY KEY,
    nombre_completo     VARCHAR(150) NOT NULL,
    email               VARCHAR(150) UNIQUE NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    cedula_profesional  VARCHAR(50) NOT NULL,
    rol                 VARCHAR(20) NOT NULL DEFAULT 'abogado' CHECK (rol IN ('abogado', 'admin')),
    activo              BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pagares (
    id                    SERIAL PRIMARY KEY,
    numero_expediente     VARCHAR(50) NOT NULL,
    nombre_deudor         VARCHAR(150) NOT NULL,
    nombre_aval           VARCHAR(150),
    nombre_beneficiario   VARCHAR(150) NOT NULL,
    monto_numero          NUMERIC(14,2) NOT NULL CHECK (monto_numero > 0),
    monto_letra           TEXT NOT NULL,
    lugar_suscripcion     VARCHAR(150) NOT NULL,
    fecha_suscripcion     DATE NOT NULL,
    lugar_pago            VARCHAR(150) NOT NULL,
    fecha_vencimiento     DATE NOT NULL,
    cumple_articulo_170   BOOLEAN NOT NULL DEFAULT FALSE,
    pdf_ruta              TEXT,
    abogado_id            INTEGER NOT NULL REFERENCES abogados(id),
    creado_en             TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auditoria (
    id            SERIAL PRIMARY KEY,
    pagare_id     INTEGER REFERENCES pagares(id),
    abogado_id    INTEGER NOT NULL REFERENCES abogados(id),
    accion        VARCHAR(50) NOT NULL,
    detalle       TEXT,
    ip_origen     VARCHAR(64),
    fecha_hora    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pagares_expediente ON pagares(numero_expediente);
CREATE INDEX IF NOT EXISTS idx_pagares_abogado ON pagares(abogado_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_pagare ON auditoria(pagare_id);

-- Usuario administrador semilla (password: Admin#2026 -- cámbiese en producción)
-- El hash se genera en scripts/seed.js con bcrypt; este INSERT se deja de referencia.
