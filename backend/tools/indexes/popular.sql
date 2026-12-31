-- Enche um banco LOCAL já migrado e sem seed com dados inventados, para medir as consultas
-- (tools/indexes/medir-consultas.ts). Uma campanha, a 2, concentra 60 mil das 400 mil rolagens. As travas de
-- ligação ficam desligadas durante a carga; por isso nunca use num banco com dados de verdade.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL session_replication_role = replica;
SELECT setseed(0.42);
-- Recusa um banco que já tem campanhas e volta ao 1 as sequências das tabelas vazias: os dados abaixo contam com
-- ids a partir do 1, e uma carga que falhou no meio deixa as sequências adiantadas.
DO $$
DECLARE linha record; vazia boolean;
BEGIN
  IF EXISTS (SELECT 1 FROM campanha) THEN
    RAISE EXCEPTION 'Carga recusada: este banco já tem campanhas. Use um banco novo, só com as migrations.';
  END IF;
  FOR linha IN
    SELECT tabela.oid::regclass AS tabela, sequencia.oid::regclass AS sequencia
      FROM pg_class sequencia
      JOIN pg_depend dependencia ON dependencia.objid = sequencia.oid AND dependencia.deptype IN ('a', 'i')
      JOIN pg_class tabela ON tabela.oid = dependencia.refobjid
     WHERE sequencia.relkind = 'S' AND tabela.relnamespace = 'public'::regnamespace
  LOOP
    EXECUTE format('SELECT NOT EXISTS (SELECT 1 FROM %s)', linha.tabela) INTO vazia;
    IF vazia THEN PERFORM setval(linha.sequencia, 1, false); END IF;
  END LOOP;
END $$;
INSERT INTO usuario(login,senha,nome,tipo_usuario_id,token_versao,created_date,updated_date,is_deleted)
 SELECT 'u'||i,'x','Pessoa '||i,(SELECT min(id) FROM tipo_usuario),0,now(),now(),false FROM generate_series(1,800) i;
INSERT INTO campanha(nome,codigo_convite,codigo_convite_espectador,tipo_motor_id,created_date,updated_date,is_deleted)
 SELECT 'Campanha '||i,'c'||i,'e'||i,(SELECT min(id) FROM tipo_motor),now(),now(),false FROM generate_series(1,300) i;
INSERT INTO campanha_membro(campanha_id,usuario_id,tipo_campanha_membro_papel_id,created_date,updated_date,is_deleted)
 SELECT c, 1+((c*7+k*13)%800), CASE WHEN k=0 THEN (SELECT id FROM tipo_campanha_membro_papel WHERE codigo='MESTRE') ELSE (SELECT id FROM tipo_campanha_membro_papel WHERE codigo='JOGADOR') END, now(),now(),false FROM generate_series(1,300) c, generate_series(0,6) k;
INSERT INTO ficha(campanha_id,usuario_id,tipo_ficha_id,nome,dados,tipo_motor_id,ficha_origem_id,created_date,updated_date,is_deleted)
 SELECT CASE WHEN i%10=0 THEN NULL ELSE 1+i%300 END, 1+(((1+i%300)*7+(i%7)*13)%800),(SELECT min(id) FROM tipo_ficha),'Ficha '||i,jsonb_build_object('classe','X','estado',jsonb_build_object('vidaAtual',10,'vidaMaxima',20),'anotacoes',CASE WHEN i%3=0 THEN 'nota da missao' END,'peso',repeat(md5(i::text),200)),(SELECT min(id) FROM tipo_motor),CASE WHEN i%20=0 THEN i-1 END,now()-i*interval '1 min',now()-i*interval '1 min',i%15=0 FROM generate_series(1,6000) i;
INSERT INTO usuario_ficha_acesso(ficha_id,usuario_id,created_date,updated_date,is_deleted) SELECT i,1+(i*31)%800,now(),now(),false FROM generate_series(1,6000) i;
INSERT INTO cena(campanha_id,tipo_cena_id,tipo_cena_status_id,nome,ordem,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_cena),(SELECT min(id) FROM tipo_cena_status)+(i%3),'Cena '||i,i,now(),now(),false FROM generate_series(1,6000) i;
INSERT INTO encontro(campanha_id,tipo_encontro_status_id,nome,rodada_atual,turno_indice,cena_id,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_encontro_status)+(i%3),'E'||i,1,0,i,now(),now(),false FROM generate_series(1,4000) i;
INSERT INTO encontro_combatente(encontro_id,ficha_id,nome_avulso,vida_maxima_avulso,vida_atual_avulso,cor_avulso,iniciativa,cadencia,ordem,condicoes,turnos_por_rodada,created_date,updated_date,is_deleted)
 SELECT 1+i%4000,CASE WHEN i%2=0 THEN 1+((i%4000)*17+(i/4000)*301)%6000 END,CASE WHEN i%2=1 THEN 'Avulso' END,CASE WHEN i%2=1 THEN 30 END,CASE WHEN i%2=1 THEN 20 END,CASE WHEN i%2=1 THEN '#aa3344' END,i%30,'SINGULAR',i,'[]',1,now(),now(),false FROM generate_series(1,32000) i;
