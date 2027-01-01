# CONTEXT.md — Painel do Projeto

Este arquivo diz **o que é verdade agora**. Ele é **reescrito**, nunca acrescido: teto de cerca de 400 linhas. Como cada
área funciona está em [`SISTEMA.md`](SISTEMA.md).

Vizinhos: [`PROBLEMS.md`](PROBLEMS.md) (o que está quebrado) · [`HISTORY.md`](HISTORY.md) (o que aconteceu e por quê) ·
[`MEMORY.md`](MEMORY.md) (onde fica o quê) · [`IDEAS.md`](IDEAS.md) (o que ainda não é sistema).

---

## Onde estamos

Branch `contratados-5`. **Nada dela vai à `master` sem autorização do autor.** A `master` é o site no ar (4.1.x, versão
1.14.0). A branch leva a versão 5.0.0 das regras ao site pelos milestones M12 a M18
([índice](../specs/backlog/INDEX-contratados-5.md)). Nada dela foi publicado.
O que a `master` ganhou depois da 1.14.0 (30/11 a 02/12: calendário, quadro, exportação) está no ar sem nota de versão.

| Milestone | Estado |
|---|---|
| [M12](../specs/backlog/m12-motores-e-contas.spec.md), motores e contas | prontas m12-03 a m12-19, menos a [m12-08](../specs/active/m12-08-publicar-a-separacao.spec.md) (publicação, ensaiada) |
| [M13](../specs/backlog/m13-site-v5-e-ficha.spec.md), site novo e ficha | prontas m13-01 a m13-14; falta a m13-15 (publicação) |
| [M14](../specs/backlog/m14-migracao-de-ficha.spec.md), trazer a ficha | prontas m14-02 e m14-03; m14-04 espera a m13-15; m14-01 fica fora do repositório |
| [M15](../specs/backlog/m15-campanhas.spec.md), campanhas | prontas m15-01 a m15-06 e m15-13; [m15-07](../specs/backlog/m15-07-cenas.spec.md) (cenas) pausada |
| M16 a M18 (virada, ameaças, lançamento) | specs ainda não escritas |
| Visual novo ([visual-site-v5](../specs/backlog/visual-site-v5.spec.md)) | partes 1 a 5 de 8 prontas |

**Motor 5.0.0** (`shared/src/motores/v5`), um por assunto
([ordem](../specs/done/m12-18-motor-por-assunto/ordem-dos-motores.md)):

- `calcularAgente` confere a ficha inteira contra as 24 fichas de prova; há motores de Criatura, NPC e Bando e uma prova
  geral, um combate inteiro só pelo motor.
- O `PreparadorFicha` confere uma ficha e a atualiza para o formato de hoje. **Nenhuma tela ou API o usa ainda.**
- As funções antigas que sobraram só chamam os motores, e cada uma sai quando a tela que a usa for refeita.
- O Guia de Mestre da 5.0.0 ainda não tem cópia em `docs/core/`; o livro do jogador é
  [`sistema-v5.0.0.md`](../core/sistema-v5.0.0.md).

**Site novo** (`frontend-v5/`, visual em [`VISUAL.md`](../design/site-v5/VISUAL.md)):

- Login, barra, lista de fichas, ficha do agente, criação e campanhas (Mestre, jogador, espectador, prévia) já estão no
  visual novo. As outras telas seguem com a disposição antiga. Só tester e admin alcançam a 5.0.0.
