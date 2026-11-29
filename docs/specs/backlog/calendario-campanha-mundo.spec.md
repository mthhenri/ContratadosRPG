# calendario-campanha-mundo.spec.md

> Task avulsa (feature nova). Origem: Sessão 5 da campanha (10/11/2026): faltava um jeito de **ancorar as
> datas da história**, e os jogadores conferiam "que dia é hoje" fora do site. Pedido **B** de
> `PEDIDO_CLAUDE_CODE_SPECS_SITE.md`. Decisões fechadas com o autor em **29/11/2026**; o mockup aprovado
> está em [`calendario-campanha-mundo/mockup.md`](calendario-campanha-mundo/mockup.md).
> **Independe** do remodelamento de campanhas/missões (`campanhas-missoes-esquadrao-levantamento.spec.md`).
> Esta etapa é só especificação: nenhum código.

## Objetivo

Um **calendário do mundo do jogo** (não da vida real), compartilhado pela campanha. O mestre define **que dia
é hoje dentro do jogo**; mestre e jogadores registram **acontecimentos** (de um dia ou de vários, cada um
com a sua cor) e **atrelam** a eles, ou ao próprio dia, **documentos da Biblioteca** e **páginas do
Caderno**. Clicar no anexo abre o documento ou a página. O Quadro de investigação entra depois como um
terceiro tipo de anexo.

## Decisões do autor (29/11/2026)

| # | Tema | Decisão |
|---|---|---|
| 1 | Calendário | Gregoriano comum (meses e dias normais). O ano é livre: o mestre usa o ano do mundo. |
| 2 | Hoje no jogo | O mestre define a data de hoje. Ela fica destacada e guia o que é passado e futuro. |
| 3 | Futuro | Os dias depois de hoje **existem e ficam esmaecidos**; aceitam registros planejados (prazo, missão prevista). Nada no futuro é bloqueado. |
| 4 | Acontecimento | **Título**, **data de início**, **data de fim opcional** (sem fim = vale só o dia de início), **cor** e **descrição opcional**. Sem campo "tipo". |
| 5 | Vários dias | Um acontecimento com fim aparece como **faixa contínua** da cor escolhida, atravessando semanas. |
| 6 | Cor | **Cor personalizada**, escolhida no seletor de cor RGB, e não numa paleta fechada. O mockup mostrava 8 amostras; o autor pediu cor livre. |
| 7 | Direção do vínculo | **Do calendário para fora**: o anexo é criado no calendário e aponta para o documento ou a página. |
| 8 | Onde se atrela | **Nos dois lugares**: no **dia** (fica "preso ao dia") ou num **acontecimento** (fica preso a ele e o acompanha em todos os dias da faixa). |
| 9 | Gesto | **Botão direito** no dia ou no acontecimento abre o menu de ações; no toque, **toque longo** faz o mesmo. |
| 10 | Anexo | Documento da Biblioteca ou página do Caderno (pessoal ou do esquadrão). O Quadro fica para depois. |

### Decisões do agente, aceitas pelo autor ao aprovar o mockup

- Só o **mestre** muda o "hoje".
- **Jogador** cria acontecimentos e anexos; edita e remove **só os seus**. O **mestre** mexe em tudo.
- O mestre pode deixar um acontecimento **oculto** dos jogadores e revelá-lo depois, como na Biblioteca.
- O **espectador** vê o que é público e não cria nada.
- **Anexo não dá acesso.** Quem não pode ler o documento ou a página vê o anexo **bloqueado e sem título**.
  A página do caderno pessoal atrelada só abre para o autor; o resto da mesa vê "página pessoal de <nome>".

## Estado atual encontrado no código e na documentação

