-- Quadro de investigação (quadro-01). Dois quadros por campanha, um do mestre e um dos jogadores.
-- O ITEM (nota, documento ou página) existe uma vez só; o LUGAR é a presença dele num quadro, e o
-- FIO liga dois lugares do mesmo quadro. Documento e página continuam nas tabelas deles; só a nota
-- é conteúdo próprio do quadro.
--
-- O cargo do quadro ganha tabela própria (tipo_quadro) em vez de reaproveitar
-- tipo_documento_organizacao: aquela descreve a organização em pastas da Biblioteca, e o quadro não
-- deve mudar junto com ela.
--
-- Permissão, privacidade, limites por quadro e "mesmo quadro" (fio e categoria) são arbitrados pela
-- QuadroService; o banco garante formato, referência única por lugar e um lugar ativo por item.

-- UP

CREATE TABLE tipo_quadro (
  id            SERIAL      NOT NULL,
  created_date  TIMESTAMPTZ NOT NULL,
  updated_date  TIMESTAMPTZ NOT NULL,
  is_deleted    BOOLEAN     NOT NULL,
  deleted_date  TIMESTAMPTZ,

  codigo        VARCHAR     NOT NULL,
  descricao     VARCHAR     NOT NULL,

  CONSTRAINT pk_tipo_quadro PRIMARY KEY (id)
);

CREATE UNIQUE INDEX uix_tipo_quadro_codigo_ativo
  ON tipo_quadro (codigo)
  WHERE is_deleted = false;

CREATE TRIGGER trg_tipo_quadro_updated_date
  BEFORE UPDATE ON tipo_quadro
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

INSERT INTO tipo_quadro (codigo, descricao, created_date, updated_date, is_deleted)
SELECT 'MESTRE', 'Quadro do mestre', NOW(), NOW(), false
UNION ALL
SELECT 'JOGADOR', 'Quadro dos jogadores', NOW(), NOW(), false;

CREATE TABLE tipo_quadro_item (
  id            SERIAL      NOT NULL,
  created_date  TIMESTAMPTZ NOT NULL,
  updated_date  TIMESTAMPTZ NOT NULL,
  is_deleted    BOOLEAN     NOT NULL,
  deleted_date  TIMESTAMPTZ,

  codigo        VARCHAR     NOT NULL,
  descricao     VARCHAR     NOT NULL,

  CONSTRAINT pk_tipo_quadro_item PRIMARY KEY (id)
);

CREATE UNIQUE INDEX uix_tipo_quadro_item_codigo_ativo
  ON tipo_quadro_item (codigo)
  WHERE is_deleted = false;

CREATE TRIGGER trg_tipo_quadro_item_updated_date
  BEFORE UPDATE ON tipo_quadro_item
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

INSERT INTO tipo_quadro_item (codigo, descricao, created_date, updated_date, is_deleted)
SELECT 'NOTA', 'Nota', NOW(), NOW(), false
UNION ALL
SELECT 'DOCUMENTO', 'Documento ou foto da Biblioteca', NOW(), NOW(), false
UNION ALL
SELECT 'PAGINA', 'Página do Caderno', NOW(), NOW(), false;

CREATE TABLE tipo_quadro_zona (
  id            SERIAL      NOT NULL,
  created_date  TIMESTAMPTZ NOT NULL,
  updated_date  TIMESTAMPTZ NOT NULL,
  is_deleted    BOOLEAN     NOT NULL,
  deleted_date  TIMESTAMPTZ,

  codigo        VARCHAR     NOT NULL,
  descricao     VARCHAR     NOT NULL,

  CONSTRAINT pk_tipo_quadro_zona PRIMARY KEY (id)
);

CREATE UNIQUE INDEX uix_tipo_quadro_zona_codigo_ativo
  ON tipo_quadro_zona (codigo)
  WHERE is_deleted = false;

CREATE TRIGGER trg_tipo_quadro_zona_updated_date
  BEFORE UPDATE ON tipo_quadro_zona
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

INSERT INTO tipo_quadro_zona (codigo, descricao, created_date, updated_date, is_deleted)
SELECT 'REGIAO', 'Região nomeada', NOW(), NOW(), false
UNION ALL
SELECT 'LINHA_DO_TEMPO', 'Linha do tempo', NOW(), NOW(), false;