- A ficha recebeu os [ajustes do autor](../specs/done/ficha-ajustes-v5.spec.md): um toque rola (inclusive a
  Iniciativa), o resultado sai num cartão no canto, a aba Ficha segue o desenho da cópia e a aba Habilidades mostra os
  cartões em colunas por quando entram. **O autor vai rever primeiro essa aba, depois o resto.** A Maestria
  se escolhe numa roda de atributos em volta do emblema. A aba Rolagens tem as
  [combinações salvas em passos](../specs/done/combinacoes-v5.spec.md) (ataque, teste, rolagem ou habilidade), o
  cartão Ações e o cartão Rolar, com o [montador de rolagem](../specs/done/montador-rolagem-v5.spec.md). A
  combinação se [monta numa janela do montador](../specs/done/combinacoes-no-montador-v5.spec.md), com os passos ao
  lado e habilidade em qualquer tipo de passo; **o autor ainda vai experimentar.** O montador agora é
  a [Fita](../specs/done/montador-rolagem-v5-melhorias.spec.md), escolhida entre três desenhos; **o autor ainda vai
  experimentar.**
- [Ícones](../specs/active/icones-v5.spec.md): troca pela Lucide e refino prontos; os de condições, lesão e ficha
  existem, ainda sem uso em tela.

**API:** o [padrão de escrita](../../backend/PADRAO.md) está aprovado e vale em todas as features. Ligar as outras à
genérica é outro passo, ainda por fazer ([spec](../specs/active/api-generica.spec.md)).

**Skills:** todas revisadas uma a uma com o autor em 31/12 ([registro](../specs/backlog/guid-no-site-v5/discussao.md)).

**Próxima tarefa:** a parte 6 do visual (combate e cenas), **quando o autor mandar**; ele quer conversar sobre o combate
antes da spec. O resto da 5.0.0 espera o visual ou a autorização para publicar a m12-08.

---

## 1. Próxima Task

A próxima tarefa está em "Onde estamos". Aqui ficam a fila e o que está parado.

### Fila do backlog

Em [`docs/specs/active/`](../specs/active/):

| Spec | Estado |
|---|---|
| [api-generica](../specs/active/api-generica.spec.md) | falta ligar calendário e acessos, depois os outros módulos; o que a ficha pede da genérica; índices; GUID |
| [bugs-calculadora-abas-destaque](../specs/active/bugs-calculadora-abas-destaque.spec.md) | aberta, correção não aplicada (P-124, P-133, P-134) |
| [icones-v5](../specs/active/icones-v5.spec.md) | parte 3 entregue em duas levas; os ícones novos esperam as telas |
| [m12-08](../specs/active/m12-08-publicar-a-separacao.spec.md) | só anda com autorização do autor na hora |

Em [`docs/specs/backlog/`](../specs/backlog/), além dos milestones da tabela acima:

| Spec | Frente |
|---|---|
| [guid-no-site-v5](../specs/backlog/guid-no-site-v5.spec.md) | só a coluna está feita; depois da genérica ([discussão](../specs/backlog/guid-no-site-v5/discussao.md)) |
| [pesquisas-site-v5](../specs/backlog/pesquisas-site-v5.spec.md) | pesquisas do site atual que entram no novo junto com cada tela |
| [ficha-avatar-leitura-autorizada](../specs/backlog/ficha-avatar-leitura-autorizada.spec.md) | avatar exigir permissão atual (P-132, adiado pelo autor) |
| [ficha-exportar-criatura-npc-agente](../specs/backlog/ficha-exportar-criatura-npc-agente.spec.md) | exportar Agente, Criatura e NPC (substitui a `m3-53`, descartada) |
| [ficha-criatura-npc-revamp-visual](../specs/backlog/ficha-criatura-npc-revamp-visual.spec.md) | resto do redesenho das fichas de Criatura e NPC |
| [criatura-npc-vd-habilidades-ataques](../specs/backlog/criatura-npc-vd-habilidades-ataques.spec.md) | modificadores de atributo acompanharem a VD |
| [civil-guia-criacao](../specs/backlog/civil-guia-criacao.spec.md) | P-018; espera 4 decisões do autor |
| [livro-correcoes-editoriais-producao](../specs/backlog/livro-correcoes-editoriais-producao.spec.md) | **execução do autor** na Oficina de produção (P-119, P-120, fórmulas em faixa) |
| [regras-glossario](../specs/backlog/regras-glossario.spec.md) | esboço; refinar com o autor |
| [cenas-redesign-outras-telas](../specs/backlog/cenas-redesign-outras-telas.spec.md) | sem direção escolhida |
| [auditoria-visual-geral-site](../specs/backlog/auditoria-visual-geral-site.spec.md) | auditoria não executada |
| [campanhas-missoes-esquadrao-levantamento](../specs/backlog/campanhas-missoes-esquadrao-levantamento.spec.md) | levantamento e divisão para o autor aprovar (`I-017`) |
| [m5-guia-missao](../specs/backlog/m5-guia-missao.spec.md) | milestone não iniciado |
| [usabilidade-2026-09-13](../specs/backlog/usabilidade-2026-09-13.spec.md) | [8 propostas](../specs/backlog/usabilidade-2026-09-13/RELATORIO.md) esperam revisão; retomada adiada pelo autor |
| [usabilidade-classes-condicoes](../specs/backlog/usabilidade-classes-condicoes-2026-10-09.spec.md) | [gates abertos](../specs/backlog/usabilidade-classes-condicoes-2026-10-09/verificacao.md), ver §7 |
| `usabilidade-01` a `06` | não iniciadas: [ordem sugerida](../specs/backlog/usabilidade-classes-condicoes-2026-10-09/RELATORIO.md) |