| Tema | Achado |
|---|---|
| Calendário | **Não existe**: nenhuma tabela, DTO, tela ou menção em `SCHEMA.md`. |
| Missão | Não é entidade. O único estado de missão é o booleano `campanha.naBase`. Aqui, uma missão é só um acontecimento com início e fim. |
| Regra do jogo | `docs/core/sistema-v4.1.5.md` §"Missões": "Dias Operacionais" são a unidade narrativa in-game. A precisão do calendário é **dia**; não há hora. |
| Biblioteca | `documento` com `revelado` (oculto ao nascer, o mestre revela). O jogador só lê o que está revelado. |
| Caderno | `pagina_caderno` com `tipo_pagina_caderno` `PRIVADA` (do autor) ou `ESQUADRAO` (do esquadrão, colaborativa por Yjs), migration `0026`. O espectador não acessa o Caderno (`SYSTEM.SPEC.md` §14). |
| Cor livre | Já há `<input type="color">` nativo em 4 telas (cor da ficha, cor do combatente) e validação `^#[0-9a-f]{6}$` em `encontro.service.ts`. **Não há primitivo** de seletor de cor em `shared/ui/`. A luminância WCAG vive em `core/services/tema.service.ts` (`luminanciaRelativa`). |
| Tempo real | Broadcast-only, escrita só por REST (§9). Padrão de **invalidador sem dados** (`documento:organizacao-alterada`): o evento só avisa e cada cliente refaz o GET no próprio recorte. |
| Migrations | Última: `0041 - Varios encontros por cena.sql`. A `quadro-01` também reivindica a `0042`; quem entrar primeiro fica com ela e a outra usa a seguinte. |

## Proposta

### Data do jogo

- A data do jogo é uma **data de calendário pura** (ano, mês, dia), **não um instante**. No banco é `DATE`
  com sufixo `_data` (data de negócio, `CONVENTIONS`); trafega como texto **`AAAA-MM-DD`**.
- **Nunca** construir `Date` do JavaScript a partir dela, porque o fuso local desloca o dia.
- Toda a aritmética vive em **funções puras em `shared/`**, sobre inteiros:
  - somar dias;
  - intervalo inclusivo e duração;
  - dia da semana;
  - grade do mês (semanas de domingo a sábado, com os dias de borda dos meses vizinhos);
  - recorte de uma faixa por semana, para a grade desenhar o pedaço de cada linha.
- Intervalo **inclusivo**: de 02/03 a 05/03 são 4 dias. Sem `fim_data`, vale só `inicio_data`.

### Tabelas (skill `sql-migrations`; BaseEntity, soft delete, `INSERT … SELECT … RETURNING`)

- **`campanha.calendario_hoje_data`** (`DATE`, nulo): o "hoje" do jogo. É uma coluna em `campanha`
  porque é um só valor por campanha. Enquanto for nulo, o calendário abre no mês corrente da vida real e
  o mestre vê o aviso "Defina o dia de hoje no jogo".
- **`calendario_evento`** (o acontecimento):
  - `campanha_id`, `usuario_autor_id`;
  - `titulo` (1–120), `descricao` (até 2 000, texto simples);
  - `inicio_data`, `fim_data` (nulo), com CHECK `fim_data >= inicio_data` e duração máxima de 1 000 dias;
  - `cor` (`VARCHAR(7)`, CHECK `^#[0-9a-f]{6}$`, gravada em minúsculas);
  - `oculto` (boolean, `false` por padrão; só o mestre altera).
  - Índice por `(campanha_id, inicio_data)`.
- **`tipo_calendario_anexo`**: `DOCUMENTO` e `PAGINA_CADERNO`. O Quadro entra depois como um novo valor.
- **`calendario_anexo`**:
  - `campanha_id`, `usuario_autor_id`, `tipo_calendario_anexo_id`;
  - **onde está preso**: `calendario_evento_id` **ou** `anexo_data` (o dia), com CHECK de exatamente um
    preenchido;
  - **para onde aponta**: `documento_id` **ou** `pagina_caderno_id`, com CHECK de exatamente um,
    coerente com o tipo;
  - índice único de um anexo ativo por (lugar, alvo), para que o mesmo documento não seja atrelado duas
    vezes ao mesmo lugar;
  - no máximo 20 anexos por acontecimento ou por dia.
- O fecho da tarefa registra onde cada dado vive (coluna × `tipo_*` × JSONB) e atualiza `docs/SCHEMA.md`.

### Permissões (validadas na service; valem para REST e socket)

