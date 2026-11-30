-- As páginas do Caderno passam a ser itens do quadro de investigação (quadro-03). Toda página que
-- NUNCA teve lugar no quadro onde mora ganha um, numa zona "Do Caderno", em grade de quatro colunas,
-- mais recentes primeiro. O conteúdo não é tocado.
--
-- Onde a página mora: privada de quem é mestre vai para o quadro do mestre; as demais, para o dos
-- jogadores (QuadroRepository.selecionarPaginas diz o mesmo).
--
-- Os NOT EXISTS sobre quadro_lugar ignoram is_deleted de propósito: lugar tirado do quadro conta
-- como já tido, e rodar de novo não prende outra vez o que alguém soltou. O limite de lugares por
-- quadro não vale para esta colocação.
--
-- A zona e a grade nascem abaixo de tudo o que o quadro já tem, para não cobrir nada. A grade é a
-- mesma de quadro-pagina-grade.ts.

-- UP

CREATE TEMPORARY TABLE pagina_sem_lugar ON COMMIT DROP AS
SELECT pagina.id AS pagina_caderno_id,
       pagina.campanha_id,
       tipo_quadro.id AS tipo_quadro_id,
       (ROW_NUMBER() OVER (
         PARTITION BY pagina.campanha_id, tipo_quadro.id
         ORDER BY pagina.updated_date DESC, pagina.id DESC
       ) - 1)::INTEGER AS posicao
FROM (
  SELECT pagina_caderno.id, pagina_caderno.campanha_id, pagina_caderno.updated_date,
         CASE WHEN tipo_campanha_membro_papel.codigo = 'MESTRE' THEN 'MESTRE'
              ELSE 'JOGADOR' END AS quadro
  FROM pagina_caderno
  INNER JOIN campanha
    ON campanha.id = pagina_caderno.campanha_id AND campanha.is_deleted = false
  LEFT JOIN campanha_membro
    ON campanha_membro.campanha_id = pagina_caderno.campanha_id
   AND campanha_membro.usuario_id = pagina_caderno.usuario_autor_id
   AND campanha_membro.is_deleted = false
  LEFT JOIN tipo_campanha_membro_papel
    ON tipo_campanha_membro_papel.id = campanha_membro.tipo_campanha_membro_papel_id
   AND tipo_campanha_membro_papel.is_deleted = false
  WHERE pagina_caderno.is_deleted = false
) AS pagina
INNER JOIN tipo_quadro ON tipo_quadro.codigo = pagina.quadro AND tipo_quadro.is_deleted = false
WHERE NOT EXISTS (
  SELECT 1 FROM quadro_lugar
  WHERE quadro_lugar.pagina_caderno_id = pagina.id
    AND quadro_lugar.tipo_quadro_id = tipo_quadro.id
);

CREATE TEMPORARY TABLE base_do_caderno ON COMMIT DROP AS
SELECT grupo.campanha_id,
       grupo.tipo_quadro_id,
       zona_existente.id AS quadro_zona_id,
       COALESCE(zona_existente.posicao_x, MIN(ocupado.posicao_x), 0) AS posicao_x,
       COALESCE(zona_existente.posicao_y, MAX(ocupado.posicao_y) + 480, 0) AS posicao_y
FROM (SELECT DISTINCT campanha_id, tipo_quadro_id FROM pagina_sem_lugar) AS grupo
LEFT JOIN (
  SELECT campanha_id, tipo_quadro_id, posicao_x, posicao_y FROM quadro_lugar
  WHERE is_deleted = false
  UNION ALL
  SELECT campanha_id, tipo_quadro_id, posicao_x, posicao_y FROM quadro_zona
  WHERE is_deleted = false
) AS ocupado
  ON ocupado.campanha_id = grupo.campanha_id AND ocupado.tipo_quadro_id = grupo.tipo_quadro_id
LEFT JOIN LATERAL (
  SELECT quadro_zona.id, quadro_zona.posicao_x, quadro_zona.posicao_y
  FROM quadro_zona
  WHERE quadro_zona.campanha_id = grupo.campanha_id
    AND quadro_zona.tipo_quadro_id = grupo.tipo_quadro_id
    AND quadro_zona.nome = 'Do Caderno'
    AND quadro_zona.is_deleted = false
  ORDER BY quadro_zona.id
  LIMIT 1
) AS zona_existente ON true
GROUP BY grupo.campanha_id, grupo.tipo_quadro_id, zona_existente.id, zona_existente.posicao_x,
         zona_existente.posicao_y;

INSERT INTO quadro_zona
  (campanha_id, tipo_quadro_id, tipo_quadro_zona_id, nome, posicao_x, posicao_y, largura,
   created_date, updated_date, is_deleted)
SELECT base_do_caderno.campanha_id,
       base_do_caderno.tipo_quadro_id,
       (SELECT id FROM tipo_quadro_zona WHERE codigo = 'REGIAO' AND is_deleted = false),
       'Do Caderno', base_do_caderno.posicao_x, base_do_caderno.posicao_y, NULL::INTEGER,
       NOW(), NOW(), false
FROM base_do_caderno
WHERE base_do_caderno.quadro_zona_id IS NULL;

-- Numa zona que já existia, a grade começa depois dos lugares que já estão abaixo dela.
INSERT INTO quadro_lugar
  (campanha_id, tipo_quadro_id, tipo_quadro_item_id, pagina_caderno_id, posicao_x, posicao_y,
   largura, rotacao, created_date, updated_date, is_deleted)
SELECT pagina_sem_lugar.campanha_id,
       pagina_sem_lugar.tipo_quadro_id,
       (SELECT id FROM tipo_quadro_item WHERE codigo = 'PAGINA' AND is_deleted = false),
       pagina_sem_lugar.pagina_caderno_id,
       base_do_caderno.posicao_x + (casa.indice % 4) * 380,
       base_do_caderno.posicao_y + 90 + (casa.indice / 4) * 420,
       340, 0, NOW(), NOW(), false
FROM pagina_sem_lugar
INNER JOIN base_do_caderno
  ON base_do_caderno.campanha_id = pagina_sem_lugar.campanha_id
 AND base_do_caderno.tipo_quadro_id = pagina_sem_lugar.tipo_quadro_id
INNER JOIN LATERAL (
  SELECT (pagina_sem_lugar.posicao + (
    SELECT COUNT(*) FROM quadro_lugar
    WHERE quadro_lugar.campanha_id = base_do_caderno.campanha_id
      AND quadro_lugar.tipo_quadro_id = base_do_caderno.tipo_quadro_id
      AND quadro_lugar.posicao_y >= base_do_caderno.posicao_y
      AND quadro_lugar.is_deleted = false
  ))::INTEGER AS indice
) AS casa ON true;

-- DOWN

-- Sem reversão: depois de aplicada, os lugares colocados aqui não se distinguem dos que as pessoas
-- moveram. As tabelas do quadro continuam sendo revertidas pela 0042.
SELECT 1;