### Publicações e passos manuais pendentes

- **m12-08** (primeira publicação da 5.0.0): a branch entra na `master`; o Cloud Build aplica as migrations `0048` a
  `0055` e troca a API. **A `0053` apaga as dez tabelas da transcrição e os dados delas.** Antes: "Exportar campanha" em
  cada campanha como cópia, publicar sem ninguém jogando e seguir o
  [passo a passo](../specs/active/m12-08-publicar-a-separacao/passo-a-passo.md). A `0048` só rodou em banco local.
- **Depois dela:** m13-15 (site novo; o projeto na Cloudflare só se cria com autorização, e a passagem entre os sites só
  vai ao ar junto), m14-04 (cópia de teste do agente que o Mestre escolher) e m15-15 (campanhas para testers, depois da
  m15-14), cada uma com autorização do autor. A retirada da transcrição (m15-13) sobe junto na m12-08.
- **Cutover Render → Cloud Run:** a produção já roda no Cloud Run. O autor quis manter o Render como reserva por uns
  dias. Falta: desligar o serviço no Render (estado não confirmado), remover `render.yaml` e reescrever
  [`docs/DEPLOY.md`](../DEPLOY.md) com o runbook do Cloud Run (GCP, secrets, IAM, trigger; extraído no `HISTORY.md`).
- **Sistema 4.1.5 em produção:** a publicação (política das médias do esquadrão por observador) foi feita em cópia do
  banco; não há registro dela em produção
  ([procedimento](../specs/done/ficha-medias-esquadrao-recorte-do-observador/verificacao.md)).
- **"Nova Era":** o subtítulo só some do site quando o autor publicar a próxima versão de cada livro.

### Sem conferência, ou com limite conhecido fora do PROBLEMS.md

- Ficha 5.0.0: cartão do combatente, cartão da mesa e revisão da criação com o escudo novo; ficha flutuante da campanha;
  animações em movimento. O ícone de aviso da ficha trazida da 4.1.4 só foi visto com a resposta adulterada no navegador.
- Ficha 5.0.0, diferenças para a cópia: o cartão do resultado não some sozinho; na aba Equipamento o item abre no próprio lugar, e não numa janela. Em "Quem é", o Registro é a credencial do [mockup](../specs/backlog/visual-site-v5/mockup/registro/), que vale no lugar da cópia, com nome, formação, Nível e Prestígio escritos no próprio lugar; o Experimento é uma subclasse na lista de arquétipos, nunca uma classe; ele não tem o código de contrato nem o nome do jogador (a ficha aberta só recebe o id do dono), e "Subir de nível" é uma janela, não a tela inteira da cópia.
- m15-07: falta derrubar a API no meio de uma Investigação e conferir a volta; no site novo as colunas recolhem também
  para o jogador (no atual, só Mestre e espectador).
