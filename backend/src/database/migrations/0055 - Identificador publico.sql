-- GUID das coisas que o site mostra (30/12/2026). O id continua sendo a chave e a ligação entre as tabelas; o
-- identificador é o que o site da 5.0.0 vai mostrar no lugar dele. Nenhum código lê a coluna ainda.
-- O DEFAULT é a exceção da regra 10.2.5: a API da 4.1.4 grava sem conhecer a coluna, e linha nenhuma pode ficar sem
-- valor. regra_peca já tem o seu identificador, da 0036. Contrato em SCHEMA.md (Identificador público).

-- UP

ALTER TABLE usuario
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_usuario_identificador UNIQUE (identificador);
ALTER TABLE campanha
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_campanha_identificador UNIQUE (identificador);
ALTER TABLE ficha
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_ficha_identificador UNIQUE (identificador);
ALTER TABLE rolagem
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_rolagem_identificador UNIQUE (identificador);
ALTER TABLE cena
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_cena_identificador UNIQUE (identificador);
ALTER TABLE encontro
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_encontro_identificador UNIQUE (identificador);
ALTER TABLE encontro_combatente
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_encontro_combatente_identificador UNIQUE (identificador);
ALTER TABLE encontro_evento
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_encontro_evento_identificador UNIQUE (identificador);
ALTER TABLE documento
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_documento_identificador UNIQUE (identificador);
ALTER TABLE documento_pasta
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_documento_pasta_identificador UNIQUE (identificador);
ALTER TABLE pagina_caderno
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_pagina_caderno_identificador UNIQUE (identificador);
ALTER TABLE calendario_evento
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_calendario_evento_identificador UNIQUE (identificador);
ALTER TABLE calendario_anexo
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_calendario_anexo_identificador UNIQUE (identificador);
ALTER TABLE quadro_lugar
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_quadro_lugar_identificador UNIQUE (identificador);
ALTER TABLE quadro_nota
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_quadro_nota_identificador UNIQUE (identificador);
ALTER TABLE quadro_fio
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_quadro_fio_identificador UNIQUE (identificador);
ALTER TABLE quadro_zona
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_quadro_zona_identificador UNIQUE (identificador);
ALTER TABLE quadro_categoria
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_quadro_categoria_identificador UNIQUE (identificador);
ALTER TABLE livro
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_livro_identificador UNIQUE (identificador);
ALTER TABLE livro_versao
  ADD COLUMN identificador UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD CONSTRAINT uix_livro_versao_identificador UNIQUE (identificador);

-- DOWN

ALTER TABLE livro_versao DROP COLUMN IF EXISTS identificador;
ALTER TABLE livro DROP COLUMN IF EXISTS identificador;
ALTER TABLE quadro_categoria DROP COLUMN IF EXISTS identificador;
ALTER TABLE quadro_zona DROP COLUMN IF EXISTS identificador;
ALTER TABLE quadro_fio DROP COLUMN IF EXISTS identificador;
ALTER TABLE quadro_nota DROP COLUMN IF EXISTS identificador;
ALTER TABLE quadro_lugar DROP COLUMN IF EXISTS identificador;
ALTER TABLE calendario_anexo DROP COLUMN IF EXISTS identificador;
ALTER TABLE calendario_evento DROP COLUMN IF EXISTS identificador;
ALTER TABLE pagina_caderno DROP COLUMN IF EXISTS identificador;
ALTER TABLE documento_pasta DROP COLUMN IF EXISTS identificador;
ALTER TABLE documento DROP COLUMN IF EXISTS identificador;
ALTER TABLE encontro_evento DROP COLUMN IF EXISTS identificador;
ALTER TABLE encontro_combatente DROP COLUMN IF EXISTS identificador;
ALTER TABLE encontro DROP COLUMN IF EXISTS identificador;
ALTER TABLE cena DROP COLUMN IF EXISTS identificador;
ALTER TABLE rolagem DROP COLUMN IF EXISTS identificador;
ALTER TABLE ficha DROP COLUMN IF EXISTS identificador;
ALTER TABLE campanha DROP COLUMN IF EXISTS identificador;
ALTER TABLE usuario DROP COLUMN IF EXISTS identificador;
