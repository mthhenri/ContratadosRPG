-- Linha do tempo do quadro (quadro-09). "Quando" é a leitura daquele quadro sobre o item, por isso
-- mora no LUGAR, no mundo do jogo: dia e mês (o ano é opcional) e minuto do dia (opcional), em
-- colunas separadas porque um DATE não guarda dia sem ano. A zona da linha
-- é anulável: o item mantém o "Quando" ao sair da faixa, mas só está na linha com um "Quando".

-- UP

ALTER TABLE quadro_lugar
  ADD COLUMN quando_ano INTEGER,
  ADD COLUMN quando_mes INTEGER,
  ADD COLUMN quando_dia INTEGER,
  ADD COLUMN quando_minuto INTEGER,
  ADD COLUMN quadro_zona_linha_id INTEGER;

ALTER TABLE quadro_lugar
  ADD CONSTRAINT fk_quadro_lugar_quadro_zona_linha
    FOREIGN KEY (quadro_zona_linha_id) REFERENCES quadro_zona (id),
  ADD CONSTRAINT chk_quadro_lugar_quando_minuto
    CHECK (quando_minuto IS NULL OR quando_minuto BETWEEN 0 AND 1439),
  ADD CONSTRAINT chk_quadro_lugar_quando_data
    CHECK ((quando_dia IS NULL) = (quando_mes IS NULL)
           AND (quando_ano IS NULL OR quando_dia IS NOT NULL)),
  ADD CONSTRAINT chk_quadro_lugar_quando_faixas
    CHECK (quando_ano BETWEEN 1 AND 9999 AND quando_mes BETWEEN 1 AND 12
           AND quando_dia BETWEEN 1 AND 31),
  ADD CONSTRAINT chk_quadro_lugar_linha_com_quando
    CHECK (quadro_zona_linha_id IS NULL OR quando_dia IS NOT NULL OR quando_minuto IS NOT NULL);

-- DOWN

ALTER TABLE quadro_lugar
  DROP COLUMN IF EXISTS quadro_zona_linha_id,
  DROP COLUMN IF EXISTS quando_ano,
  DROP COLUMN IF EXISTS quando_mes,
  DROP COLUMN IF EXISTS quando_dia,
  DROP COLUMN IF EXISTS quando_minuto;