- Biblioteca no celular: a barra do editor sobre o `Título` com o teclado virtual só se confere em aparelho real.
- 4.1.x: telas de jogador em campanha, cena e encontro e a ficha flutuante não mostram estado de salvamento.
- 4.1.x, sem registro de conferência ao vivo: `P-081` (Salvar logo após digitar) e a coluna de prévia do jogador e do
  espectador.
- NPC 4.1.x: o assistente de criação segue no arranjo antigo (`I-057`); pendências do autor `I-043` a `I-046`. Nenhuma
  implementação nova de NPC está autorizada. Criatura ainda tem ladrilho de atributo próprio (`I-048`).

---

## 2. Estado Geral

Monorepo npm workspaces rodando de ponta a ponta: `shared/` (DTOs, enums e motores puros `v4` e `v5`), `backend/`
(NestJS + Socket.IO + PostgreSQL), `frontend/` (site da 4.1.x, Angular 21) e `frontend-v5/` (site da 5.0.0). Portas
locais: API 3100, site 4300, site novo 4301.

Em produção: push na `master` → Cloud Build compila, migra e reimplanta a API no **Google Cloud Run**; a **Cloudflare
Pages** reimplanta o site; banco no **Supabase**; uploads e notas de versão no R2. O GitHub Actions faz o CI (lint e
testes) e, no merge, publica as notas e cria a tag. Os livros do site vêm do banco, pela API.

A contagem das suítes de cada fecho fica no `HISTORY.md`; não repita a suíte completa sem mudança relevante.

---

## 3. Milestones

| # | Milestone | Status |
|---|---|---|
| M0 | Fundação (workspaces, docs, Docker, `core/`, CI, deploy) | concluído |
| M1 | Calculadora com paridade | concluído |
| M2 | Auth e Campanhas | concluído |
| M3 | Ficha de Jogador | concluído; a exportação voltou ao backlog |
| M4 | Ficha de Criatura e NPC | tasks concluídas |
| M5 | Guia de Missão | não iniciado |
| M6 | Gestão de Usuários e Papéis | concluído |
| M7 | Encontro de Combate e Cenas | concluído; sem spec nem registro da `m7-26` (passe mobile das cenas) |
| M8 | Espectadores e Prévias de Campanha | concluído |
| M9 | Biblioteca (documentos da campanha) | concluído |
| M10 | Regras (livros no site) | concluído, 11/11 |
| M11 | Oficina das Regras | concluído, 10/10 |
| M12 a M18 | Contratados 5 | em andamento, ver "Onde estamos" |

---

## 4. O Que o Sistema Faz Hoje

O site no ar (4.1.x) tem conta e papéis, campanhas com mestre, jogador e espectador, fichas de agente, criatura e NPC,
rolagens, cenas com iniciativa, quadro de investigação, Biblioteca, caderno, calendário, livros de regras e notas de
versão, tudo em tempo real. O detalhe de cada área está em [`SISTEMA.md`](SISTEMA.md), por subseção:

| Área | Subseções do `SISTEMA.md` |
|---|---|
| Livros de regras | Regras (formato canônico); Contrato da árvore do livro; Leitor, painel e pesquisa de Regras |
| Motor 4.1.x | Motor de regras (`shared/regras/`) |
| Conta | Autenticação e conta |
| Campanhas | Campanhas; Quadro de investigação; Biblioteca de documentos |
| Fichas | Ficha de jogador; Ficha de criatura; Guia de criação de ficha |
| Mesa | Encontro de Combate; Tempo real |
| Calculadoras | Simulação pública |
| Interface | Ícones de identidade; Gaveta de consulta; Biblioteca de componentes própria; Tema |
| Operação | Versão e patchnotes; Infraestrutura |
| Outras | Calendário, pastas, Investigação, Caderno e exportação |