CREATE TABLE tipo_quadro_categoria_cor (
  id            SERIAL      NOT NULL,
  created_date  TIMESTAMPTZ NOT NULL,
  updated_date  TIMESTAMPTZ NOT NULL,
  is_deleted    BOOLEAN     NOT NULL,
  deleted_date  TIMESTAMPTZ,

  codigo        VARCHAR     NOT NULL,
  descricao     VARCHAR     NOT NULL,

  CONSTRAINT pk_tipo_quadro_categoria_cor PRIMARY KEY (id)
);

CREATE UNIQUE INDEX uix_tipo_quadro_categoria_cor_codigo_ativo
  ON tipo_quadro_categoria_cor (codigo)
  WHERE is_deleted = false;

CREATE TRIGGER trg_tipo_quadro_categoria_cor_updated_date
  BEFORE UPDATE ON tipo_quadro_categoria_cor
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

INSERT INTO tipo_quadro_categoria_cor (codigo, descricao, created_date, updated_date, is_deleted)
SELECT 'AMARELO', 'Papel amarelo', NOW(), NOW(), false
UNION ALL SELECT 'ROSA', 'Papel rosa', NOW(), NOW(), false
UNION ALL SELECT 'PESSEGO', 'Papel pêssego', NOW(), NOW(), false
UNION ALL SELECT 'LILAS', 'Papel lilás', NOW(), NOW(), false
UNION ALL SELECT 'VERDE', 'Papel verde', NOW(), NOW(), false
UNION ALL SELECT 'AZUL', 'Papel azul', NOW(), NOW(), false
UNION ALL SELECT 'AREIA', 'Papel areia', NOW(), NOW(), false
UNION ALL SELECT 'MAGENTA', 'Papel magenta', NOW(), NOW(), false;

CREATE TABLE quadro_nota (
  id                  SERIAL         NOT NULL,
  created_date        TIMESTAMPTZ    NOT NULL,
  updated_date        TIMESTAMPTZ    NOT NULL,
  is_deleted          BOOLEAN        NOT NULL,
  deleted_date        TIMESTAMPTZ,

  campanha_id         INTEGER        NOT NULL,
  usuario_autor_id    INTEGER        NOT NULL,
  tipo_quadro_id      INTEGER        NOT NULL,
  titulo              VARCHAR(120)   NOT NULL,
  conteudo_markdown   VARCHAR(10000) NOT NULL,
  privado             BOOLEAN        NOT NULL,

  CONSTRAINT pk_quadro_nota PRIMARY KEY (id),
  CONSTRAINT fk_quadro_nota_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_quadro_nota_usuario_autor FOREIGN KEY (usuario_autor_id) REFERENCES usuario (id),
  CONSTRAINT fk_quadro_nota_tipo_quadro FOREIGN KEY (tipo_quadro_id) REFERENCES tipo_quadro (id),
  CONSTRAINT chk_quadro_nota_titulo CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 120)
);

CREATE INDEX ix_quadro_nota_campanha_tipo ON quadro_nota (campanha_id, tipo_quadro_id);

CREATE TRIGGER trg_quadro_nota_updated_date
  BEFORE UPDATE ON quadro_nota
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

CREATE TABLE quadro_categoria (
  id                            SERIAL      NOT NULL,
  created_date                  TIMESTAMPTZ NOT NULL,
  updated_date                  TIMESTAMPTZ NOT NULL,
  is_deleted                    BOOLEAN     NOT NULL,
  deleted_date                  TIMESTAMPTZ,

  campanha_id                   INTEGER     NOT NULL,
  tipo_quadro_id                INTEGER     NOT NULL,
  tipo_quadro_categoria_cor_id  INTEGER     NOT NULL,
  nome                          VARCHAR(40) NOT NULL,
  ordem                         INTEGER     NOT NULL,

  CONSTRAINT pk_quadro_categoria PRIMARY KEY (id),
  CONSTRAINT fk_quadro_categoria_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_quadro_categoria_tipo_quadro
    FOREIGN KEY (tipo_quadro_id) REFERENCES tipo_quadro (id),
  CONSTRAINT fk_quadro_categoria_tipo_quadro_categoria_cor
    FOREIGN KEY (tipo_quadro_categoria_cor_id) REFERENCES tipo_quadro_categoria_cor (id),
  CONSTRAINT chk_quadro_categoria_nome CHECK (char_length(btrim(nome)) BETWEEN 1 AND 40)
);

