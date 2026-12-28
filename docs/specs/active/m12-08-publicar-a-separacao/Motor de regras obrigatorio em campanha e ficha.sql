-- Migration M12 (m12-08) — a marca do motor de regras passa a ser obrigatória. Segunda publicação: só
-- roda depois que a API da m12-06 está no ar sozinha, porque a anterior ainda cria registros sem marca.
--
-- O que a API anterior criou durante a troca entra como V4, sem mudar `updated_date`: nenhuma campanha
-- ou ficha foi editada, e a data aparece nas telas.

-- UP

ALTER TABLE campanha DISABLE TRIGGER trg_campanha_updated_date;
ALTER TABLE ficha DISABLE TRIGGER trg_ficha_updated_date;

UPDATE campanha
   SET tipo_motor_id = (SELECT id FROM tipo_motor WHERE codigo = 'V4' AND is_deleted = false)
 WHERE tipo_motor_id IS NULL;

UPDATE ficha
   SET tipo_motor_id = (SELECT id FROM tipo_motor WHERE codigo = 'V4' AND is_deleted = false)
 WHERE tipo_motor_id IS NULL;

ALTER TABLE campanha ENABLE TRIGGER trg_campanha_updated_date;
ALTER TABLE ficha ENABLE TRIGGER trg_ficha_updated_date;

ALTER TABLE campanha ALTER COLUMN tipo_motor_id SET NOT NULL;
ALTER TABLE ficha ALTER COLUMN tipo_motor_id SET NOT NULL;

-- DOWN

ALTER TABLE ficha ALTER COLUMN tipo_motor_id DROP NOT NULL;
ALTER TABLE campanha ALTER COLUMN tipo_motor_id DROP NOT NULL;
