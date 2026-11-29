# quadro-01-contrato-e-backend.spec.md

> Task 1/9 de [`quadro-investigacao-campanha.spec.md`](../backlog/quadro-investigacao-campanha.spec.md).
> O modelo, as decisões e as regras de visão estão lá. Esta tarefa não tem tela.

## Objetivo

Criar o schema, o contrato em `shared/`, as rotas REST, as regras de permissão e os eventos dos
dois quadros: itens (nota, documento, foto e página), lugares, fios, zonas e categorias. As
tarefas de tela consomem tudo isso sem decidir regra.

## Decisões ao abrir (2026-11-29)

- **Espectador lê as páginas compartilhadas** pelo quadro dos jogadores, só leitura (decisão do
  autor). O `SYSTEM.SPEC.md` §14 muda nesta tarefa. As rotas do Caderno continuam negando o
  espectador.
- **Nota solta é recuperável** (decisão do autor). Tirar nunca apaga a nota, e o `QuadroDto` traz
  `notasSoltas`: as notas do cargo de origem sem lugar ativo no quadro delas, com a mesma regra de
  privacidade.
- **Cargo de origem da nota** (técnica): `quadro_nota` grava o cargo em que a nota nasceu. É ele,
  e não o papel atual do autor nem o lugar, que decide quem altera o conteúdo.

## Entregáveis

1. **Schema** (skill `sql-migrations`, a partir da migration `0042`), com BaseEntity e soft
   delete:
   - **Cargo do quadro:** reaproveita `tipo_documento_organizacao` (`MESTRE`/`JOGADOR`). Se a
     revisão concluir que o nome não serve, cria `tipo_quadro` e registra o motivo.
   - **`quadro_nota`:** o conteúdo da nota. Colunas `campanha_id`, `usuario_autor_id`, `titulo`
     (1–120), `conteudo_markdown` (até 10 000) e `privado`. A nota do mestre nunca é privada (o
     quadro dele já é).
   - **Página privada:** a página de jogador marcada "Só eu vejo" é a página `PRIVADA` de hoje. A
     página compartilhada é a `ESQUADRAO`. O mestre escreve páginas `PRIVADA` dele. A
     `pagina_caderno` não ganha coluna nova nesta tarefa. Se a migração da `quadro-03` precisar
     de uma, ela é criada lá.
   - **`quadro_lugar`:**
     - colunas `campanha_id`, cargo do quadro e tipo do item (`tipo_quadro_item`: `NOTA`,
       `DOCUMENTO`, `PAGINA`);
     - uma referência por tipo (`quadro_nota_id`, `documento_id`, `pagina_caderno_id`), com
       CHECK de exatamente uma preenchida e coerente com o tipo;
     - `posicao_x`, `posicao_y`, `largura` (do conjunto da tarefa), `rotacao` (−3 a 3) e
       `quadro_categoria_id` (opcional);
     - índice único de um lugar ativo por item e quadro.
   - **`quadro_categoria`:**
     - colunas `campanha_id`, cargo, `nome` (1–40), `cor` e `ordem`;
     - a cor vem de um enum de paleta fixa em `shared/` (8 papéis, como no protótipo), não de hex
       livre;
     - no máximo 20 por quadro.
   - **`quadro_fio`:**
     - colunas `campanha_id`, cargo, `quadro_lugar_origem_id`, `quadro_lugar_destino_id`
       (diferentes e do mesmo quadro), `rotulo` (até 60) e `duvida`;
     - colunas de âncora de origem e de destino, nulas nesta tarefa (as tarefas 04 e 05 preenchem;
       formato definido aqui como JSONB validado em `shared/`).
   - **`quadro_zona`:** colunas `campanha_id`, cargo, tipo (`tipo_quadro_zona`: `REGIAO`,
     `LINHA_DO_TEMPO`), `nome` (1–60), `posicao_x`, `posicao_y`, e `largura` (usada pela linha do
     tempo).
   - **Limites por quadro:** 500 lugares, 1 000 fios e 50 zonas.
   - **Ao semear:** cada campanha nasce sem categorias. A tela oferece as sugestões ("Pista",
     "Suspeito", "Pergunta" e, no mestre, "Bastidor") na primeira abertura, sem gravar sozinha.
   - `docs/SCHEMA.md` atualizado. Inclui corrigir `pagina_caderno`, que está desatualizada (tipo,
     estado colaborativo e autor nulo).
