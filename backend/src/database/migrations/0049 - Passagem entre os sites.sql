-- Migration M13 (m13-04) — código de uso único que leva a sessão de um site ao outro. Guarda só o
-- resumo (SHA-256) do código, nunca o código nem o token. Ver SCHEMA.md (usuario_passagem).
--
-- token_versao é a da conta quando o código foi pedido: encerrar as sessões dela invalida o código.

-- UP

CREATE TABLE usuario_passagem (
  id              SERIAL      NOT NULL,
  created_date    TIMESTAMPTZ NOT NULL,
  updated_date    TIMESTAMPTZ NOT NULL,
  is_deleted      BOOLEAN     NOT NULL,
  deleted_date    TIMESTAMPTZ,

  usuario_id      INTEGER     NOT NULL,
  token_versao    INTEGER     NOT NULL,
  codigo_hash     VARCHAR     NOT NULL,
  expiracao_data  TIMESTAMPTZ NOT NULL,
  consumo_data    TIMESTAMPTZ,

  CONSTRAINT pk_usuario_passagem PRIMARY KEY (id),
  CONSTRAINT fk_usuario_passagem_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
);

CREATE UNIQUE INDEX uix_usuario_passagem_codigo_hash
  ON usuario_passagem (codigo_hash);

CREATE INDEX ix_usuario_passagem_usuario
  ON usuario_passagem (usuario_id);

CREATE TRIGGER trg_usuario_passagem_updated_date
  BEFORE UPDATE ON usuario_passagem
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

-- DOWN

DROP TRIGGER IF EXISTS trg_usuario_passagem_updated_date ON usuario_passagem;
DROP TABLE IF EXISTS usuario_passagem;