O `SISTEMA.md` foi recortado sem revisão: corrija a subseção que tocar. Ainda não descreve o site e a gravação da
5.0.0 nem a API genérica.

---

## 5. Decisões Vigentes

Continuam governando código novo. Não as re-litigue sem falar com o autor.

**Contratados 5**

- Cada campanha e ficha guarda o motor; coluna vazia vale `V4` (`backend/src/core/motor/motor.sql.ts`). A API recusa
  misturar versões. Motores não importam um do outro (lint).
- A ficha é calculada, e ajuste na mão guarda a **diferença** sobre a regra, nunca um número que a substitui.
- **Tirar ou renomear campo ou código da ficha 5.0.0 pede um passo Atualizar** (m12-19); um teste cobra.
- O WebSocket continua: o aviso leva só o que mudou, e nada escondido sai da API.
- O Nível da criatura é segredo do Mestre; o jogador só conhece o Nível de Ameaça.
- O `frontend-v5` segue `VISUAL.md`, não o `DESIGN.md`. O `frontend/` e `docs/design/tema/` não mudam por causa dele.
- GUID: complementa o ID (que segue no banco e dentro da API), em campo separado; o site novo não recebe ID; na tela,
  os 8 primeiros caracteres. Entra depois que a genérica cobrir as features.

**Código e API**

- **DTOs são `interface readonly`**, sem `class-validator` nem `ValidationPipe`. No padrão novo a genérica confere a
  estrutura; a regra de negócio é do service. Não converter em classes nem instalar `class-validator` sem pedir.
- Só o que sai da API leva `Web` no nome; `Interno` não se usa em DTO novo. O nome do método sai do nome do DTO
  ([`CONVENTIONS.md`](../CONVENTIONS.md)). Renomear o que já existe é tarefa própria.
- Enum de coluna relacional é tabela `tipo_*`; enum só em `shared/` vale apenas para conteúdo do JSONB `ficha.dados`.
- Rolagem `PRIVADA` nunca trafega por WebSocket; só por REST, a quem tem permissão.
- Deploy nativo (Cloud Build e Cloudflare puxando do Git), não por GitHub Actions.
- Busca de anotações e documentos usa full-text search do PostgreSQL (`tsvector`, GIN), com o recorte de permissão no
  backend. Sem Elasticsearch; no máximo um índice externo reconstruível no futuro.
- Cadernos de campanha são privados por autor: o mestre lê e pesquisa os dos jogadores; jogadores nunca entre si.

**Permissões e privacidade**

- Ficha de jogador oculta suspende a concessão; no encontro, some do recorte de terceiros (`SYSTEM.SPEC` §14).
- Rolagem pública continua pública, sem a identidade da ficha oculta para terceiros; médias do esquadrão contam as
  fichas visíveis a cada observador; o avatar deve exigir permissão atual (ainda não feito, P-132).

**Interface**

- Edição no próprio lugar, nunca uma página de formulário separada.
- A UI é de componentes próprios (`shared/ui/`), sem biblioteca externa e sem migrar para React. O primitivo é dono da
  identidade; o consumidor, do tamanho (padding, fonte, `min-height`, alvo de toque), no mesmo elemento. Por isso o
  `Botao` é seletor de atributo. Não inventar `[tamanho]` sem duplicação medida.
- 4.1.x: a coluna de ações tem três andares ("Ir para", "Nesta tela", "Ferramentas"); as telas com a ficha embutida
  mantêm o menu ⋯ por decisão do autor.