CREATE INDEX ix_quadro_categoria_campanha_tipo
  ON quadro_categoria (campanha_id, tipo_quadro_id);

CREATE TRIGGER trg_quadro_categoria_updated_date
  BEFORE UPDATE ON quadro_categoria
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

CREATE TABLE quadro_lugar (
  id                    SERIAL           NOT NULL,
  created_date          TIMESTAMPTZ      NOT NULL,
  updated_date          TIMESTAMPTZ      NOT NULL,
  is_deleted            BOOLEAN          NOT NULL,
  deleted_date          TIMESTAMPTZ,

  campanha_id           INTEGER          NOT NULL,
  tipo_quadro_id        INTEGER          NOT NULL,
  tipo_quadro_item_id   INTEGER          NOT NULL,
  quadro_nota_id        INTEGER,
  documento_id          INTEGER,
  pagina_caderno_id     INTEGER,
  quadro_categoria_id   INTEGER,
  posicao_x             INTEGER          NOT NULL,
  posicao_y             INTEGER          NOT NULL,
  largura               INTEGER          NOT NULL,
  rotacao               DOUBLE PRECISION NOT NULL,

  CONSTRAINT pk_quadro_lugar PRIMARY KEY (id),
  CONSTRAINT fk_quadro_lugar_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_quadro_lugar_tipo_quadro
    FOREIGN KEY (tipo_quadro_id) REFERENCES tipo_quadro (id),
  CONSTRAINT fk_quadro_lugar_tipo_quadro_item
    FOREIGN KEY (tipo_quadro_item_id) REFERENCES tipo_quadro_item (id),
  CONSTRAINT fk_quadro_lugar_quadro_nota FOREIGN KEY (quadro_nota_id) REFERENCES quadro_nota (id),
  CONSTRAINT fk_quadro_lugar_documento FOREIGN KEY (documento_id) REFERENCES documento (id),
  CONSTRAINT fk_quadro_lugar_pagina_caderno
    FOREIGN KEY (pagina_caderno_id) REFERENCES pagina_caderno (id),
  CONSTRAINT fk_quadro_lugar_quadro_categoria
    FOREIGN KEY (quadro_categoria_id) REFERENCES quadro_categoria (id),
  CONSTRAINT chk_quadro_lugar_uma_referencia
    CHECK (num_nonnulls(quadro_nota_id, documento_id, pagina_caderno_id) = 1),
  CONSTRAINT chk_quadro_lugar_rotacao CHECK (rotacao BETWEEN -3 AND 3)
);

-- A referência preenchida precisa ser a do tipo do item. O CHECK não alcança o `codigo` da tabela de
-- referência, por isso a coerência é um gatilho.
CREATE FUNCTION fn_quadro_lugar_validar_item() RETURNS TRIGGER AS $$
DECLARE
  codigo_item VARCHAR;
BEGIN
  SELECT codigo INTO codigo_item FROM tipo_quadro_item WHERE id = NEW.tipo_quadro_item_id;
  IF (codigo_item = 'NOTA' AND NEW.quadro_nota_id IS NULL)
     OR (codigo_item = 'DOCUMENTO' AND NEW.documento_id IS NULL)
     OR (codigo_item = 'PAGINA' AND NEW.pagina_caderno_id IS NULL) THEN
    RAISE EXCEPTION 'quadro_lugar: referência incompatível com o tipo %', codigo_item
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_quadro_lugar_validar_item
  BEFORE INSERT OR UPDATE ON quadro_lugar
  FOR EACH ROW EXECUTE FUNCTION fn_quadro_lugar_validar_item();

-- No máximo um lugar ativo por item e quadro.
CREATE UNIQUE INDEX uix_quadro_lugar_nota_ativo
  ON quadro_lugar (tipo_quadro_id, quadro_nota_id)
  WHERE is_deleted = false AND quadro_nota_id IS NOT NULL;

CREATE UNIQUE INDEX uix_quadro_lugar_documento_ativo
  ON quadro_lugar (tipo_quadro_id, documento_id)
  WHERE is_deleted = false AND documento_id IS NOT NULL;

CREATE UNIQUE INDEX uix_quadro_lugar_pagina_ativo
  ON quadro_lugar (tipo_quadro_id, pagina_caderno_id)
  WHERE is_deleted = false AND pagina_caderno_id IS NOT NULL;

CREATE INDEX ix_quadro_lugar_campanha_tipo ON quadro_lugar (campanha_id, tipo_quadro_id);