INSERT INTO encontro_evento(encontro_id,encontro_combatente_id,tipo,rodada,turno,texto,created_date,updated_date,is_deleted)
 SELECT 1+i%4000,1+i%32000,'TURNO',1+(i/4000)%10,1,'texto do evento',now()-i*interval '1 s',now(),false FROM generate_series(1,200000) i;
-- A campanha 2 fica com 60 mil rolagens; o resto se espalha pelas outras.
INSERT INTO rolagem(ficha_id,campanha_id,usuario_id,rotulo,tipo_rolagem_visibilidade_id,resultado,encontro_combatente_id,formula,created_date,updated_date,is_deleted)
 SELECT CASE WHEN i%8=0 THEN NULL WHEN i<=60000 THEN 1+300*(i%8) ELSE 1+(i*7)%6000 END, CASE WHEN i<=60000 THEN 2 ELSE 1+i%300 END,1+i%800,'Ataque',(SELECT min(id) FROM tipo_rolagem_visibilidade)+(i%2),jsonb_build_object('dados',jsonb_build_array(1,2,3,4),'total',i%40,'d',repeat('x',200)),CASE WHEN i%8=0 THEN 1+i%32000 END,'2d6+3',now()-(random()*400)*interval '1 day',now(),i%50=0 FROM generate_series(1,400000) i;
INSERT INTO documento(busca,campanha_id,tipo_documento_id,titulo,conteudo_markdown,revelado,ordem,created_date,updated_date,is_deleted)
 SELECT '',1+i%300,(SELECT min(id) FROM tipo_documento),'Documento '||i,'relatorio da missao antiga '||md5(i::text)||repeat(' lorem ipsum',30),i%2=0,i,now(),now(),false FROM generate_series(1,20000) i;
INSERT INTO documento_pasta(campanha_id,tipo_documento_organizacao_id,documento_pasta_mae_id,nome,ordem,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_documento_organizacao),CASE WHEN i>600 THEN i-600 END,'P',i,now(),now(),false FROM generate_series(1,6000) i;
INSERT INTO documento_pasta_vinculo(documento_id,documento_pasta_id,tipo_documento_organizacao_id,ordem,created_date,updated_date,is_deleted)
 SELECT i,1+i%6000,(SELECT min(id) FROM tipo_documento_organizacao),i,now(),now(),false FROM generate_series(1,20000) i;
INSERT INTO pagina_caderno(campanha_id,usuario_autor_id,titulo,conteudo_markdown,busca,tipo_pagina_caderno_id,estado_colaborativo,created_date,updated_date,is_deleted)
 SELECT 1+i%300,CASE WHEN i%5=0 THEN NULL ELSE 1+(((1+i%300)*7+(i%7)*13)%800) END,'Pagina '||i,'anotacao da missao antiga '||md5(i::text),to_tsvector('contratados_portugues','Pagina anotacao da missao antiga '||md5(i::text)),CASE WHEN i%5=0 THEN (SELECT id FROM tipo_pagina_caderno WHERE codigo='ESQUADRAO') ELSE (SELECT id FROM tipo_pagina_caderno WHERE codigo='PRIVADA') END,CASE WHEN i%5=0 THEN '\x00'::bytea END,now(),now(),false FROM generate_series(1,30000) i;
UPDATE documento SET busca=to_tsvector('contratados_portugues',titulo||' '||conteudo_markdown);
INSERT INTO cena_documento(cena_id,documento_id,ordem,em_foco,no_palco,created_date,updated_date,is_deleted)
 SELECT 1+i%6000,1+(i*3)%20000,i,false,i<6000,now(),now(),false FROM generate_series(1,20000) i;
INSERT INTO calendario_evento(campanha_id,usuario_autor_id,titulo,inicio_data,cor,oculto,created_date,updated_date,is_deleted)
 SELECT 1+i%300,1+i%800,'Ev',date '2026-01-01'+(i%400),'#aa3344',false,now(),now(),false FROM generate_series(1,15000) i;
INSERT INTO calendario_anexo(campanha_id,usuario_autor_id,tipo_calendario_anexo_id,calendario_evento_id,documento_id,pagina_caderno_id,created_date,updated_date,is_deleted)
 SELECT 1+i%300,1+i%800,(SELECT min(id) FROM tipo_calendario_anexo),1+i%15000,CASE WHEN i%2=0 THEN 1+i%20000 END,CASE WHEN i%2=1 THEN 1+i%30000 END,now(),now(),false FROM generate_series(1,15000) i;