- O SCP oficial só identifica Criatura; a marca própria SCP + D20 vale no resto ([`MARCAS.md`](../design/MARCAS.md)).
- A ficha 4.1.x trocou as abas de página inteira da `m3-11` por 3 colunas. `AbaFicha`, `ABAS_FICHA` e `ehAbaFicha`
  ainda existem, fora do template: não estenda, mesmo que uma spec antiga peça.
- `HTML`/`SCSS` seguem o `.prettierrc.json` de cada site; o Prettier não formata `.ts`.

**Regras e processo**

- **A ficha 4.1.x permite estado incoerente de propósito:** o backend só confere teto. Morrendo e Inconsciente são
  alternadas à mão; passar do Inventário é aviso. Machucado é a exceção: sai da Vida a cada ajuste (liga em 50% ou
  menos, desliga só em 100%), no backend e no frontend, e o toggle vale até a próxima mudança de Vida. As três condições
  de ficha de jogador chegam a todo membro e se propagam em tempo real; ausente e `false` são iguais.
- **P-099 descartada:** não rastrear nem inferir dano ou cura futuros a partir de um teste. Reabrir só por nova decisão.
- **Gate de qualidade é a definição de pronto** (`CLAUDE.md`/`AGENTS.md`, cópias idênticas): qualidade acima de
  velocidade; UI pede análogo aprovado e inspeção pessoal em 1920×1080 e 360×800; o que não foi verificado fica aberto.

---

## 6. Sempre Lembrar

Armadilhas que já custaram retrabalho.

**CSS / layout**

- `overflow-x: clip` + `overflow-y: visible` em `html` (`styles.scss`) e `.conteudo` (`layout.component.scss`): trocar o
  `clip` por `hidden`/`auto` **mata todo `position: sticky` em silêncio**.
- `@extend` + media query: o seletor é injetado no media query, mas uma declaração **posterior** de mesma especificidade
  vence lá dentro (já anulou um alvo de toque de 44px).
- **Media query não soma especificidade:** `.bloco--modificador` (0,2,0) vence a regra de media em `.bloco` (0,1,0).
  Repita o media query dentro do modificador.
