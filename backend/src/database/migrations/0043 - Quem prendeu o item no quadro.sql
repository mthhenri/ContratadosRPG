-- Quem prendeu o item no quadro (P-145). O autor é do LUGAR, não do item: o mesmo documento pode ser
-- preso por uma pessoa no quadro dos jogadores e levado pelo mestre para o dele.
--
-- A coluna é anulável porque os lugares criados antes dela não têm registro de quem foi, e não se
-- preenche por dedução. A QuadroService a grava em todo lugar novo.

-- UP

ALTER TABLE quadro_lugar
  ADD COLUMN usuario_autor_id INTEGER;

ALTER TABLE quadro_lugar
  ADD CONSTRAINT fk_quadro_lugar_usuario_autor
  FOREIGN KEY (usuario_autor_id) REFERENCES usuario (id);

-- DOWN

ALTER TABLE quadro_lugar
  DROP COLUMN IF EXISTS usuario_autor_id;