| Ação | Mestre | Jogador | Espectador |
|---|---|---|---|
| Ver calendário, acontecimentos públicos e anexos | ✅ | ✅ | ✅ |
| Ver acontecimento `oculto` e os anexos dele | ✅ | ❌ | ❌ |
| Mudar o hoje | ✅ | ❌ | ❌ |
| Criar acontecimento | ✅ | ✅ | ❌ |
| Editar ou remover acontecimento | ✅ qualquer | só o próprio | ❌ |
| Ocultar ou revelar acontecimento | ✅ | ❌ | ❌ |
| Atrelar a um dia ou a um acontecimento visível | ✅ | ✅ | ❌ |
| Remover anexo | ✅ qualquer | só o próprio | ❌ |

- **O alvo do anexo nunca vaza.** Para cada anexo, a resposta traz o título e o link só se **quem pede**
  pode abrir o alvo:
  - documento: o mestre, ou um documento revelado;
  - página `ESQUADRAO`: mestre ou jogador membro, e nunca o espectador;
  - página `PRIVADA`: só o autor.

  Se não pode abrir, vem `bloqueado: true`, sem título e sem id do alvo. Na página `PRIVADA` alheia vem só
  o nome do autor ("página pessoal de Rook").
- Ao atrelar, só se pode escolher um alvo que **quem atrela** pode abrir. O seletor lista apenas esses.
- **Acontecimento oculto** nunca sai na sala cheia, em busca ou em contagem, nem como "existe algo aqui".
- Alvo apagado (documento ou página com soft delete): o anexo some da resposta e não aparece bloqueado.

### Tempo real (skill `tempo-real`)

- Escrita **só por REST**; a service emite **depois** de salvar. O evento é um invalidador **sem dados**,
  `calendario:alterado { campanhaId }`:
  - o que for público vai para `campanha:<id>`;
  - mudança em acontecimento oculto vai só para `campanha:<id>:mestre`.

  Cada cliente refaz o GET do mês, ou da agenda, no seu recorte, como em `documento:organizacao-alterada`.
- Revelar ou ocultar um documento ou uma página muda o que um anexo mostra. O calendário escuta os
  invalidadores que já existem da Biblioteca e do Caderno e refaz o GET; não há evento novo para isso.
- Ressincroniza ao reconectar. Na edição concorrente, o último a gravar vence.

### Interface (mockup aprovado; skills `design-fidelity` e `verify`)

- **Superfície:** página `/campanhas/:id/calendario`, com item **Calendário** em "Ir para" da coluna de
  ações (mestre, jogador e espectador). O análogo aprovado é a página da Biblioteca (ui-47): mesmo
  cabeçalho, coluna e densidade. Painel flutuante fica fora desta tarefa.
- **Faixa "Hoje no jogo"** no topo: data, dia da semana e o acontecimento em andamento ("dia 3 de 5").
  Para o mestre, o botão **Mudar hoje**. Na página da campanha aparece uma versão pequena da faixa.
- **Visão Mês** (padrão acima de 560 px):
  - grade de domingo a sábado com navegação ‹ › e "Ir para hoje";
  - o dia de hoje destacado e os dias futuros esmaecidos;
  - faixas contínuas para os acontecimentos de vários dias e ponto com título para os de um dia;
  - marcador de quantos anexos estão presos ao dia;
  - em dia lotado, "+N" abre o dia.
- **Visão Agenda** (padrão no celular, até 560 px): lista cronológica em "Por vir", "Hoje" e "Antes", com
  faixa e dados de cada acontecimento.
- **Dia aberto:** painel ao lado no desktop, gaveta no celular, com navegação de dia ‹ ›. Mostra os
  acontecimentos que tocam o dia, cada um com os seus anexos, e embaixo "Preso ao dia".
- **Menu do botão direito** (toque longo no celular; também o botão ⋯ de cada item, para teclado):
  - no **dia**: Novo acontecimento · Atrelar documento… · Atrelar página do caderno… · Tornar hoje
    (mestre);
  - no **acontecimento**: Atrelar documento… · Atrelar página do caderno… · Editar · Ocultar dos
    jogadores (mestre) · Remover (`perigo`);
  - os itens que o papel não pode usar não aparecem.
- **Formulário do acontecimento** (modal):
  - campos: título, início, fim opcional (com a ajuda "sem fim, vale só o dia de início" e a duração
    calculada), cor, descrição e "Oculto dos jogadores" (só para o mestre);
  - uma prévia da faixa.
