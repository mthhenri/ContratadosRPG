-- Migration M14 (m14-02) — de qual ficha da 4.1.4 uma ficha 5.0.0 foi trazida. O dia é o created_date
-- da própria cópia. A original não recebe marca nenhuma. Ver SCHEMA.md (ficha).

-- UP

ALTER TABLE ficha ADD COLUMN ficha_origem_id INTEGER;

ALTER TABLE ficha
  ADD CONSTRAINT fk_ficha_ficha_origem FOREIGN KEY (ficha_origem_id) REFERENCES ficha (id);

CREATE UNIQUE INDEX uix_ficha_origem_ativa
  ON ficha (ficha_origem_id)
  WHERE is_deleted = false AND ficha_origem_id IS NOT NULL;

-- DOWN

DROP INDEX IF EXISTS uix_ficha_origem_ativa;
ALTER TABLE ficha DROP CONSTRAINT IF EXISTS fk_ficha_ficha_origem;
ALTER TABLE ficha DROP COLUMN IF EXISTS ficha_origem_id;