- Nunca hardcodar hex, fonte ou raio (proibição #29): sempre `var(--token)`; o tema troca em runtime.
- Base fixa + `min-width` num flex row transborda em silêncio. Em colunas de largura desconhecida, `flex: 1 1 <base>` +
  `min-width: 0`, com o teto em `max-width`, nunca o piso.
- A largura que quebra é a do card, não a do viewport: prefira `@container` ou reflow incondicional a novo breakpoint.

**Angular**

- Ler `input.required()` no construtor causa `NG0950` em runtime e os testes **não pegam**. Envolva em `effect()`.

**Backend / SQL**

- Todo SELECT filtra `is_deleted = false`; parâmetros nomeados (`:nome`); INSERT com `INSERT ... SELECT ... RETURNING`,
  nunca `VALUES`; sem `DEFAULT` (única exceção: a coluna `identificador`); soft delete sempre.
- `COUNT(*)` é `bigint` e o `pg` devolve `string`: use `COUNT(*)::int` quando alimentar um `number`.
- Controller é burro: sem lógica, `try/catch` ou `if`; só funde ids de `@Param`/`@Query` no DTO.
- Feature no padrão novo segue `backend/PADRAO.md` e `generics.md` (repositório estende `GenericRepository`). O
  `CLAUDE.md` e o `SYSTEM.SPEC` dizem que o repositório é um só: juntar o `BaseRepository` na genérica falta fazer.

**Regras de jogo**

- Amplificadores e Modificações da 4.1.x escalam por **COMPRA**, não por stack bruto: a 1ª compra em ■■ não dobra o
  bônus; a penalidade continua no bruto.
- Se código e livro divergirem, **o documento vence** (proibição #27):
  [`sistema-v4.1.5.md`](../core/sistema-v4.1.5.md) na 4.1.x, [`sistema-v5.0.0.md`](../core/sistema-v5.0.0.md) na 5.0.0.
- O [Guia de Mestre 4.2.0](../core/guia_de_mestre-v4.2.0.md) tem exemplos que contradizem a regra em "A Estátua" (Fraco
  em VD 30: fórmula +5, exemplo +6; Social base 2 a zero: "três pontos", saem dois). **A fórmula geral vence.** Ver
  `shared/src/motores/v4/criatura/modificadores.ts` e `a-estatua.spec.ts`.
- Criatura e NPC têm DTOs de operação próprios (`ficha-criatura-operacao.dtos.ts`, `ficha-npc-operacao.dtos.ts`), não
  união com jogador; o `FichaRepository` é um só e a ponte de tipos fica no `FichaService`.
- Tipo de bloco novo no livro exige desenhista no gerador de PDF (`modules/regras/pdf/`).

**Testes e ambiente**

- No Node 26 os testes dos dois sites pedem `NODE_OPTIONS=--no-experimental-webstorage` (P-138).
- No Windows, livro em CRLF derruba testes do motor 5 (P-154).

**Processo**

- Antes de qualquer UI, ler o documento visual do site (`DESIGN.md` ou `VISUAL.md`) e consumir os tokens.
- **Sessões concorrentes na mesma branch acontecem:** reconfira `git status`/`HEAD` antes de commitar ou revisar diff,
  e não formate nem reverta o que não é seu.

---

## 7. Decisões Pendentes

Esperam resposta do autor. Outras questões estão em [`PROBLEMS.md`](PROBLEMS.md).

**Contratados 5**

- NPC segue a mesma regra de cartão revelado da criatura? NPC não tem Nível de Ameaça (M17).
- Defesa e reações da ficha continuam no `app-stat` (rótulo em cima), diferente do desenho: mudar o primitivo?
- Ícones: os três de fragmento são provisórios (o autor vai mexer nos tipos); pares quase iguais apontados (sanidade e
  dano mental; arma de fogo e artilheiro; cena furtiva e espectador).
- GUID ([discussão](../specs/backlog/guid-no-site-v5/discussao.md)): o que o site 4.1.4 recebe quando houver web DTO;
  onde a web DTO vira a interna; se o código de 8 caracteres é só para ler (pode repetir); que telas o mostram; como o
  botão abre a campanha no site atual. As leituras marcadas lá como "a confirmar" também.
- Nomes de método: confirmar que os seis da genérica ficam só com o verbo.
- Documentos que se contradizem (`CLAUDE.md`, `SYSTEM.SPEC`, `CONVENTIONS.md`, `PADRAO.md`, `generics.md`, `VISUAL.md`):
  lista na mesma discussão. Todas resolvidas em 01/01.
- P-153 (duração de condição no combate 4.1.4) mexe no site no ar: o conserto espera o autor.

**4.1.x e livros**

- Civil no guia de criação: 4 decisões da [spec](../specs/backlog/civil-guia-criacao.spec.md) (P-018).
- Propostas editoriais do Guia: Fraco +6 → +5 e "três" → "dois" em Social
  ([detalhe](../specs/done/p-101-criaturas-guia-v4.2.0/p-101-verificacao.md)). Outros exemplos incoerentes seguem
  registrados para revisão, sem alterar as fontes.
- Fórmulas narrativas de NPC com faixa ou Corpo pedem escolha manual; não há regra nova.
- Crítico: o livro dá +2 no teste sem dado resultante e dobra no dano e na cura. Teste e rolagem posterior são
  separados; a API não deduz uma do outro. Só o teste de NPC é identificado explicitamente.
- Usabilidade de classes e condições: autorizar o login local para terminar os gates; ampliar o `EditorMarkdown` para
  dicas de condição dentro de descrições; falta conferir com mouse e toque reais e a acessibilidade.
- Destino das specs antigas (`I-065`) e revisão do kit genérico depois das skills (`I-066`).
