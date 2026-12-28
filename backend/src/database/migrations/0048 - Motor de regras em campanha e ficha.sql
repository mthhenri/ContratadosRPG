-- Migration M12 (m12-06) — cada campanha e cada ficha guarda de qual motor de regras é: V4 (4.1.4) ou
-- V5 (5.0.0). Enum de coluna materializado como tabela tipo_* (BaseEntity + codigo + descricao).
-- Ver SCHEMA.md (tipo_motor) e a spec m12-motores-e-contas.
--
-- As colunas aceitam vazio de propósito: a publicação roda a migration antes de trocar a API, e nesse
-- intervalo a API antiga ainda cria campanhas e fichas sem a marca. A API nova lê vazio como V4. A
-- migration da m12-08 marca o que sobrar e torna as colunas obrigatórias.
--
-- Tudo o que existe entra como V4, inclusive o que está excluído. O trigger de updated_date fica
-- desligado durante a marca: nenhuma campanha ou ficha foi editada, e a data aparece nas telas.

-- UP

CREATE TABLE tipo_motor (
  id            SERIAL      NOT NULL,
  created_date  TIMESTAMPTZ NOT NULL,
  updated_date  TIMESTAMPTZ NOT NULL,
  is_deleted    BOOLEAN     NOT NULL,
  deleted_date  TIMESTAMPTZ,

  codigo        VARCHAR     NOT NULL,
  descricao     VARCHAR     NOT NULL,

  CONSTRAINT pk_tipo_motor PRIMARY KEY (id)
);

CREATE UNIQUE INDEX uix_tipo_motor_codigo_ativo
  ON tipo_motor (codigo)
  WHERE is_deleted = false;

CREATE TRIGGER trg_tipo_motor_updated_date
  BEFORE UPDATE ON tipo_motor
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

INSERT INTO tipo_motor (codigo, descricao, created_date, updated_date, is_deleted)
SELECT 'V4', 'Regras 4.1.4', NOW(), NOW(), false
UNION ALL
SELECT 'V5', 'Regras 5.0.0', NOW(), NOW(), false;

ALTER TABLE campanha ADD COLUMN tipo_motor_id INTEGER;
ALTER TABLE ficha ADD COLUMN tipo_motor_id INTEGER;

ALTER TABLE campanha DISABLE TRIGGER trg_campanha_updated_date;
ALTER TABLE ficha DISABLE TRIGGER trg_ficha_updated_date;

UPDATE campanha
   SET tipo_motor_id = (SELECT id FROM tipo_motor WHERE codigo = 'V4' AND is_deleted = false);

UPDATE ficha
   SET tipo_motor_id = (SELECT id FROM tipo_motor WHERE codigo = 'V4' AND is_deleted = false);

ALTER TABLE campanha ENABLE TRIGGER trg_campanha_updated_date;
ALTER TABLE ficha ENABLE TRIGGER trg_ficha_updated_date;

ALTER TABLE campanha
  ADD CONSTRAINT fk_campanha_tipo_motor FOREIGN KEY (tipo_motor_id) REFERENCES tipo_motor (id);
ALTER TABLE ficha
  ADD CONSTRAINT fk_ficha_tipo_motor FOREIGN KEY (tipo_motor_id) REFERENCES tipo_motor (id);

-- DOWN

ALTER TABLE ficha DROP COLUMN IF EXISTS tipo_motor_id;
ALTER TABLE campanha DROP COLUMN IF EXISTS tipo_motor_id;
DROP TRIGGER IF EXISTS trg_tipo_motor_updated_date ON tipo_motor;
DROP TABLE IF EXISTS tipo_motor;