2. **Contrato em `shared/`** (skill `dto-conventions`):
   - `QuadroDto` (o quadro inteiro do cargo, já filtrado para quem pede);
   - `QuadroLugar*Dto`, `QuadroNota*Dto`, `QuadroFio*Dto`, `QuadroZona*Dto`,
     `QuadroCategoria*Dto`;
   - os enums;
   - validadores com os limites acima.

   No `QuadroDto`, cada lugar traz o resumo do item:
   - nota: título, texto, autor e privado;
   - documento: título, começo do texto ou chave da imagem, e revelado;
   - página: título, autor, privado e o markdown.
3. **Backend** (`backend/src/modules/quadro/`, controller → service → repository):
   - `GET` do quadro do cargo e, para o mestre, `GET` explícito do quadro dos jogadores;
   - criar, alterar e excluir nota;
   - pôr e tirar um item do quadro (lugar), mover e categorizar;
   - criar, alterar e excluir fio, zona e categoria;
   - levar um item do quadro dos jogadores para o do mestre.

   A service é o único árbitro das regras da guarda-chuva. Documento é validado pela
   `DocumentoService` (mesma campanha, revelado no quadro dos jogadores). Página é validada pela
   `PaginaCadernoService` (mesma campanha, quem pode ler).
4. **Ganchos da Biblioteca** (skill `gerenciamento-de-impacto`, com seção de Impacto no
   relatório): ocultar, revelar e excluir documento propagam para os lugares. Uma página excluída
   tira os lugares e os fios dela. O gancho não cria dependência circular entre `DocumentoService`
   e o módulo do quadro. O relatório registra o mecanismo escolhido: evento interno, porta
   injetada ou cascata no repository.
5. **Tempo real** (broadcast-only, `SYSTEM.SPEC.md` §9, skill `tempo-real`):
   - eventos por recurso (`quadro:lugar-alterado`, `quadro:fio-alterado`,
     `quadro:zona-alterada`, `quadro:categoria-alterada`, `quadro:item-alterado`,
     `quadro:removido`), com o cargo do quadro no payload;
   - o quadro do mestre emite só para `campanha:<id>:mestre`;
   - o dos jogadores emite para `campanha:<id>` e `campanha:<id>:espectador`;
   - evento de item privado vai só para o mestre e para as conexões do autor. Não existe sala por
     usuário hoje, então a tarefa cria o mecanismo e documenta;
   - ocultar documento emite a remoção dos lugares dele só com ids, sem título;
   - o cliente refaz o `GET` ao reconectar.
6. **Documentação:** `SYSTEM.SPEC.md` §9 e §14 com salas, eventos e regras dos quadros, e
   `HISTORY.md`.

## Critérios de Aceite

1. Em REST e em evento:
   - jogador e espectador recebem 404 no quadro do mestre;
   - nenhum evento do quadro do mestre chega a `campanha:<id>` nem a `campanha:<id>:espectador`;
   - há testes de service e de gateway.
2. Um item privado de jogador não aparece no `GET` nem em nenhum evento recebido por outro jogador
   ou pelo espectador. O mestre e o autor o recebem. Os fios que tocam nele seguem a mesma regra.
   Há testes.
3. O mestre e o espectador recebem 403 ao escrever no quadro dos jogadores. O mestre recebe 403 ao
   alterar o conteúdo de um item dos jogadores levado ao quadro dele.
4. Documento:
   - ocultar tira os lugares do quadro dos jogadores, sem o título no evento;
   - revelar de novo traz de volta na mesma posição;
   - excluir apaga lugares e fios nos dois quadros.
5. Levar um item para o quadro do mestre cria um lugar novo para o mesmo item. Alterar o item no
   quadro dos jogadores muda o resumo nos dois `GET`.
6. Fio entre quadros diferentes, fio para o mesmo lugar e categoria de outro quadro são recusados
   com 400.
7. `npm run repo:test`, lint e builds passam. `npm run repo:verificar` está limpo.

## Fora de Escopo

- Qualquer tela (tarefas 02 em diante).
- Âncoras de trecho e de ponto preenchidas (só o formato é reservado aqui; tarefas 04 e 05).
- Migrar as páginas existentes para lugares (`quadro-03`).
- Presença e arrasto ao vivo (`quadro-06`).

## Dependências

- A guarda-chuva e os anexos dela.
- `docs/specs/done/biblioteca-pastas.spec.md`.
- `docs/specs/done/caderno-esquadrao-colaborativo.spec.md`.
- Skills `sql-migrations`, `dto-conventions`, `tempo-real` e `gerenciamento-de-impacto`.

## Riscos e Mitigação

- **Sala por usuário para o privado.** É mecanismo novo no gateway. Os eventos de item privado são
  testados com três sockets: autor, outro jogador e espectador.
- **Três referências no lugar.** O CHECK de "exatamente uma" e o índice único por item e quadro
  precisam aparecer no teste de repository, não só na migration.