- **Cor personalizada:**
  - o campo abre o **seletor de cor RGB** e começa na cor de destaque do tema;
  - o texto da faixa é escuro ou claro conforme a **luminância** da cor escolhida, para manter 4,5:1;
  - a função de contraste fica pura e testada.
- **Atrelar** (modal com duas abas):
  - **Documento da Biblioteca**: árvore de pastas, busca, marca "já atrelado" e o selo Oculto/Revelado
    para o mestre;
  - **Página do caderno**: "Caderno do esquadrão" e "Meu caderno", com busca;
  - permite seleção múltipla.
- Primitivos de `shared/ui` pela API completa: `modal`, `menu-acoes` (com `perigo`), `segmentado`,
  `campo`, `botao`, `botao-icone`, `gaveta`, `estado-vazio`, `esqueleto`, `pasta-linha` e o novo
  `app-seletor-cor` e `app-grade-calendario` (ambos decididos pelo autor; ver "Perguntas abertas").

## Ordem de implementação (cada fatia é um commit verificável)

1. **Contrato e backend:**
   - funções puras de data e de contraste em `shared/`;
   - DTOs (skill `dto-conventions`, `Calendario…Dto`) e enum `TipoCalendarioAnexoEnum`;
   - migration, repository, service com permissões e emissão, e controller fino;
   - testes de permissão por papel e de vazamento.
2. **Página:** primitivos `app-seletor-cor` e `app-grade-calendario` (com specs e registro em
   `DESIGN.md`), visões Mês e Agenda, dia aberto, faixa de hoje e "Mudar hoje", formulário do acontecimento
   com cor, menus, estados vazio, carregando e erro, e entrada na coluna de ações e na página da
   campanha.
3. **Anexos:** modal Atrelar (Biblioteca e Caderno), anexos no dia e no acontecimento, abrir o alvo pelo
   clique (Biblioteca no documento, Caderno na página) e anexo bloqueado.

## Critérios de Aceite

- **Data:**
  - `2027-02-28 + 1`, `2028-02-28 + 2` (bissexto), `2026-12-31 + 1` e uma faixa que cruza mês e ano
    passam nos testes **e** aparecem certas na tela;
  - o navegador em UTC−12 e UTC+14 não desloca nenhum dia;
  - um acontecimento sem fim ocupa exatamente o dia de início.
- **Cor:**
  - qualquer `#rrggbb` escolhido aparece na faixa;
  - o backend recusa valor fora do formato;
  - o texto da faixa passa em 4,5:1 para uma cor clara (`#e5e7eb`) e para uma escura (`#1a1e24`).
- **Permissões** (teste de API por papel: mestre, jogador autor, jogador não autor, espectador, não
  membro):
  - jogador não edita nem remove acontecimento ou anexo de outro;
  - acontecimento oculto e os anexos dele nunca chegam a jogador ou espectador, nem por evento de socket;
  - anexo para documento oculto, página pessoal alheia ou página do esquadrão (para o espectador) chega
    bloqueado e sem título;
  - atrelar um alvo que não se pode abrir é recusado.
- **Anexos:**
  - atrelar ao dia e a um acontecimento pelo botão direito (desktop) e pelo toque longo (360×800);
  - clicar abre o documento na Biblioteca ou a página no Caderno;
  - o anexo de um acontecimento de 4 dias aparece em qualquer um dos 4 dias abertos;
  - revelar o documento desbloqueia o anexo sem recarregar.
- **Tempo real** com dois usuários (`verify`):
  - jogador cria um acontecimento e o mestre vê sem recarregar;
  - mestre muda o hoje e o jogador vê;
  - mestre revela um oculto e o jogador passa a ver;
  - a reconexão ressincroniza.
- **Gate visual completo** (`verify`, `design-fidelity`) em `1920×1080` e `360×800`, além de `960×1080`:
  - Mês e Agenda, mês vazio, várias faixas sobrepostas, faixa que cruza semana;
  - dia com muitos itens ("+N"), título longo, cor clara e cor escura;
  - menu nos dois lugares, modais, anexo bloqueado;
  - visão do mestre, do jogador e do espectador.

  A comparação é feita com a Biblioteca e com o mockup. Também conferir: sem overflow, foco visível,
  contraste e alvos de 44 px.
