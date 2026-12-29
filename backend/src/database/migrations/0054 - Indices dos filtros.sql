-- Índices de filtros que liam a tabela inteira, ou todas as rolagens de uma campanha, para devolver poucas
-- linhas (29/12/2026). Só velocidade: nenhum confere regra do jogo e nenhum resultado muda. Medidas em
-- docs/specs/done/indices-dos-filtros/verificacao.md.

-- UP

-- Os históricos pedem as mais novas primeiro. Os índices antigos só tinham a primeira coluna.
CREATE INDEX ix_rolagem_campanha_criacao ON rolagem (campanha_id, created_date DESC)
  INCLUDE (tipo_rolagem_visibilidade_id) WHERE is_deleted = false;
CREATE INDEX ix_rolagem_ficha_criacao ON rolagem (ficha_id, created_date DESC) WHERE is_deleted = false;
DROP INDEX ix_rolagem_campanha;
DROP INDEX ix_rolagem_ficha;

CREATE INDEX ix_quadro_lugar_categoria ON quadro_lugar (quadro_categoria_id)
  WHERE is_deleted = false AND quadro_categoria_id IS NOT NULL;
CREATE INDEX ix_quadro_lugar_zona_linha ON quadro_lugar (quadro_zona_linha_id)
  WHERE is_deleted = false AND quadro_zona_linha_id IS NOT NULL;

CREATE INDEX ix_calendario_anexo_pagina ON calendario_anexo (pagina_caderno_id)
  WHERE is_deleted = false AND pagina_caderno_id IS NOT NULL;

CREATE INDEX ix_cena_documento_documento ON cena_documento (documento_id) WHERE is_deleted = false;

-- DOWN

DROP INDEX IF EXISTS ix_cena_documento_documento;
DROP INDEX IF EXISTS ix_calendario_anexo_pagina;
DROP INDEX IF EXISTS ix_quadro_lugar_zona_linha;
DROP INDEX IF EXISTS ix_quadro_lugar_categoria;

CREATE INDEX ix_rolagem_ficha ON rolagem (ficha_id);
CREATE INDEX ix_rolagem_campanha ON rolagem (campanha_id);
DROP INDEX IF EXISTS ix_rolagem_ficha_criacao;
DROP INDEX IF EXISTS ix_rolagem_campanha_criacao;
