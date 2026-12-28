-- Migration M15 (m15-05) — Destreza, Sentidos e Nível de Ameaça do combatente avulso da 5.0.0, que
-- até a M17 não tem ficha de criatura. Vazio nos combates da 4.1.4. Contrato em
-- EncontroAvulsoDadosDto; ver SCHEMA.md (encontro_combatente).

-- UP

ALTER TABLE encontro_combatente ADD COLUMN dados_avulso JSONB;

-- DOWN

ALTER TABLE encontro_combatente DROP COLUMN IF EXISTS dados_avulso;
