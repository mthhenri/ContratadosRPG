-- Migration M13 (m13-05) — cada gravação de uma ficha 5.0.0, com o número de ordem dela, quem a fez e
-- como desfazê-la. É o que junta o trabalho de duas pessoas, evita contar o mesmo envio duas vezes e
-- devolve a ficha a um ponto anterior. Ver SCHEMA.md (ficha_mudanca).
--
-- ficha.revisao só existe na 5.0.0. Fica NULL na 4.1.4, inclusive nas fichas que a API anterior criar.

-- UP

ALTER TABLE ficha ADD COLUMN revisao INTEGER;

CREATE TABLE ficha_mudanca (
  id                   SERIAL      NOT NULL,
  created_date         TIMESTAMPTZ NOT NULL,
  updated_date         TIMESTAMPTZ NOT NULL,
  is_deleted           BOOLEAN     NOT NULL,
  deleted_date         TIMESTAMPTZ,

  ficha_id             INTEGER     NOT NULL,
  usuario_id           INTEGER     NOT NULL,
  codigo               VARCHAR     NOT NULL,
  revisao              INTEGER     NOT NULL,
  revisao_base         INTEGER     NOT NULL,
  revisao_restaurada   INTEGER,
  mudancas             JSONB       NOT NULL,
  mudancas_desfazer    JSONB       NOT NULL,

  CONSTRAINT pk_ficha_mudanca PRIMARY KEY (id),
  CONSTRAINT fk_ficha_mudanca_ficha FOREIGN KEY (ficha_id) REFERENCES ficha (id),
  CONSTRAINT fk_ficha_mudanca_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);

CREATE UNIQUE INDEX uix_ficha_mudanca_revisao
  ON ficha_mudanca (ficha_id, revisao);

CREATE UNIQUE INDEX uix_ficha_mudanca_codigo
  ON ficha_mudanca (ficha_id, codigo);

CREATE TRIGGER trg_ficha_mudanca_updated_date
  BEFORE UPDATE ON ficha_mudanca
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

-- DOWN

DROP TRIGGER IF EXISTS trg_ficha_mudanca_updated_date ON ficha_mudanca;
DROP TABLE IF EXISTS ficha_mudanca;
ALTER TABLE ficha DROP COLUMN IF EXISTS revisao;
