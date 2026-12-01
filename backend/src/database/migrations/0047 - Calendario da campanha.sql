-- Calendário do mundo do jogo (calendario-campanha-mundo). "Hoje no jogo" é um valor só por
-- campanha, por isso é coluna de `campanha`. Acontecimentos e anexos têm tabela própria.
-- Datas de calendário PURAS (sem instante): DATE com sufixo _data. O alvo de um anexo é um documento
-- ou uma página do Caderno; o tipo segue o padrão tipo_* (o Quadro entra depois como novo valor).

-- UP

ALTER TABLE campanha
  ADD COLUMN calendario_hoje_data DATE;

CREATE TABLE tipo_calendario_anexo (
  id           SERIAL       NOT NULL,
  created_date TIMESTAMPTZ  NOT NULL,
  updated_date TIMESTAMPTZ  NOT NULL,
  is_deleted   BOOLEAN      NOT NULL,
  deleted_date TIMESTAMPTZ,
  codigo       VARCHAR(20)  NOT NULL,
  descricao    VARCHAR(80)  NOT NULL,

  CONSTRAINT pk_tipo_calendario_anexo PRIMARY KEY (id),
  CONSTRAINT uix_tipo_calendario_anexo_codigo_ativo UNIQUE (codigo, is_deleted)
);

INSERT INTO tipo_calendario_anexo
  (created_date, updated_date, is_deleted, deleted_date, codigo, descricao)
SELECT NOW(), NOW(), false, NULL::TIMESTAMPTZ, 'DOCUMENTO', 'Documento da Biblioteca'
UNION ALL
SELECT NOW(), NOW(), false, NULL::TIMESTAMPTZ, 'PAGINA_CADERNO', 'Página do Caderno';

CREATE TABLE calendario_evento (
  id               SERIAL        NOT NULL,
  created_date     TIMESTAMPTZ   NOT NULL,
  updated_date     TIMESTAMPTZ   NOT NULL,
  is_deleted       BOOLEAN       NOT NULL,
  deleted_date     TIMESTAMPTZ,
  campanha_id      INTEGER       NOT NULL,
  usuario_autor_id INTEGER       NOT NULL,
  titulo           VARCHAR(120)  NOT NULL,
  descricao        VARCHAR(2000),
  inicio_data      DATE          NOT NULL,
  fim_data         DATE,
  cor              VARCHAR(7)    NOT NULL,
  oculto           BOOLEAN       NOT NULL,

  CONSTRAINT pk_calendario_evento PRIMARY KEY (id),
  CONSTRAINT fk_calendario_evento_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_calendario_evento_usuario_autor FOREIGN KEY (usuario_autor_id) REFERENCES usuario (id),
  CONSTRAINT chk_calendario_evento_titulo CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 120),
  CONSTRAINT chk_calendario_evento_fim CHECK (fim_data IS NULL OR fim_data >= inicio_data),
  CONSTRAINT chk_calendario_evento_duracao CHECK (fim_data IS NULL OR fim_data - inicio_data < 1000),
  CONSTRAINT chk_calendario_evento_cor CHECK (cor ~ '^#[0-9a-f]{6}$')
);

CREATE INDEX ix_calendario_evento_campanha_inicio
  ON calendario_evento (campanha_id, inicio_data)
  WHERE is_deleted = false;

CREATE TABLE calendario_anexo (
  id                       SERIAL      NOT NULL,
  created_date             TIMESTAMPTZ NOT NULL,
  updated_date             TIMESTAMPTZ NOT NULL,
  is_deleted               BOOLEAN     NOT NULL,
  deleted_date             TIMESTAMPTZ,
  campanha_id              INTEGER     NOT NULL,
  usuario_autor_id         INTEGER     NOT NULL,
  tipo_calendario_anexo_id INTEGER     NOT NULL,
  calendario_evento_id     INTEGER,
  anexo_data               DATE,
  documento_id             INTEGER,
  pagina_caderno_id        INTEGER,

  CONSTRAINT pk_calendario_anexo PRIMARY KEY (id),
  CONSTRAINT fk_calendario_anexo_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_calendario_anexo_usuario_autor FOREIGN KEY (usuario_autor_id) REFERENCES usuario (id),
  CONSTRAINT fk_calendario_anexo_tipo FOREIGN KEY (tipo_calendario_anexo_id) REFERENCES tipo_calendario_anexo (id),
  CONSTRAINT fk_calendario_anexo_evento FOREIGN KEY (calendario_evento_id) REFERENCES calendario_evento (id),
  CONSTRAINT fk_calendario_anexo_documento FOREIGN KEY (documento_id) REFERENCES documento (id),
  CONSTRAINT fk_calendario_anexo_pagina_caderno FOREIGN KEY (pagina_caderno_id) REFERENCES pagina_caderno (id),
  CONSTRAINT chk_calendario_anexo_lugar
    CHECK ((calendario_evento_id IS NOT NULL) <> (anexo_data IS NOT NULL)),
  CONSTRAINT chk_calendario_anexo_alvo
    CHECK ((documento_id IS NOT NULL) <> (pagina_caderno_id IS NOT NULL))
);

-- Um anexo ativo por (lugar, alvo): o mesmo documento não é atrelado duas vezes ao mesmo lugar.
CREATE UNIQUE INDEX uix_calendario_anexo_lugar_alvo_ativo
  ON calendario_anexo (
    COALESCE(calendario_evento_id, 0),
    COALESCE(anexo_data, DATE '0001-01-01'),
    COALESCE(documento_id, 0),
    COALESCE(pagina_caderno_id, 0)
  )
  WHERE is_deleted = false;

CREATE INDEX ix_calendario_anexo_campanha_data
  ON calendario_anexo (campanha_id, anexo_data)
  WHERE is_deleted = false AND anexo_data IS NOT NULL;

CREATE INDEX ix_calendario_anexo_evento
  ON calendario_anexo (calendario_evento_id)
  WHERE is_deleted = false AND calendario_evento_id IS NOT NULL;

-- DOWN

DROP TABLE IF EXISTS calendario_anexo;
DROP TABLE IF EXISTS calendario_evento;
DROP TABLE IF EXISTS tipo_calendario_anexo;
ALTER TABLE campanha DROP COLUMN IF EXISTS calendario_hoje_data;
