-- Palco compartilhado da cena de Investigação (quadro-07). `em_foco` (0035) segue sendo só a
-- navegação do mestre — nunca aparece para jogador/espectador. `no_palco` é o documento que o
-- mestre apresentou: a única marca que a mesa inteira enxerga. No máximo um por cena (índice
-- parcial). Se o documento deixar de estar revelado, o repositório o trata como fora do palco.
--
-- Sem DEFAULT (convenção): a coluna nasce nula, as linhas existentes recebem false e só então
-- vira NOT NULL. Documentos já em foco não viram palco: foco antigo era navegação.

-- UP

ALTER TABLE cena_documento
  ADD COLUMN no_palco BOOLEAN;

UPDATE cena_documento SET no_palco = false;

ALTER TABLE cena_documento
  ALTER COLUMN no_palco SET NOT NULL;

CREATE UNIQUE INDEX uix_cena_documento_cena_no_palco
  ON cena_documento (cena_id)
  WHERE is_deleted = false AND no_palco = true;

-- DOWN

DROP INDEX IF EXISTS uix_cena_documento_cena_no_palco;

ALTER TABLE cena_documento
  DROP COLUMN no_palco;