CREATE TRIGGER trg_quadro_lugar_updated_date
  BEFORE UPDATE ON quadro_lugar
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

CREATE TABLE quadro_fio (
  id                      SERIAL      NOT NULL,
  created_date            TIMESTAMPTZ NOT NULL,
  updated_date            TIMESTAMPTZ NOT NULL,
  is_deleted              BOOLEAN     NOT NULL,
  deleted_date            TIMESTAMPTZ,

  campanha_id             INTEGER     NOT NULL,
  tipo_quadro_id          INTEGER     NOT NULL,
  quadro_lugar_origem_id  INTEGER     NOT NULL,
  quadro_lugar_destino_id INTEGER     NOT NULL,
  rotulo                  VARCHAR(60),
  duvida                  BOOLEAN     NOT NULL,
  ancora_origem           JSONB,
  ancora_destino          JSONB,

  CONSTRAINT pk_quadro_fio PRIMARY KEY (id),
  CONSTRAINT fk_quadro_fio_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_quadro_fio_tipo_quadro FOREIGN KEY (tipo_quadro_id) REFERENCES tipo_quadro (id),
  CONSTRAINT fk_quadro_fio_quadro_lugar_origem
    FOREIGN KEY (quadro_lugar_origem_id) REFERENCES quadro_lugar (id),
  CONSTRAINT fk_quadro_fio_quadro_lugar_destino
    FOREIGN KEY (quadro_lugar_destino_id) REFERENCES quadro_lugar (id),
  CONSTRAINT chk_quadro_fio_pontas_diferentes
    CHECK (quadro_lugar_origem_id <> quadro_lugar_destino_id)
);

CREATE INDEX ix_quadro_fio_campanha_tipo ON quadro_fio (campanha_id, tipo_quadro_id);
CREATE INDEX ix_quadro_fio_origem ON quadro_fio (quadro_lugar_origem_id);
CREATE INDEX ix_quadro_fio_destino ON quadro_fio (quadro_lugar_destino_id);

CREATE TRIGGER trg_quadro_fio_updated_date
  BEFORE UPDATE ON quadro_fio
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

CREATE TABLE quadro_zona (
  id                   SERIAL      NOT NULL,
  created_date         TIMESTAMPTZ NOT NULL,
  updated_date         TIMESTAMPTZ NOT NULL,
  is_deleted           BOOLEAN     NOT NULL,
  deleted_date         TIMESTAMPTZ,

  campanha_id          INTEGER     NOT NULL,
  tipo_quadro_id       INTEGER     NOT NULL,
  tipo_quadro_zona_id  INTEGER     NOT NULL,
  nome                 VARCHAR(60) NOT NULL,
  posicao_x            INTEGER     NOT NULL,
  posicao_y            INTEGER     NOT NULL,
  largura              INTEGER,

  CONSTRAINT pk_quadro_zona PRIMARY KEY (id),
  CONSTRAINT fk_quadro_zona_campanha FOREIGN KEY (campanha_id) REFERENCES campanha (id),
  CONSTRAINT fk_quadro_zona_tipo_quadro FOREIGN KEY (tipo_quadro_id) REFERENCES tipo_quadro (id),
  CONSTRAINT fk_quadro_zona_tipo_quadro_zona
    FOREIGN KEY (tipo_quadro_zona_id) REFERENCES tipo_quadro_zona (id),
  CONSTRAINT chk_quadro_zona_nome CHECK (char_length(btrim(nome)) BETWEEN 1 AND 60)
);

CREATE INDEX ix_quadro_zona_campanha_tipo ON quadro_zona (campanha_id, tipo_quadro_id);

CREATE TRIGGER trg_quadro_zona_updated_date
  BEFORE UPDATE ON quadro_zona
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

-- DOWN

DROP TABLE IF EXISTS quadro_zona;
DROP TABLE IF EXISTS quadro_fio;
DROP TABLE IF EXISTS quadro_lugar;
DROP FUNCTION IF EXISTS fn_quadro_lugar_validar_item();
DROP TABLE IF EXISTS quadro_categoria;
DROP TABLE IF EXISTS quadro_nota;
DROP TABLE IF EXISTS tipo_quadro_categoria_cor;
DROP TABLE IF EXISTS tipo_quadro_zona;
DROP TABLE IF EXISTS tipo_quadro_item;
DROP TABLE IF EXISTS tipo_quadro;