- `npm run test` e lint dos três workspaces, e `repo:verificar`.

## Fora de Escopo

- Anexo do **Quadro de investigação** (entra como novo `tipo_calendario_anexo` quando o quadro existir). A
  `quadro-09-linha-do-tempo` pode, por decisão do autor, ler o "hoje" daqui.
- Vínculo inverso (um trecho do Caderno apontando para um acontecimento) e backlinks (`I-022`).
- Entidade `missao`, prestígio, pagamento e status de missão.
- Calendário próprio (meses e dias do mundo), hora do dia, fusos do mundo do jogo.
- Eventos automáticos de ficha (morte, entrada) e estado "morto" na ficha.
- Painel flutuante do calendário, notificações, lembretes e exportação.
- Edição colaborativa (Yjs) de um acontecimento.

## Impacto (skill `gerenciamento-de-impacto`)

| Camada | Efeito |
|---|---|
| `shared/` | Novo diretório de calendário (datas e contraste), DTOs e enum; nada em `regras/`. Se `luminanciaRelativa` sair de `tema.service.ts` para `shared/`, o tema vira consumidor (avaliar). |
| Banco | Coluna em `campanha` e 3 tabelas novas, na próxima migration livre. |
| Backend | Novo módulo `calendario`; `CampanhaGateway` ganha a emissão; leitura de `documento` e `pagina_caderno` só para decidir visibilidade. |
| Frontend | Novo módulo de página; item na coluna de ações e faixa na campanha; consome Biblioteca e Caderno para abrir o alvo. |
| `shared/ui` | Dois primitivos novos, decididos pelo autor: `app-seletor-cor` e `app-grade-calendario`. Nenhum consumidor existente muda nesta tarefa. |
| Tempo real | `calendario:alterado` e escuta dos invalidadores da Biblioteca e do Caderno. |
| Docs | `SCHEMA`, `SYSTEM.SPEC` §9 e §14, `DESIGN.md`, `CONTEXT`, `HISTORY`, `MEMORY`. |

## Riscos e Mitigação

- **Dia deslocado por fuso:** texto `AAAA-MM-DD`, `DATE` sem fuso, aritmética em inteiros, teste em fusos
  extremos.
- **Vazamento** de acontecimento oculto ou de título de anexo: a decisão de visibilidade fica na service e
  é testada por canal (REST, socket, contagem).
- **Cor livre ilegível ou fora do tema:** texto da faixa por luminância; o tema escuro é o padrão de
  teste.
- **Escopo crescer para "sistema de missões":** recusado aqui.

## Perguntas abertas (todas respondidas em 29/11/2026)

1. ~~**Seletor de cor**~~ — **decidido (29/11/2026): criar `app-seletor-cor`** em `shared/ui/`, que
   embrulha o `<input type="color">` nativo numa amostra no padrão do `campo` (rótulo, foco visível,
   alvo de 44 px, valor `#rrggbb`), com spec e entrada em `docs/design/DESIGN.md`. Os 4 usos atuais
   (cor da ficha, do combatente e do avatar da criatura) **não** migram nesta tarefa; migrá-los é
   decisão separada do autor (skill `gerenciamento-de-impacto`).
2. ~~**Grade do mês**~~ — **decidido (29/11/2026): primitivo `app-grade-calendario` em `shared/ui/`**,
   genérico e sem regra de calendário de campanha:
   - recebe o mês, o dia de hoje, o dia selecionado e as faixas já recortadas por semana (funções puras
     de `shared/`);
   - desenha a grade de domingo a sábado, os dias de borda dos meses vizinhos, o hoje, o selecionado, os
     dias futuros esmaecidos, as faixas contínuas, os pontos de um dia e o "+N";
   - emite clique, menu de contexto (botão direito e toque longo) e teclado (setas movem o dia, Enter
     abre) por dia e por faixa;
   - não sabe o que é acontecimento, anexo ou permissão. O módulo de calendário traduz os dados para
     ele e decide o menu.

   Ganha spec de componente e entrada em `docs/design/DESIGN.md`.