INSERT INTO quadro_nota(campanha_id,usuario_autor_id,tipo_quadro_id,titulo,conteudo_markdown,privado,created_date,updated_date,is_deleted)
 SELECT 1+i%300,1+i%800,(SELECT min(id) FROM tipo_quadro)+(i%2),'Nota','x',false,now(),now(),false FROM generate_series(1,15000) i;
INSERT INTO quadro_categoria(campanha_id,tipo_quadro_id,tipo_quadro_categoria_cor_id,nome,ordem,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_quadro)+(i%2),(SELECT min(id) FROM tipo_quadro_categoria_cor),'Cat',i,now(),now(),false FROM generate_series(1,3000) i;
INSERT INTO quadro_zona(campanha_id,tipo_quadro_id,tipo_quadro_zona_id,nome,posicao_x,posicao_y,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_quadro)+(i%2),(SELECT min(id) FROM tipo_quadro_zona),'Z',0,0,now(),now(),false FROM generate_series(1,3000) i;
INSERT INTO quadro_lugar(campanha_id,tipo_quadro_id,tipo_quadro_item_id,quadro_nota_id,documento_id,pagina_caderno_id,quadro_categoria_id,quadro_zona_linha_id,quando_minuto,posicao_x,posicao_y,largura,rotacao,usuario_autor_id,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_quadro)+(i%2),(SELECT min(id) FROM tipo_quadro_item)+(i%3),CASE WHEN i%3=0 THEN 1+i/3 END,CASE WHEN i%3=1 THEN 1+i/3 END,CASE WHEN i%3=2 THEN 1+i/3 END,1+i%3000,CASE WHEN i%6=0 THEN 1+i%3000 END,CASE WHEN i%6=0 THEN i%1440 END,0,0,200,0,1+i%800,now(),now(),false FROM generate_series(1,40000) i;
INSERT INTO quadro_fio(campanha_id,tipo_quadro_id,quadro_lugar_origem_id,quadro_lugar_destino_id,duvida,created_date,updated_date,is_deleted)
 SELECT 1+i%300,(SELECT min(id) FROM tipo_quadro)+(i%2),i,1+(i+300)%40000,false,now(),now(),false FROM generate_series(1,30000) i;
INSERT INTO ficha_mudanca(ficha_id,usuario_id,codigo,revisao,revisao_base,mudancas,mudancas_desfazer,created_date,updated_date,is_deleted)
 SELECT 1+i%6000,1+i%800,'k'||i,1+i/6000,i/6000,'[]','[]',now(),now(),false FROM generate_series(1,200000) i;
INSERT INTO usuario_passagem(usuario_id,token_versao,codigo_hash,expiracao_data,created_date,updated_date,is_deleted) SELECT 1+i%800,0,md5(i::text),now(),now(),now(),false FROM generate_series(1,20000) i;
INSERT INTO usuario_impersonacao(admin_origem_id,usuario_alvo_id,impersonacao_data,created_date,updated_date,is_deleted) SELECT 1,1+i%800,now(),now(),now(),false FROM generate_series(1,2000) i;
INSERT INTO livro(codigo,titulo,ordem,created_date,updated_date,is_deleted) SELECT 'l'||i,'L',i,now(),now(),false FROM generate_series(1,2) i ON CONFLICT DO NOTHING;
INSERT INTO livro_versao(livro_id,tipo_livro_versao_situacao_id,numero,formato,conteudo,publicacao_data,usuario_id,created_date,updated_date,is_deleted) SELECT (SELECT min(id) FROM livro)+i%2,(SELECT min(id) FROM tipo_livro_versao_situacao),'v'||i,1,'{}',now(),1,now(),now(),false FROM generate_series(1,200) i;
INSERT INTO regra_peca(livro_id,peca_pai_id,tipo_regra_peca_id,identificador,ancora,ordem,dados,revisao,created_date,updated_date,is_deleted) SELECT (SELECT min(id) FROM livro)+i%2,CASE WHEN i>200 THEN i-200 END,(SELECT min(id) FROM tipo_regra_peca),gen_random_uuid(),'a'||i,i,'{}',1,now(),now(),false FROM generate_series(1,12000) i;
INSERT INTO regra_peca_ancora_antiga(livro_id,regra_peca_id,ancora,created_date,updated_date,is_deleted) SELECT (SELECT min(id) FROM livro)+i%2,i,'z'||i,now(),now(),false FROM generate_series(1,3000) i;
COMMIT;
VACUUM ANALYZE;
