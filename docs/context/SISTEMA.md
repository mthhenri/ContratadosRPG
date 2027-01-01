# SISTEMA.md — O que o sistema faz hoje

> Como cada área funciona agora. Ao mudar uma área, **edite a subseção dela**, substituindo o texto velho: sem data,
> sem narrativa (isso é [`HISTORY.md`](HISTORY.md)). O estado do projeto e a próxima tarefa estão no
> [`CONTEXT.md`](CONTEXT.md); onde o código mora, no [`MEMORY.md`](MEMORY.md).

> Este texto saiu do `CONTEXT.md` em 31/12/2026, sem revisão: pode ter trecho velho. Corrija a subseção que tocar.

> Catálogo por capacidade. O detalhe task a task (o **porquê** de cada decisão) está no
> `HISTORY.md` — busque pelo código da task.

## Regras — formato canônico e casos explícitos (M10-01/02)

`frontend/scripts/normalizar-regras.mjs` converte os Markdown em JSON de leitura; desde a `m11-10`
é só ferramenta do importador (fonte inicial em `scripts/fixtures/fonte-inicial/`), fora do
`prestart`/`prebuild`, e o site lê a API.
Contrato em `modules/regras/regras.model.ts`; 68 testes do normalizador integram o `test`
do frontend. Casos explícitos em `scripts/regras-personagens.mjs`, `regras-equipamentos.mjs`,
`regras-termos.mjs` e `regras-guia.mjs`: abertura dos dois livros, 3 classes, 3 subclasses,
9 arquétipos, 2 origens, termos (Atributos, Maestrias, Penalidades de Energia, Sequelas), 5 módulos, 100 equipamentos,
67 modificações, 8 níveis de ameaça; Guia com 2 roteiros, identidade, atributos,
3 habilidades de criatura e ficha completa da Estátua. Fonte e campos ricos preservados,
sem cálculo; tabela de layout sem assinatura vira `grade` (uma célula por caixa) com aviso e
linha de origem; definições de imagem do Docs não são publicadas. Restam 27 avisos (11 grades
e 16 âncoras repetidas), justificados na [verificação da revisão visual](../specs/done/revisao-visual-regras/verificacao.md).
Build de produção atual aprovado com `CI=true`, contorno da recorrência P-111.
P-104 recuperou o cache local, mas a falha nativa reapareceu no gate seguinte.
`frontend/angular.json` usa `.angular/cache-local/`; a base antiga que derrubava a abertura
LMDB foi preservada. Primeiro build e reutilização com outro processo mantendo o banco aberto
passaram; [diagnóstico e limites](../specs/done/p-104-build-cache/verificacao.md).
Leitura publicada em JSON derivado do Markdown; download provisório retirado na M10-11.
Blocos ricos entregues na M10-07.

## Contrato da árvore do livro — `shared/src/livro`, `shared/src/dtos/livro` (M11-01)

Peça (`LivroPecaDto`) é o nó do livro: `identificador` estável, `ancora` opcional (única por livro),
`tipo` (`TipoRegraPecaEnum`), `ordem`, `dados` tipado por tipo e `filhos`. O texto rico é
`LivroTrechoDto` (o leitor usa como `RegrasTrecho`); link interno aponta para o `identificador`.
A apresentação refinada pelo leitor (`GRADE.apresentacao`, `TABELA.emPares`, `FAIXAS`) é dado da
peça, não dedução. `validarArvoreLivro` valida a árvore (`trabalho` ou `fotografia`) e devolve
pendências `ESTRUTURAL` (impedem qualquer publicação) ou `CONTEUDO` (impedem só a versão); a tabela
de aninhamento (`LIVRO_FILHOS_PERMITIDOS`) alimenta também o menu de inserção da Oficina. API e UI vêm nas
`m11-03`…`m11-09`. Banco (M11-02): migration `0036`, módulo
`backend/src/features/livro` (`LivroRepository`, `RegraPecaRepository`, `LivroVersaoRepository`);
ver `docs/SCHEMA.md`. Importador (M11-03): `backend/src/features/livro/importador/` converte a saída do
normalizador em peças (`converterRegrasEmPecas`), projeta de volta no formato do leitor
(`projetarPecasEmRegras`, ponte para a `m11-04`) e grava livro, peças e a 1ª fotografia `PUBLICADA` numa
transação (`npm run regras:importar --workspace=backend -- --usuario=<id>`; ainda **não executado** no
banco de dev do autor). O selo "VERSÃO x.y.z" viaja em `ABERTURA.selo`; o título "Contratados" da capa é
fixo no leitor. [Diagnóstico](../specs/done/m11-03-importador-livros/diagnostico.md).

Publicação e leitura (M11-04): `LivroService` (`backend/src/features/livro`) fotografa a cópia de trabalho
(links → âncora atual, `ancorasAntigas` no envelope) e publica rascunho ou versão (só `ADMIN`; versão
exige zero pendência, rascunho passa com pendência de conteúdo, estrutural recusa ambos). Rotas
`GET /livros`, `GET /livros/:codigo` (login opcional via `@AutenticacaoOpcional()`: visitante e `NORMAL`
leem a publicada, `TESTER`/`ADMIN` a mais recente entre rascunho e publicada, `no-store`), e as de
`ADMIN` `/versoes`, `/versoes/:id`, `POST /publicacoes`. O leitor (`RegrasService`) lê a API com cache
por livro e por sessão e cai no JSON estático só em 404/rede, sem guardá-lo (sai na `m11-10`); a projeção
fotografia → formato do leitor mora em `shared/src/livro/projetar-pecas-em-regras.ts`. Reiniciar o
`ng serve` para o proxy `/livros`. Comparador (M11-05): `compararLivros` em `shared/src/livro` (nova/removida/alterada/movida por `identificador`, diff por palavras do texto rico, resumo agregado); consumido pela Oficina (`m11-09`). [Verificação](../specs/done/m11-04-publicacao-e-leitura-por-papel/verificacao.md).

Oficina (M11-06): API de edição da cópia de trabalho, só `ADMIN` (`RegraPecaController`/`RegraPecaService`,
`/livros/:codigo/pecas`: listar, criar, alterar `dados`, mover, duplicar, excluir, restaurar; `revisao`
otimista → 409, trava por livro nas operações estruturais, soft delete restaurável). No leitor, o modo
Oficina (`?modo=oficina`, só `ADMIN`, só na página e só com o livro vindo da API) vive em
`frontend/src/app/modules/regras/oficina/`: `OficinaStore` (cópia de trabalho em memória, salvamento
automático por peça com uma requisição em voo, conflito, Desfazer de 100 passos só da sessão, pendências
pelo `validarArvoreLivro`), `OficinaApi`, `oficina-trechos.ts` (texto rico ↔ DOM editável, selo `NA`),
`app-oficina-texto` (`contenteditable`), `app-oficina-custo`, `app-oficina-peca` (invólucro com as
ferramentas) e `app-oficina-barra`; o `RegrasInline` e os blocos editam quando há `OficinaStore` ativo. A
projeção com `incluirPecas` põe o `identificador` em `peca` de cada bloco. Edição ainda limitada a título de
seção, parágrafo/exemplo/nota/fórmula, habilidade e citação de classe/subclasse; demais blocos foram a `m11-08`,
publicar a `m11-09` (concluída). Primitivo novo `app-barra-ferramentas` (`docs/design/DESIGN.md`).
[Verificação e decisões](../specs/done/m11-06-oficina-nucleo/verificacao.md).

Estrutura (M11-07): o "+" (`app-oficina-insercao`, depois de cada peça e no fim das listas) e o "/" num
parágrafo vazio abrem o primitivo `app-menu-insercao` com os tipos que a tabela de aninhamento aceita no pai
(hoje os que a tela já edita: parágrafo, seção, habilidade, nota, exemplo, fórmula, classe, subclasse,
arquétipo). A peça nasce do esqueleto de `criarEsqueletoPeca` (`shared/src/livro/esqueletos.ts`): arquétipo e
subclasse com a habilidade inicial vazia, criados com a filha numa transação (`POST /livros/:codigo/pecas`
aceita `filhos`). O sumário da Oficina (`app-oficina-sumario`, `@angular/cdk/drag-drop`, dependência nova do
frontend) lista seções, classes, subclasses e arquétipos; arrastar muda de pai e de posição (a distância
horizontal escolhe o nível), Alt+setas é a alternativa por teclado e F2 renomeia. A regra de destino é a
função pura `oficina-estrutura.ts`; só movimentos permitidos pela tabela passam. Renomear
(`PATCH /livros/:codigo/pecas/:id/nome`) troca nome e âncora e guarda a antiga em `regra_peca_ancora_antiga`
(colisão com âncora atual ou antiga de outra peça vira sufixo `-2`, `-3`…); a URL antiga resolve na leitura
pelas `ancorasAntigas` da fotografia. Peça nova nasce sem âncora até ser renomeada.
[Verificação e decisões](../specs/done/m11-07-oficina-inserir-e-estruturar/verificacao.md).

Blocos ricos (M11-08, concluída): equipamentos/modificações/amplificadores, classe/arquétipo/subclasse, origem/termos,
ficha de criatura/habilidade de criatura/roteiro e tabela/grade/faixas/níveis de ameaça se editam no lugar, cada um no
renderer do próprio bloco (`regras/blocos/`), sobre a base comum `oficina-dados.ts` (campo aninhado por caminho),
`OficinaTexto` (`caminho`, `opcional`), `OficinaStore.alterarCampo`/`alterarMatriz` e `oficina-matriz.ts`. O "+" do
fim de cada lista cria o item. [Verificação por fatia](../specs/done/m11-08-oficina-blocos-ricos/verificacao.md).
Listas (`oficina-edicao-de-listas`, 13/10/2026): o texto de cada item (e de sublistas) se edita no lugar pelo caminho
`[...,"itens", i, j, "trechos"]` (`RegrasLista` recursivo, `RegrasParagrafo` com `campo`/`caminho`/`peca`); com a lista
selecionada há "Remover item" e "+ Item"; "Lista" entra no menu "+"; o validador pede itens e texto em cada item.
Abertura (título, corpo e selo), Módulos, Genérico, Níveis de ameaça e propriedades estruturais (glifo/nível de seção, glifo/inicial/
melhorada de habilidade, variante de termos, saúde↔cartões, tabela em pares, lista numerada/início/sublista, itens de grade de
saúde, rótulos de identidade e nomes de atributo; `app-oficina-propriedades`) se editam no lugar desde
`oficina-edicao-blocos-restantes` (13/10/2026). A `referenciaImagem` dos níveis é id interno da importação (preservado, sem campo);
a habilidade inicial só muda de mãos (uma por arquétipo/subclasse, conferida pelo validador). Reauditoria dos dois livros:
[relatório](../specs/done/oficina-edicao-blocos-restantes/reauditoria.md) — nada do conteúdo fica fora da Oficina.
Fonte da verdade (M11-10, concluída): o banco; `docs/core/` é cópia gerada por `npm run regras:exportar`
(Markdown legível, cabeçalho com hash do corpo; `-- --conferir` compara com o banco; também regenera
`condicoes.dados.ts`). `repo:verificar` acusa cópia editada à mão. O leitor depende só da API: **antes de subir
este frontend em qualquer ambiente é preciso ter rodado `regras:importar` (ou publicado os livros) no banco dele**,
senão `/livros/<código>` responde 404 e as Regras mostram erro. [Verificação](../specs/done/m11-10-troca-fonte-da-verdade/verificacao.md).
Mudanças e publicar (M11-09, concluída): `OficinaMudancas` (por leitor; versões, última publicada, comparação com
debounce de 600 ms, marcas por peça, `publicar`), gaveta `app-oficina-mudancas`, `app-oficina-publicar` (menu + diálogo),
estados na `app-oficina-barra` e seletor de versão do admin (versão antiga só leitura) no leitor. Primitivo novo
`app-menu-acoes`; `sugerirNumeroVersao` em `shared/src/livro`. Voltar da Oficina para a Leitura invalida e relê a
leitura em cache. [Verificação](../specs/done/m11-09-oficina-mudancas-e-publicar/verificacao.md).

**Mudanças publicadas para leitores — concluída em 2026-10-22:** “O que mudou” na página
e no painel, notas em Markdown pelo editor canônico e somente blocos afetados; anterior → atual
por padrão, origem mais antiga opcional. API pública `/livros/:codigo/mudancas` não expõe
rascunho/trabalho; links carregam a regra oficial por `/livros/:codigo/publicada`, inclusive
em sessão admin/tester e após retry. Nota permanece em `livro_versao.nota`, sem migration.
Gates e **38 casos reais** nos quatro viewports, claro/escuro e página/painel aprovados;
[spec e evidências](../specs/done/livros-mudancas-publicadas-para-leitores.spec.md).
**Transporte dos livros publicados — concluído em 2026-10-23:** ADMIN exporta Sistema
e Guia pela Oficina; `GET /livros/pacotes/publicados` entrega somente a publicação
atual, em pacote versionado com hash. Ferramentas locais `regras:importar-pacote` e
`regras:restaurar-pacote` têm simulação, guard de desenvolvimento, administrador local,
substituição explícita e recuperação verificada antes da transação. Preservam UUIDs,
links, nota/data originais e mapa de âncoras. Fluxo em [DEVELOPMENT](../DEVELOPMENT.md).
[Spec e evidências](../specs/done/livros-exportacao-publicada-e-importacao-dev.spec.md):
UI nos quatro viewports/claro/escuro, CLI e PostgreSQL isolado, geração/conferência
canônica aprovados. Produção e banco do autor preservados. Transporte leva só a atual;
consulta de diferenças depende das publicações preservadas no banco, sem reconstruir
histórico ausente.

## Ícones de identidade (M10-03)

`app-icone` (`frontend/src/app/shared/icone/`) oferece 17 desenhos aprovados no
exemplão de Regras (`ICO`, `dec`): classes, nove arquétipos, três subclasses, Civil e NPC.
Catálogo e SVGs preservam o contrato atual; o leitor rico M10-07 consome os ícones.
`criatura` disponível pela M10-04. Família documentada em
`DESIGN.md`; [capturas e gates](../specs/done/m10-03-icones-identidade/m10-03-verificacao.md). Build Angular e
suítes de aplicação aprovados; preparo/publicação e normalização agora também
passam no comando npm com os livros vigentes (P-105 corrigido na M10-11).

## Gaveta de consulta (M10-05)

`frontend/src/app/shared/ui/gaveta/` oferece `app-gaveta`: `[(aberta)]`, `lado`
(`inicio`/`fim`), `rotulo` acessível e projeção. Sobrepõe somente o ancestral
posicionado, mantém uma faixa do texto visível, fecha por Esc/véu/botão e devolve
foco ao gatilho; Tab circula dentro dela sem acionar o painel flutuante pai.
Corpo rolável, conteúdo preservado fechada/inert, movimento reduzido respeitado.
API e contenção em `DESIGN.md`; leitor usa a gaveta desde M10-08.
[Gates e inspeção real nos quatro viewports](../specs/done/m10-05-primitivo-gaveta/m10-05-verificacao.md).

## Motor de regras — `shared/regras/` (funções puras, zero dependências)

Desde a m12-04, os arquivos ficam em `shared/src/motores/v4/`; `shared/regras/*` é o apelido de importação.

Dez domínios implementados e testados: `agente/` (15 fórmulas — vida, energia,
defesa/esquiva/bloqueio, proficiência, deslocamento, dano de corpo/furtivo, inventário),
`compras/` (catálogo, limites por patente, modificações, amplificadores, fragmentos, venda),
`dados/`, `descanso/`, `dt/`, `identidade/`, `novo-agente/`, `patente/`, `rolagem/` — todos
contra `docs/core/sistema-v4.1.5.md` — e `criatura/` (`m4-02`, 10 módulos de fórmula do "Guia
de Criação de Ameaças" — atributos, modificadores, saúde, defesa, resistências/fraquezas,
regeneração, deslocamento, cadência/iniciativa (Frenética declara `turnosPorRodada` >= 4, inclusive
para combatentes avulsos; após o cálculo, a Iniciativa desenha um cartão por slot intercalado de
`ordemRodada`, com iniciativa travada nas ocorrências adicionais), ataques, `validarFichaCriatura` — contra
`docs/core/guia_de_mestre-v4.2.0.md`, caso de teste completo "A Estátua" revisto na P-101).
`encontro/` (ordem
intercalada, condições, receber dano) e `cena/` (`m7-21`: `cenaTemIniciativa`, a fonte única de
"este tipo de cena tem iniciativa") completam o motor.

`rolagem/` aceita, desde 2026-10-03 (I-041), uma **conta** (`+ − * /` e parênteses sobre números, atributos, `PROF`
e `NIV`) na quantidade de dados (`(<conta>)dM`) e no bônus fixo (`(FOR+VIG)*2`): `rolagem.conta.ts` avalia em frações
exatas e arredonda para baixo **uma vez, no fim**; no crítico a quantidade dobra e, no bônus, só o que vem de atributos
e números dobra (não `PROF`/`NIV`). A regra de uso vive no guia de fórmulas do app, não em `docs/core` (`P-093`).
Desde `montador-exp-01`, o motor também lê a fórmula como **lista ordenada de peças** (`tokenizarFormula`/
`montarFormula`, `rolagem.pecas.ts`) — o modelo que o montador edita; devolve `null` quando a remontagem não seria lida
igual pelo motor (fórmula "avançada"). Os auxiliares de leitura são comuns às duas leituras (`rolagem.leitura.ts`).

**Fonte única:** frontend e backend consomem o mesmo motor. Nenhuma regra de jogo é reimplementada
em nenhum dos dois lados.

## Autenticação e conta — `backend/autenticacao`, `backend/usuario`, `frontend/autenticacao`, `frontend/usuario`

Registro e login com JWT (bcrypt, guard global, `@Public()` para abrir rota, `@ActiveUser()` para o
payload). Telas `/login` e `/registro` (split-panel). Perfil self-service em `/perfil`: alterar
nome/login, trocar senha e excluir a própria conta (recusado para quem é mestre de campanha ativa,
com o nome de cada uma). Desde a `m6-01`, toda conta tem tipo global
(`NORMAL`, `ADMIN` ou `TESTER`) e `token_versao`; a conta `senhor.contratados` foi promovida a
`ADMIN`, contas anteriores receberam `NORMAL` e o registro público sempre persiste `NORMAL`.
Desde a `m6-02`, todo request não público relê tipo, versão e exclusão da conta no banco: sessão
ausente, excluída ou com versão divergente recebe 401; `@TiposPermitidos(...)` usa o tipo fresco e
responde 403 quando ele não está autorizado. Para testar um módulo restrito, anote a controller com
`@TiposPermitidos(TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.TESTER)`; remova o decorator para permitir
qualquer usuário autenticado.
Desde a `m6-03`, administradores podem listar contas ativas ou excluídas com busca, filtro de tipo,
ordenação e paginação; criar contas; alterar nome/login; fazer soft delete; e reativar uma
conta preservando seus dados públicos. A `m6-04` acrescentou troca de tipo e reset administrativo
de senha, ambos com incremento de `token_versao`; bloqueia auto-exclusão/auto-rebaixamento pela
gestão, preserva ao menos um `ADMIN` ativo inclusive no self-service e impede excluir mestre de
campanha ativa antes de transferir o papel ou excluir a campanha. As rotas ficam sob
`usuario/admin` e permanecem restritas a `ADMIN`.
Desde a `m6-05`, `/admin/usuarios` expõe essas operações em uma tela inline protegida por
`adminGuard`: busca única por nome/login com debounce, filtros reativos de tipo e situação,
criação com escolha de tipo, edição, reset de senha, troca de tipo com confirmação, exclusão e
reativação. O perfil identifica o tipo atual sem permitir editá-lo, e a topbar sinaliza contas
`ADMIN`/`TESTER`.
Desde a `m6-06`, módulos futuros podem restringir suas rotas com
`tipoGuard([TipoUsuarioEnum.ADMIN, TipoUsuarioEnum.TESTER])`. Sem sessão, o guard preserva o
retorno no redirecionamento ao login; uma sessão sem tipo permitido segue para a página pública
`/acesso-negado`. Ao abrir o módulo para todo usuário autenticado, substitua-o por
`autenticacaoGuard`; nenhuma rota funcional existente foi restringida pela entrega.
Desde a `m6-08`, a gestão administrativa ganhou **impersonação auditável**: o botão "Logar como",
em cada conta ativa diferente do admin da sessão, abre uma confirmação inline (nome + login do
alvo, aviso de que a sessão administrativa será encerrada); confirmar chama
`POST /usuario/admin/impersonar` (`@TiposPermitidos(ADMIN)`, recusa conta excluída/inexistente e
autoimpersonação) e o `SessaoTokenService` — o mesmo emissor do login — devolve um JWT com id,
login, tipo e `tokenVersao` atuais do alvo, nunca senha/hash. O frontend **substitui** a sessão
inteira (`SessaoService`, sem sessão dupla nem "voltar ao admin") e navega a `/campanhas`; recuperar o
admin exige logar de novo. A migration `0016` grava `usuario_impersonacao` (origem, alvo, data) só
após a validação bem-sucedida.

## Campanhas — `backend/campanha`, `frontend/campanha`

CRUD de campanha com papéis (mestre/jogador/espectador — M8), entrada por `codigo_convite` com
regeneração pelo mestre, listagem de membros, remoção de jogador e transferência de mestre. UI sob
`/campanhas` (guardada): lista de campanhas (`/campanhas`) é um **painel de controle** (m2-18) — linhas densas por
campanha com tira de 4 estatísticas agregadas no topo (Campanhas/Você mestra/Fichas em
campo/Alertas), alerta visual + nome da ficha crítica por linha, resumo da própria ficha
(Vida atual/máxima, jogador) e convite copiável direto na linha (mestre), sem abrir o detalhe. O
detalhe (`/campanhas/:id`) tem banner de alerta condicional no topo (ficha crítica, com link direto
pra ela), tira de estatísticas — só o tile **Convite** (só mestre; ajuste pós-m4-04b: Membros/
Fichas/Alertas saíram da tira — a contagem de cada um já aparece no cabeçalho da própria coluna, e
o alerta crítico já tem o banner acima) — e tira horizontal rolável de rolagens da última hora (sem limite fixo de itens — a lista completa/sem limite de
tempo só na sidebar de histórico, aberta pelo seu próprio gatilho D20; cada pill tem rótulo +
dadinho d20 lado a lado na mesma linha flex — hover/foco no d20 mostra o resultado completo na
bandeja de dados flutuante, `BandejaDados`, a mesma que exibe rolagens ao vivo, mas sem timer/
barra de auto-sumir — `semAutoSumir`, a prévia só fecha no `mouseleave`/`blur`) — compartilhados
pelos dois papéis. Abaixo disso, o corpo diverge por papel (`@if (ehMestre())`/`@else`):

- **Mestre** (m2-19) — duas colunas: **Membros** (450px no desktop; nome/papel/gestão, sem
  fichas; mestre sempre primeiro, depois jogadores em ordem alfabética) e **Esquadrão** (grid fixo
  de 2 colunas — 1 no mobile, e antes de Membros quando a grade empilha; segue a mesma ordem
  mestre→alfabética da coluna Membros — com as fichas de **jogador** (`tipo === JOGADOR`) da
  campanha achatadas, nome do dono em cada mini-card, duas `app-barra-recurso` **compactas**
  (Vida/Energia com ajuste rápido ±) sem abrir a ficha — lado a lado no desktop e empilhadas no
  mobile (operação dedicada que só altera `dados.estado.vidaAtual`/`energiaAtual`, sem regravar
  identidade, cor, avatar ou visibilidade), reações
  (Defesa/Esquiva/Bloqueio/Contra-ataque, cada uma só aparece se a ficha tiver o valor — Contra-
  ataque recalculado ao vivo no backend quando o snapshot não foi persistido) e o kebab de ações da
  ficha — duplicar/remover-da-campanha/excluir). Cabeçalho da coluna tem dois botões — **Nova
  Criatura** (`/painel/:campanhaId/criatura/nova`) e **Novo Agente** (assistente de jogador,
  ex-"Nova ficha", m4-04b). Abaixo do grid, a mesma coluna se divide com a subseção **Criaturas**
  (m4-04b) — todas as fichas `tipo === CRIATURA` da campanha, cards enxutos (nome/imagem/cor/NA/
  Vida/Defesa, sem classe/energia/condições, que uma criatura não tem) e **sem link de navegação**:
  `FichaVisualizacao` ainda não sabe renderizar dados de criatura (pendência da `m4-04`, ver seção
  7) — abrir a ficha completa quebraria a tela. `FichaResumoDto` ganhou `tipo`/`na` (opcionais, para
  não quebrar fixtures de teste pré-m4-04) e a query de resumo (`FichaRepository.colunasResumo`)
  passou a resolver `vidaAtual`/`vidaMaxima`/`defesa` também no formato raiz que a criatura usa
  (`COALESCE` entre os dois formatos de `dados`), além de um `JOIN tipo_ficha` novo.
- **Jogador** (m2-20 + m2-21) — a ficha exibida na coluna principal (a própria, por padrão, ou a de
  um colega via "Ver ficha") como card embutido (`<app-ficha-campanha-card>`, componente próprio
  desde `ficha-separar-completa-e-campanha-card` — bifurcado de `FichaVisualizacao`, que perdeu o
  antigo `@Input() modo`): 2 colunas que **repartem a linha** — Identidade/Vitalidade/Reações/
  Resistências à esquerda, card de Status à direita com uma barra de **3 abas** (Informações ·
  Inventário · Habilidades). **Informações** = Atributos (o mesmo bloco `#blocoAtributos` que em
  `FichaVisualizacao` mora na coluna própria, via `ng-template`) + glance de Combate só leitura
  (com os dadinhos de rolar dano) + Anotações editáveis inline; Sanidade, Extras, História e
  Prestígio ficam de fora, alcançáveis por "Abrir ficha completa" (link no cabeçalho do card +
  botão no rodapé) → `/painel/:campanhaId/ficha/:id` (`FichaVisualizacao`, sem corte). Inventário e
  Habilidades rolam por dentro com teto de 420px (subiu de 230/250px pós-m2-21, a pedido do autor —
  o teto antigo datava de quando Atributos ainda morava na coluna ao lado). Ao lado, uma coluna
  lateral de 450px com um único painel segmentado de **três** abas — **Rolagens**, **Esquadrão** e
  **Inv. Esquadrão** (`ui-33`, substitui os antigos cards separados Equipe/Rolagens/Sessão) —
  sempre montado, cada aba em `[hidden]` (nunca `@if`, não perde scroll/formulário ao trocar),
  mesmo padrão `app-segmentado` do painel do mestre. **Rolagens** funde num só container rolável o
  `<app-ficha-rolagens-painel>` (presets/rolagem avulsa + o toggle "Rolagem oculta"; **só rola** os
  presets existentes — `editavel` fixo em `false`, criar/duplicar/editar/remover preset continua
  exclusivo da ficha completa) com o Histórico completo da campanha logo abaixo (rótulo de seção +
  feed de `rolagensFeed()`, mesmo conteúdo que antes vivia numa aba própria); a antiga tira
  "Sessão" (rolagens da última hora) saiu — o Histórico completo está sempre a um scroll de
  distância. O link **Iniciativa** mora só na categoria "Campanha" de `app-coluna-acoes` (espelhado
  no kebab "⋯" mobile) — mesma convenção do mestre. Chegou a ganhar também um botão fixo ao lado do
  `app-segmentado`, mas isso duplicava a mesma ação dentro da própria barra lateral (achado da
  revisão do autor) e foi removido. **Esquadrão** é o antigo card "Equipe" — roster com avatar
  quadrado maior (60px, `var(--radius-card)`, era 28px; passou por 80px numa rodada intermediária)
  para reconhecer o colega à distância da mesa; preserva sem mudança de regra o cabeçalho do mestre
  (chip vermelho, ícone `coroa`), o cabeçalho do espectador (chip cinza — "cinza apenas", decisão
  do autor desde o m8-01 —, ícone `fantasma`, mesma identidade de `detalhe-mestre__avatar--
  espectador`), colega sem ficha, múltiplas fichas por colega, ficha completa (clicável, troca a
  ficha exibida) vs. carteirinha sem acesso, e o preview ampliado de avatar no hover sustentado.
  Acima de `bp.tablet` (lateral ao lado da ficha, só `1920×1080`), o teto de altura da lista
  acompanha a altura do card da ficha, com folga visível abaixo do último colega; empilhado
  (tablet/mobile) volta a ser um teto dimensionado só pro próprio conteúdo. **Inv. Esquadrão** é o
  antigo "Invent.", sem mudança de comportamento. `app-coluna-acoes` (espelhada no kebab "⋯" mobile,
  mesmo lugar do kebab do mestre — a coluna some no mobile desta página por colidir com a
  `.ficha-nav` da ficha embutida) reúne **Iniciativa**; **Criar nova ficha** e **Vincular ficha
  existente** (`PUT /ficha/:id/campanha` da m3-28, só fichas com `campanhaId === null`, ícone
  `vincular` dedicado — não mais o `duplicar` emprestado de clonar ficha; as duas ações também
  aparecem no estado vazio, e nenhuma delas tira o jogador da página); **Acesso de visualização**,
  **Remover da campanha**/**Excluir ficha**; e, na categoria "Ferramentas", **Calculadora**/
  **Caderno** (`[mostrarGatilho]="false"` nos dois — mesmo padrão do mestre, sem gatilho flutuante
  próprio solto na tela). No mobile a barra inferior (`.ficha-nav`, m3-60) lista 5 destinos (Agente/
  Status/Inventário/Habilidades/Rolagens) — e `Rolagens` é o **único que não é uma aba**: rola a
  página até o card da lateral (forçando a aba "Rolagens" ativa antes do scroll). Os handlers de
  edição (`ajustar*`) vêm de `FichaEdicaoService` e a flag/registro de rolagem de
  `FichaRolagemRegistroService`, os dois composables reusados com `VisualizarPage` — a ficha de um
  colega aparece só leitura (`ajustavel=false`) quando o usuário não é dono nem mestre.

O cabeçalho tem nome da campanha em linha própria (mais destaque no mobile) e, abaixo/ao lado,
indicador de tempo real, botão "Voltar às campanhas", gatilho de histórico de rolagens e (mestre)
o menu kebab de ações da campanha (editar nome/descrição, excluir). Também mostra o estado
operacional `Na Base`/`Em Missão`: o mestre pode alterná-lo e abrir o inventário compartilhado numa
sidebar; o jogador abre o inventário na coluna lateral somente quando está na base. O inventário de
esquadrão aceita itens do catálogo, ajustes de quantidade e transferência nos dois sentidos com
fichas próprias (`Pegar`/`Mandar pra base`). Durante uma missão, jogadores ainda podem consultar os
itens, mas não podem adicionar, ajustar quantidade, remover ou transferir; essas operações continuam
restritas à base. O atalho do jogador se chama
`Inventário do esquadrão`; `Na Base` usa a cor neutra adaptada à base clara/escura e `Em Missão`
usa o vermelho fixo de Vida. O catálogo repete busca, categorias com quebra de linha e densidade do
inventário da ficha, sem rolagem horizontal; adicionar preserva o catálogo aberto e sinaliza o card
acionado. A ação `Item custom` replica o formulário da ficha, com categoria iconográfica, quantidade,
descrição e campos mecânicos condicionais (`dano`, `informação`, `resistência` e `bônus`) limitados ao
contrato que o inventário coletivo já preserva. Usável em ~360px.
Operacionais e Medicinais com todos os campos descritivos idênticos compartilham um stack ao serem
adicionados; as demais categorias e qualquer variação descritiva permanecem em registros separados.
Remover um registro exige confirmação inline no próprio card. Modificações estruturadas são
preservadas nos dois sentidos da transferência ficha ↔ base; itens empilháveis só compartilham
stack quando as modificações também são estruturalmente iguais. O card da base exibe as
modificações como chip somente leitura, usando o mesmo texto de efeitos da ficha.
Antes de adicionar, tanto o item do catálogo quanto o Item custom podem abrir o seletor de
modificações canônicas: ele aplica categoria, restrições do item, conflitos e empilhamentos de
`shared/regras/compras`, enquanto a base deliberadamente não calcula prestígio, custo pessoal,
fragmentos ou modificações livres. O catálogo preserva a adição simples e oferece **Modificar**;
o Item custom mostra uma prévia de seus chips antes da criação.
No desktop, as sidebars compartilhadas de inventário de esquadrão e histórico de rolagens têm até
500px; ao abrir, reservam essa faixa à direita e a campanha/ficha/Iniciativa usam somente a área
restante, sem fundo bloqueador. Em tela dividida, a largura é limitada a 48% da viewport para manter
uma coluna de trabalho útil. A pilha de atalhos flutuantes (inventário, histórico e calculadora,
conforme a tela) fica a 24px do canto inferior esquerdo tanto na campanha quanto na ficha. No mobile,
esses controles continuam inline no cabeçalho com alvos de 44px e as sidebars ocupam toda a largura
com fundo de fechamento.

O **Caderno** também integra os utilitários da campanha. Cada membro possui um caderno privado por
campanha, formado por páginas com título e Markdown, sem imagens ou anexos. A página usa Milkdown
para edição visual direta: o conteúdo formatado é a própria superfície editável, sem alternância
entre fonte e prévia. O Markdown puro continua sendo o formato persistido. A barra (a mesma em todo
`app-editor-markdown`: caderno e campos de ficha/criatura) tem desfazer/refazer fixos à esquerda
(Ctrl+Z, Ctrl+Y e Ctrl+Shift+Z em todos os modos — histórico local fora do Esquadrão, pilha do Yjs
dentro; troca de página zera o histórico; cada ação da barra é um passo próprio), formatos que
acendem no cursor e desligam com um segundo clique (código só em linha), e uma faixa contextual de
tabela com rótulos completos ("Texto abaixo", "+ Linha abaixo"… "Apagar tabela"). "+ Linha acima"
no cabeçalho cria um cabeçalho novo; remover o cabeçalho promove a 1ª linha; a tabela pode ficar
só com o cabeçalho (schema `table_row*`, `tabelaAdmiteSoCabecalho`) e só some ao remover a última
linha. No mobile a barra rola de lado com
degradê, mostra uma faixa por vez dentro de tabela ("Formatar"/"Tabela") e, com foco, se prende
acima do teclado virtual (`editor-markdown-desfazer-e-tabelas`, `editor-markdown-barra-e-mobile`,
`editor-markdown-usabilidade-rodada-2`, 2026-09-23). O hover do `app-botao-icone` só vale com
ponteiro que paira (no toque ficava grudado e um formato desligado parecia ligado). No celular,
escrevendo numa página editável, escopo e busca do caderno saem da frente e voltam ao sair do texto
(saída `focadoChange` do editor). Nos campos curtos (`[compacto]`) a barra só aparece com o campo
em uso, numa linha, embaixo do texto (`editor-markdown-espaco-para-escrever`). O autor administra suas
páginas com salvamento automático e controle de versão; em conflito, o texto local permanece visível
até o usuário recarregar a versão persistida. O mestre alterna entre o próprio caderno editável e os
cadernos dos jogadores em modo estritamente somente leitura; jogadores não veem cadernos alheios.
Sincronizações internas do Milkdown — como a troca da página ativa — não são tratadas como digitação
e, portanto, não disparam autosave nem avançam indevidamente o controle otimista de versão. As datas
usadas como versão são devolvidas pelo backend com os seis dígitos de microssegundos do PostgreSQL,
evitando perda de precisão entre um salvamento e o seguinte. Os controles `Salvar agora` e `Excluir`
têm hover contextual, resposta de pressão ao clique e respeitam `prefers-reduced-motion`.
No desktop, a janela pode ser arrastada, redimensionada e minimizada e preserva sua geometria no
navegador. A lista de páginas pode ser recolhida e se recolhe ao criar uma página; em janelas de
640px ou menos ela se sobrepõe ao editor para não estreitá-lo, e a largura mínima da janela é 440px.
O seletor de arquivo do fluxo de importação é acionado por um botão real e fica totalmente oculto;
sua área interativa nunca ultrapassa o botão de 32px no desktop ou 44px no mobile.
No mobile, o gatilho fica inline
ao lado de histórico e calculadora, ocupa a área útil ao abrir e alterna entre lista e editor.

A mesma janela oferece busca textual unificada com fontes combináveis conforme o papel: caderno do
mestre, cadernos dos jogadores e anotações das fichas. A autorização é aplicada no backend antes da
consulta; um resultado de página abre o caderno correspondente e um resultado de ficha navega para
a visualização completa em `#anotacoes`. A implementação usa full-text search português do
PostgreSQL (`websearch_to_tsquery`, `tsvector` e índices GIN); o banco continua autoritativo. O termo passa
por `backend/src/core/busca`, que aceita também o outro número de cada palavra e o começo dela.

O Caderno tem um terceiro modo, **Esquadrão** (`caderno-esquadrao-colaborativo.spec.md`): uma
página por campanha, editada em tempo real por todos os membros ativos ao mesmo tempo, com o mesmo
editor Milkdown das demais. O documento é um `Y.Doc` (Yjs, CRDT) persistido no Postgres com
projeção Markdown pesquisável (entra na mesma busca unificada acima); a sincronização usa REST
autorizado para o snapshot inicial e broadcast Socket.IO pós-gravação para o resto. Todo membro cria,
renomeia e edita páginas do Esquadrão; só o mestre exclui. A busca inclui o caderno do Esquadrão sem
expor conteúdo a quem não é membro da campanha. Presença e cursores remotos (`y-protocols/awareness`)
foram implementados na `P-039`: o `Awareness` roda sobre o mesmo `Y.Doc`, o gateway retransmite o
payload bruto (`caderno-esquadrao:presenca`) sem persistir nem decodificar, e o editor mostra o
cursor/seleção de cada colaborador (nome e cor) via `yCursorPlugin`, mais um indicador de
participantes no cabeçalho. A identidade usa a cor da ficha própria mais recentemente alterada
na campanha (`updatedDate` no resumo de membros; empate por maior id), com reserva estável se
não houver ficha válida ou a escolhida não tiver cor. Painel e janela externa renovam a cor
sem recriar o documento ao abrir, editar fichas próprias, reler membros e reconectar
(`caderno-cor-identidade-colaborador`, concluída). No mobile, a `P-041` corrigiu a navegação: abrir uma página existente ou
criar uma nova no modo Esquadrão agora troca a vista de lista para o editor, como já acontecia no
caderno privado. A spec fechou (`docs/specs/done/`).

**Vínculos à Biblioteca:** no Caderno pessoal e no Esquadrão, selecionar um trecho permite
“Vincular à Biblioteca…” pelo botão direito ou botão da barra (toque/teclado). O vínculo
Markdown guarda apenas ID e texto autoral; abre o leitor no modal, respeitando o recorte da
campanha e as permissões da API. Ocultação/exclusão retiram metadados do leitor sem apagar o
trecho. `CadernoVinculoBiblioteca` reaproveita busca/cartões/leitor e desliga presença na store
auxiliar para preservar a Biblioteca já aberta. O editor colaborativo propaga Markdown
sincronamente para manter a projeção persistida alinhada ao Y.Doc. Painel e janela externa
compartilham o fluxo. [Spec e evidências](../specs/done/caderno-vincular-trecho-biblioteca.spec.md).

**Papel ESPECTADOR (M8, `m8-01`…`m8-06` concluídas — módulo fechado).** Terceiro papel de campanha, independente de
`TipoUsuarioEnum`: entra por um convite próprio (`codigoConviteEspectador`, gerado junto do de
jogador e regenerado independentemente pelo mestre) e acompanha, em tempo real, só as rolagens
`PUBLICA` da campanha — nunca ficha, caderno, inventário, convite, membro ou controle de rolagem
(o backend recusa `ESPECTADOR` explicitamente em cada um desses módulos, não só esconde na UI). O
mesmo campo "Código de convite" da entrada resolve o papel no servidor a partir de qual dos dois
códigos bateu; o cliente nunca escolhe. O mestre gere os dois convites e troca um membro entre
`JOGADOR ↔ ESPECTADOR` em `CampanhaDetalhe` (nunca promove espectador direto a mestre — isso exige
virar jogador primeiro). O destino do espectador é uma rota própria,
`/campanhas/:id/espectador` (Painel do espectador) — cabeçalho compacto, selo "Modo espectador" e
um feed dominante e paginado de rolagens públicas, sem nenhum controle de escrita; o mestre pode
abri-la como prévia (mesmo payload que um espectador real recebe, nunca com privilégio de mestre) a
partir de um link no tile "Convite de espectador". O mestre também tem a Prévia de jogador
(`/campanhas/:id/previa/:usuarioAlvoId`, m8-04) — para um `JOGADOR` específico, monta a própria
visão de jogador (`CampanhaDetalheJogador`) com os dados calculados com a identidade dele (nunca do
mestre), em somente leitura: controles de edição e ações de ficha barrados, e nenhuma saída para
tela com o privilégio do mestre (`previa-jogador-visao-real`). O espectador e a prévia têm o acesso
"Cena atual" na rota compatível `/campanhas/:id/espectador/iniciativa`: resolve cena ativa pela
projeção própria, mesmo sem encontro. Com iniciativa preserva ordem/rodada/turnos; Investigação e
Resistência mostram agentes autorizados e rolagens públicas. Só Investigação monta
`DocumentosCenaEspectador`, com vínculos revelados ordenados, `DocumentoCartao` e `LeitorDocumento`
em modal voluntário. Lista e leitura direta usam endpoints de projeção que aplicam o mesmo recorte
ao mestre em prévia. Eventos e reconexão refazem consultas autorizadas; cancelamento e geração
impedem respostas antigas. Ocultação, remoção, troca de cena e `campanha:acesso-alterado` encerram
leitura indisponível. Nenhum controle de condução, edição ou presença de outros leitores aparece.
`m8-06` fechou o módulo com um gate de validação integrada — 4
contas reais (mestre, jogador com ficha, jogador dono de ficha nunca compartilhada, espectador)
contra o backend de verdade via REST + Socket.IO cru, confirmando que as cinco tasks anteriores
compõem corretamente entre contas (nenhum bug de backend achado) e corrigindo dois achados da
verificação visual integrada: o botão "Ver Iniciativa" sem receita de estilo nas duas páginas
(m8-05) e `contratos-gerados.ts` desatualizado desde que a `m8-05` acrescentou `encontroAtivo`.

**Histórico de rolagens.** `GET /campanha/:id/rolagem` devolve as mais recentes que a pessoa pode ver: 50 sem
`limite`, até 500 com ele. No site da 5.0.0, a janela do histórico e os painéis da campanha e da cena têm "Carregar
mais", de 50 em 50 (`RolagensDaCampanha`); o espectador pagina pela projeção dele.

## Ficha de jogador — `backend/ficha`, `frontend/ficha`

CRUD completo com a matriz de permissões §14 arbitrada **só no service**, validação do documento
contra `shared/regras` antes de persistir, e concessão/revogação de acesso de visualização
(`usuario_ficha_acesso`).

As habilidades permanentes de custo 0 E entram nas fórmulas compartilhadas, sem regra duplicada
na UI ou no backend: `Tanque` (e a Maestria de Vigor) alteram Vida e resistência das Proteções
equipadas, mas só somam nos tipos de dano **nativos** da Proteção-base do catálogo — um tipo criado
por uma modificação (ex. Químico da modificação Hazmat sobre uma Armadura Pesada, cuja resistência
nativa é Físico/Balístico) recebe só o bônus da própria modificação, nunca o de Vigor/Tanque
(`P-029`, corrigido). Adicionar/remover a habilidade aplica apenas o delta à Vida máxima persistida,
preservando ajustes manuais. Criação, edição, visualização e Encontro usam o mesmo motor e propagam
`habilidades` aos fallbacks; o resumo público da ficha (mini-card do Esquadrão) e o mapper do
Encontro (cartão da Iniciativa) aplicam a mesma soma "efetiva" (amplificadores + equipamento) que a
ficha já mostrava — os três lugares exibem sempre os mesmos números de Vida/Energia/Defesa/
Esquiva/Bloqueio (`P-030`, corrigido).

A tela de visualização (`FichaVisualizacao`, componente reusável) é um **layout de três colunas**
(Identidade · Atributos · Status com abas internas), com **toda edição no próprio lugar** — nada
de página de formulário separada. Editores prontos: atributos e maestria (com modificador de teste
e ajuste manual de dados/`dadosTeste` por atributo, este último só afetando a contagem de dados
rolada, nunca o valor exibido nem os derivados; em edição, os atributos viram uma lista vertical —
nome completo + steppers — em vez da grade compacta do modo leitura), vitais, sanidade e
lesões, habilidades (com filtro e contador), inventário completo (itens, modificações,
amplificadores, fragmentos Potencializador — "Aplicar em..." num item (`m3-35`; cardápio "em um
item" com 4 destinos exclusivos — dano [`N× maior dado do alvo`, dano de verdade], teste, **efeito**
[`m3-68`: tipo `EFEITO` próprio, descritivo — reforça o efeito do item, ex.: "Em Chamas" de uma
granada, nunca soma no dano] e resistência; "uma única função" por item, checado por
`existeFragmentoNaMesmaFuncao`) ou "Consumir" pro bônus permanente do agente (teste/Defesa/dano do
Corpo, cardápio fechado por módulo, `m3-64`;
consumir sempre deixa um registro incondicional na aba Extras, acima da Afinidade — não depende da
sequela "Rejeição Biológica", que é evitável — e é **removível**: desfaz o bônus, a Energia Máxima e
devolve o item ao inventário, mas não mexe na sequela já gerada) — e fragmentos Construtor (nascem
com o bônus fixo do módulo já aplicado como modificação automática — Arma ganha dano/teste, Proteção
ganha resistência/Esquiva/Bloqueio/Defesa, `m3-65`; Munição não modifica item, tem a ação própria
"Recarregar" que debita Energia e concede dano por 1 cena, reset manual; modificações comuns
adicionadas a um Construtor custam o dobro e não pesam; `m3-69`: o form de item custom ganhou um
seletor "Base" — escolher uma arma/proteção real de `CATALOGO_ITENS[categoriaEmprestada]` trava
dano/informação/resistência com os valores daquele item e pré-preenche o peso, "Outra" continua livre
pra homebrew; `calcularStatItem` funde a Resistência de um Construtor Proteção com o bônus do módulo
desde essa task — antes só Proteções/Armazenamento eram elegíveis a esse bloco) —, sub-inventários,
custom), Limite mínimo
Itens custom do inventário do agente podem ter nome, descrição, custo e peso corrigidos pelo lápis
“Editar informações”. A ação abre uma `p-dialog` real que reutiliza integralmente o formulário e o
contrato visual da criação, já preenchido; categoria e campos mecânicos ficam bloqueados, e salvar
preserva quantidade, modificações e todos os demais dados. Item de catálogo não oferece a ação. O
inventário do esquadrão não participa desse fluxo e permanece sem edição de informações.

O card de cada item também resume as modificações que têm efeito estruturado ou nota livre, no
formato `Nome: descrição`; efeitos de uma mesma modificação mantêm o separador ` · ` do motor e
modificações diferentes usam `; `. A linha fica imediatamente acima da contagem de cenas/disparos
e não aparece para modificação puramente cosmética. É derivação exclusiva do frontend; chips e
contratos compartilhados permanecem inalterados (`descricao-modificacoes-item-inventario`).

de Energia/Anomalia Biológica (`m3-67`: `(Vigor + Destreza) × 2` — abaixo dele, aviso não-bloqueante
na aquisição de fragmento e, na aba Extras, os efeitos calculados como texto informativo (−15
testes, −10 Defesa, teto de 10% da Vida Máxima) + atalho pra pré-preencher o trauma "Limiar da
Humanidade" na aba Sanidade, sem nunca disparar sozinho), identidade (origem,
personalidade, afinidade de fragmentos), história privada, anotações e dinheiro. Extras possui a
subnavegação persistente **Identidade / Fragmentos** (`m3-71`), com ícones canônicos e painel interno
rolável limitado à altura de Agente/Atributos no desktop e ao viewport em telas empilhadas.
Persistência **otimista + em lote**, com
merge de edição concorrente — a lógica (~18 handlers `ajustar*` + progressão) mora em
`FichaEdicaoService` (`@Injectable()` sem `providedIn: 'root'`, uma instância por página via
`providers: []`), reusado por `VisualizarPage` (`/painel/:campanhaId/ficha/:id` e `/fichas/:id`) e
por `CampanhaDetalhe` (m2-20, ficha embutida na visão do jogador). O mesmo padrão vale para
`FichaRolagemRegistroService` (m2-21): a flag "Rolagem oculta" e o registro do histórico (m3-27)
moram na página porque no painel do jogador o toggle está **fora** do card (coluna lateral)
enquanto o teste de atributo e o dano continuam sendo rolados de dentro dele.
O controle relacional de visibilidade da ficha completa pede confirmação antes de persistir: fica
compacto junto ao avatar no desktop e migra para o menu de ações no mobile. Mudanças reais de
`oculta` em ficha vinculada emitem `ficha:visibilidade-alterada` na sala da campanha — só com
`campanhaId`, como `ficha:removida-da-campanha`; vincular ficha já oculta (ou criatura) não emite o
resumo `ficha:criada`, só o invalidador `ficha:recortes-alterados` (`FichaService.
emitirFichaEntrouNaCampanha`). Detalhe, prévia e a grade da cena sem iniciativa refazem o recorte
REST autorizado, fazendo a ficha sumir ou reaparecer sem F5.
Na visualização completa, o menu de dono/mestre oferece **Remover da campanha** somente para ficha
vinculada; a desatribuição é direta e retorna ao acervo após o backend confirmar.

Item custom ganhou a categoria de sistema `SEM_CATEGORIA` (`ItemCategoriaEnum`, sem capítulo
correspondente em `sistema-v4.1.3.md` — bucket organizacional puro, nunca ganha item de catálogo):
disponível só no seletor de categoria do form de item custom (ficha, esquadrão, calculadora
"Compras"), nunca como aba do catálogo navegável. Item dessa categoria é sempre empilhável (cai na
grade dupla, junto de Medicinal/Operacional) e nunca modificável (sem Dano/Resistência/"encaixa em"
no form, sem painel "Modificar").

Input `modo: 'padrao' | 'compacto'` no componente: `'compacto'` reduz as 3 colunas pra 2
(Identidade/Vitalidade/Reações/Resistências ao lado do card de Status) e corta a barra de abas ao
trio Informações/Inventário/Habilidades, some com Prestígio, Sanidade, Extras e História, e leva
Atributos + Combate pra aba Informações (uso de `CampanhaDetalhe`, coluna estreita numa tela larga
— ver seção "Painel de campanhas" acima). No mobile a tela vira **HUD fixo no topo + barra de
navegação no rodapé** (não empilhamento de colunas) — por breakpoint real de viewport, não pelo
`modo`; em `'compacto'` a barra some com os destinos que não existem nesse modo. As barras de
Vida/Energia usam `app-barra-recurso[tamanho="compacto"]`: a grade as mantém lado a lado quando a
coluna comporta as duas e as reflui no mobile; a variante do primitivo reduz apenas sua densidade
interna, nunca impõe largura ao consumidor. A aba História tem caixa própria expansível (não herda
o teto de leitura de Anotações), preenchendo a coluna de Status no desktop e liberando o texto para
crescer no mobile.

Rolagem de dados: gramática v4 (mais **contas** na quantidade de dados e no bônus fixo, 2026-10-03: o guia de
fórmulas ganhou quatro seções sobre elas), presets, teste de atributo, dano de item, iniciativa automática,
calculadora flutuante e **histórico persistido** com visibilidade `PUBLICA`/`PRIVADA`. A "Rolagem
rápida" ganhou um **montador de expressões** opcional (`ui-35`/`ui-36`/`montador-rolagem-ajustes`,
`MontadorRolagem`, `frontend/.../shared/montador-rolagem/`): caixa flutuante arrastável (mesmo
primitivo `app-painel-flutuante` da `CalculadoraFlutuante`, gatilho inline no início do input,
estilo do botão "Rolar") com um teclado de tokens (dado — ícone real + rótulo `D{faces}`
sobreposto, clicar de novo soma quantidade no lugar de duplicar o termo, `incrementarUltimoDado`
em `montador-rolagem.util.ts` —, atributo, `kh`/`kl` sempre 1, `cm` com N ajustável, tipo de dano,
atalhos `CORPO`/`FURTIVO`) que escreve na mesma `FormControl` do input de texto original — o
input continua existindo e editável, os dois convivem — mais duas ações compostas ("Dado por
Propriedade + Ajuste" → `(ATR±n)dM`, "Repetir tudo" → `(<fórmula>)#N`) que fecham parênteses
sozinhas para evitar o erro mais comum de montar essas duas formas na mão, e um rodapé fixo
(Apagar último/Limpar/Rolar) sempre visível dentro do painel. `validarFormula` continua sendo
quem decide o que é aceito; a `montador-rolagem-ajustes` estendeu o motor
(`shared/src/motores/v4/rolagem/`) só nas duas formas sancionadas pela spec —
`(ATR*Y)dM` (quantidade `atributo*multiplicador`, piso zero, sem desvantagem intrínseca) e
`(termos-de-dado)[TIPO]` (grupo fechado tipando todos os pools internos) — e corrigiu a
composição por botão: todo clique de dado novo entra como termo aditivo (`+dM`),
`reposicionarOperadorPool` repõe `kh`/`kl`/`cmN` num dado elegível (`kh`/`kl` mutuamente
exclusivos, `cm` convive com qualquer um dos dois), e o tipo de dano só escreve com um
alvo elegível. Um segundo relato ao vivo do autor (2026-09-17) corrigiu mais um defeito e três
ajustes de UI do painel: clicar num atributo "bare" (sem dado ainda) e depois num dado volta a
fechar `ATRdM` (atributo como fonte de dados, ex.: `FORd20`) em vez de somar `+dM` do lado —
`adicionarDado`/`ATRIBUTO_NO_FINAL` em `montador-rolagem.util.ts` reconhecem esse caso e concatenam
direto, igual ao comportamento original da `cd1205a` que um `fix` seguinte (`242c5b0`, ao introduzir
o `+` automático de segurança dos outros casos) tinha quebrado sem perceber; a seção "Editar"
(operadores, parênteses, dígitos) passou a vir antes de "Dado" no teclado; o corpo do painel ganhou
padding (texto/tiles encostavam nas paredes internas da caixa); no mobile a caixa agora preenche a
tela inteira (só recuando por `safe-area-inset` de notch/home indicator, não mais por uma margem
decorativa de 16px que sobrava nos quatro lados); no desktop o tamanho de base subiu +50% de largura
e +25% de altura (380×580 → 570×725) e a janela ganhou uma alça de redimensionar por arraste no
canto inferior direito (`iniciarRedimensionamento`/`aoMoverPonteiroRedimensionar`, mesmo racional de
`CadernoFlutuante.iniciarRedimensionamento`, mas com estado local — sem store, sem persistência —
e **sem** maximizar, pedido explícito do autor). Um terceiro relato ao vivo do autor, ainda
2026-09-17, mudou dois comportamentos de composição: `⌫` (`apagarUltimoBloco`) agora remove o
**último bloco aditivo** inteiro (o último termo top-level com o `+`/`-` que o antecede, sem
cortar dentro de `(...)`/`[...]`) em vez de um caractere por vez; e `reposicionarOperadorPool`
(que reposicionava sempre no **último** dado) passou a varrer da **esquerda pra direita** — ou a
partir do dado sob o **cursor do visor**, quando o jogador clicou/digitou ali (`cursorVisor`,
atualizado só por interação real com o `<input>`, nunca por clique nos outros botões) — e usa o
primeiro dado que ainda não tem **exatamente** aquele operador; um clique redundante (dado já tem
exatamente `kh`, ou já tem exatamente `cm1`) pula pro próximo dado. O critério é o operador exato,
não a família: um dado com `kh` não bloqueia um clique de `kl` nele (troca em vez de pular),
preservando o toggle `kh`↔`kl` já estabelecido. Um quarto relato, ainda 2026-09-17, refinou o
apagar pra blocos menores ainda: `apagarUltimoBloco` virou uma cadeia de regras (tag `[...]` → `cmN`
→ `kh`/`kl` → `#N` → dado cru `NdM` → grupo `(...)` inteiro → atributo/atalho → número → operador
solto), cada uma removendo só a peça mais específica do final da fórmula — em `VIGd20khcm1`, `⌫`
agora desfaz `cm1`, depois `kh`, depois `d20`, depois `VIG`, um clique por vez. E achou por que os
botões de "Tipo de dano" (F/B/E/Q/G) não tinham cor nenhuma apesar do SCSS já prever `--dano-*` por
tipo: especificidade — `app-botao[variante="secundario"][estilo="contorno"]` tinha uma regra de
severidade em `botao.component.scss` mais específica que a do componente pai, sempre vencendo.
Corrigido pelo padrão já estabelecido na `ui-29d` (`ValorEditavel`/`variante="herdado"`): omitir
`[variante]`/`[estilo]` desses cinco botões, deixando o SCSS do montador pintar livre (cor + fundo
`-dim` + borda, mesma paleta do chip de `resultado-rolagem`). O mesmo defeito de especificidade
existia em PROF/NIV (`--extra`) — `P-022`, corrigido depois com o mesmo padrão (ver `HISTORY.md`
2026-09-18). A instância do
painel subiu para um nível
persistente da visualização da ficha —
uma única caixa que sobrevive à troca de aba, gatilho continua só na aba Rolagens.
`FichaRolagensPainel` (visor+presets **e** o botão "Rolagem oculta") também sobrevive à troca de
aba assim, alternando só `oculto()` — desde que a raiz inteira do template (não só
`<app-ficha-rolagens>` de dentro) receba a classe `--oculto` quando escondido, senão o botão
"Rolagem oculta" (que é irmão dela, não filho) vaza visível pras outras abas de Status (achado ao
vivo pelo autor, corrigido). A barra "Rolagem
rápida" em si (visor + `MontadorRolagem` + "Rolar") foi extraída de `FichaRolagens` pro componente
`RolagemRapida` (`frontend/.../ficha/componentes/rolagem-rapida/`, controlado por inputs
`atributos`/`proficiencia`/`nivel`/`atalhosDano`/`podeRolar`/`rolagemOculta`/`cor`/`oculto` + output
`rolagemFeita`) — reusada pela aba Ataques da ficha de criatura (`CriaturaVisualizacao`, sem
`proficiencia`/`nivel`/`atalhosDano`, que a criatura não tem), que nunca teve rolagem avulsa por
fórmula livre antes disso. O ícone da aba "Rolagens" (jogador) é `'d6'` (era `'rolagens'`, removido
do `IconeNome` por ficar sem consumidor); o gatilho do Montador usa `'dado-mais'` (`'dado'` + selo de
"+" no canto, mesma técnica de `olho-rolagens`); o dado D3 do teclado de tokens ganhou ícone próprio
(`'d3'`, prisma triangular desenhado à mão) em vez de cair no fallback genérico — `ICONE_POR_FACES`
de `montador-rolagem.component.ts` e `resultado-rolagem.component.ts` (os dois mapas sempre andam
juntos) ganharam a entrada `3: 'd3'`. Cada ficha
tem uma **cor de identidade** própria (`m3-61`, coluna `ficha.cor`, swatch no cabeçalho —
`ajustavelAmplo()`), independente do `--accent` de tema por usuário: colore o total/crítico de toda
rolagem daquela ficha (bandeja de dados, histórico, feed "Rolagens Recentes" do painel de
campanha), via REST e WebSocket; sem cor definida, cai no `--accent` de quem visualiza. Cada ficha
também tem um **avatar** opcional (`m3-62`, coluna `ficha.imagem_url`): `<img>` real no lugar do
placeholder decorativo no cabeçalho (com selos de trocar/remover, `ajustavelAmplo()`) e no card do
acervo — upload/remoção via `POST`/`DELETE /ficha/:id/imagem` (multipart, endpoint dedicado fora do
`PUT` genérico), persistidos **imediatamente** (sem o debounce dos demais campos), com o arquivo
guardado em disco local (dev) ou Cloudflare R2 (produção) atrás de `ArmazenamentoProvedor`
(`backend/src/core/storage/`), escolhido por `ARMAZENAMENTO_PROVEDOR`. O card do acervo usa a
mesma receita visual do card de ficha do Esquadrão (`CampanhaDetalhe`, `m3-52`): borda + listras
diagonais do avatar seguem `--cor-ficha` (`color-mix` sobre `--border-strong` sem cor definida) e o
hover sustentado sobre o avatar abre um preview 300×300 sem recorte
(`agendarPreviewAvatar`/`cancelarPreviewAvatar`).

**Acervo (`/fichas`, `FichaAcervo`): lista única, A–Z, com filtro por tipo (`m4-11`, `m4-12`).** A tela mistura
agentes, criaturas e NPCs numa só grade (`.acervo__lista`), ordenada por nome (`itensExibidos`:
`Intl.Collator('pt-BR', { sensitivity: 'base' })`, acento e caixa ignorados, desempate por `id`; ordem de apresentação,
o `ORDER BY ficha.nome` do backend não tem essa colação) — sem cabeçalhos de bloco, sem a trava de duas linhas e sem
rolagem interna: quem rola é a página, e os cartões de uma linha se igualam em altura (`align-items: stretch`). O
`<select>` "Filtrar por tipo" (Todos/Agentes/Criaturas/NPCs, `TIPOS_ACERVO`) filtra essa lista; um tipo sem ficha mostra o
estado vazio do tipo ("Nenhuma criatura ainda."), e a contagem do cabeçalho do card acompanha a lista exibida. O card é um
componente único (`CartaoFichaAcervo`, `frontend/.../ficha/componentes/cartao-ficha-acervo/`) com recorte por tipo —
comum a todos (moldura, avatar, chip de campanha, kebab); agente mostra
`rotuloClasseCompleto(classe, arquetipo)` · Nível · **Patente** (`rotuloPatente`) · Vida/Energia; criatura mostra Ameaça ·
NA · VD · Vida/Defesa; NPC mostra Categoria/Nível e recursos salvos, sem Energia para Civil. Com os tipos misturados, o
cartão ganha uma **etiqueta de tipo** (AGENTE/CRIATURA/NPC, `app-chip variante="sutil"`, `rotuloTipoFicha` em
`rotulos-ficha.ts`) ligada pelo input `mostrarTipo` — só o acervo a liga; a campanha do mestre usa abas (o tipo vem da aba,
`m4-15`) e a do jogador (`campanha-fichas-especiais`) não a liga. O menu (⋯) e o preview do avatar continuam na raiz da
página (`position: fixed`). Link do card por tipo: agente → `/fichas/:id`; criatura → `/fichas/criatura/:id`; NPC →
`/fichas/npc/:id`.

**Criar criatura fora de campanha (`m4-11`).** `FichaCriaturaCriarDto.campanhaId` passou a aceitar
`null` — botão "Criar criatura" no acervo, visível só a quem é mestre de **alguma** campanha
(`CampanhaRepository.contarCampanhasComoMestre`, já existente, reusado sem SQL novo); o backend
aplica a mesma trava (`FichaService.criarFichaCriatura`), recusando com 403 quem não é mestre de
campanha nenhuma. As rotas `/fichas/criatura/nova`/`:id` (sem `mestreCampanhaGuard` — não há
`:campanhaId` de campanha nenhuma pra guardar) reusam `CriaturaCriar`/`CriaturaVisualizar` com
`campanhaId` opcional, mesmo padrão de `FichaCriar`/`FichaVisualizar` (m3-28): resolvido da rota
quando presente, ou do próprio payload da ficha carregada quando não. Atribuir uma criatura/NPC
solta a uma campanha agora exige que o dono seja **mestre** daquela campanha (não só membro) —
coerente com quem pode criá-la — e **nunca** emite `ficha:criada` na sala (o evento monta o resumo
na forma de jogador e vazaria nome/vida a todo membro antes de qualquer revelação deliberada,
mesma razão já valendo para a criação). Dois defeitos vivos, alcançáveis pelos mesmos controles do
acervo desde que criaturas passaram a listar lá, foram corrigidos junto: `duplicarFicha` fixava
sempre `tipo: JOGADOR` (duplicar uma criatura pelo menu criava um agente com `dados` de criatura) —
agora ramifica pelo `tipo` da ficha original (`FichaRepository.recuperarPorId` passou a devolver
`tipo` via o mesmo `JOIN tipo_ficha` de `colunasResumo()`).

## Ficha de criatura — `backend/ficha` (`m4-03`) + assistente de criação (`m4-04`)

`POST /ficha/criatura` cria uma ameaça: dentro de uma campanha, só o **mestre** daquela campanha
pode (`UnauthorizedAccessException` para qualquer outro papel); solta (`campanhaId: null`, `m4-11`
— ver o bloco no topo do arquivo), exige ser mestre de **alguma** campanha. Dono é sempre o próprio
mestre (sem delegação como em jogador). `GET`/`PUT /ficha/criatura/:id` reusam as mesmas checagens de
permissão de `recuperarFicha`/`alterarFicha` (dono/mestre/concessão, §14); exclusão
(`DELETE /ficha/:id`) e concessão/revogação/listagem de acesso (`/ficha/:id/acesso*`) são 100%
agnósticos de tipo e reusam as rotas de jogador sem endpoint próprio. Validação de domínio é só
`validarFichaCriatura` (`shared/regras/criatura`, `m4-02`) — nenhuma regra de criação duplicada
no backend. Invisível a jogadores por padrão — **não** é o campo `oculta` (que aqui só nasce
`false` e serve pra outra coisa, revelação manual futura de `m4-09`) quem garante isso, é a
própria condição de acesso: `listarVisiveisParaUsuario`/`recuperarFicha` só liberam o dono
(sempre o mestre) ou quem tem `usuario_ficha_acesso` — confirmado ao vivo na `m4-04` (jogador
sem concessão recebe lista vazia e 403 direto na criatura). A criação **não** transmite
`ficha:criada` na sala `campanha:<id>` (diferente de jogador) — esse evento vazaria nome/vida da
criatura a todo membro antes de qualquer revelação deliberada, contradizendo a regra de
invisibilidade; a edição segue transmitindo `ficha:alterada`, seguro porque a sala `ficha:<id>`
já exige a mesma permissão de visualização para entrar. DTOs de operação próprios
(`shared/src/dtos/ficha/ficha-criatura-operacao.dtos.ts`) — ver `CONTEXT.md` §6. Importação administrativa
(`POST /ficha/importar`, `FichaImportarDto` em `ficha-arquivo.dtos.ts`) cria criatura/NPC solta a partir do
arquivo JSON do acervo com a validação da **edição** (sem `validarRealocacaoAtributos` da criação). Listagem de criaturas
por campanha (mini-cards, sem abrir a ficha completa) ganhou a subseção "Criaturas" do painel do
mestre no `m4-04b` — ver o parágrafo do `CampanhaDetalhe` acima; revelação/visibilidade seletiva
continua em aberto para `m4-09`.

**Assistente de criação** (`frontend/src/app/modules/ficha/paginas/criar-criatura/`,
`CriaturaCriar`) — rota `/painel/:campanhaId/criatura/nova`, guardada por
`mestreCampanhaGuard` (`frontend/core/guards/`, novo: consulta `CampanhaService.listarMembros`
e redireciona a `/acesso-negado` quem não é mestre daquela campanha — mesmo espírito de UX do
`adminGuard`, mas escopado à campanha em vez do tipo global). Trilha vertical + resumo
operacional progressivo, mesma filosofia visual do guia de jogador (`FichaCriar`), mas
componente e roteiro totalmente separados — 12 passos fixos (Identidade → Ameaça → Atributos →
Modificadores → Saúde → Defesa → Resistências → Regeneração → Porte e Deslocamento → Ataques →
Habilidades → Revisão), sem passos condicionais (o roteiro do "Guia de Criação de Ameaças" não
varia por escolha, diferente do de agente). Todo cálculo vem de `shared/regras/criatura`
(`m4-02`) via `computed`; nenhuma fórmula reimplementada. O passo // Revisão chama
`validarFichaCriatura` (a mesma função que o backend chama antes de persistir) para decidir se
o botão "Registrar criatura" habilita — em vez de replicar cada regra de coerência como trava de
passo separada. Sem rascunho persistido (decisão de abertura: a task não pede retomada, e
diferente da ficha de jogador o risco de perda é baixo — o mestre não perde a própria ficha).
`nome` da ficha (nível DTO) é sempre a `designacao` da Ficha de Identidade — sem campo
duplicado. Verificado ao vivo (Postgres+backend+frontend reais, dois usuários — mestre e
jogador): reproduz "A Estátua" ponta a ponta com os mesmos valores do documento (Vida Máxima
1.050, Defesa 30, custo de resistências 52/60, Atributo Efetivo de cada linha), persiste
corretamente e o jogador sem concessão não a vê (§14). A criatura tem tela própria
(`CriaturaVisualizacao`).

**Visualização/edição** (`frontend/src/app/modules/ficha/componentes/criatura-visualizacao/`,
`CriaturaVisualizacao` + página `paginas/visualizar-criatura/`) — rota
`/painel/:campanhaId/criatura/:id`, mesma guarda de mestre da rota `nova`; resolve a pendência da
`m4-04` com tela dedicada (não um `modo` novo em `FichaVisualizacao`). O cabeçalho da página
(`visualizar-criatura.page.html`) não tem menu "⋯" (removido — duplicava 100% de
`app-coluna-acoes`, que já vira barra fixa de ícones no rodapé no mobile); todas as ações
(Histórico, Anotações, Calculadora, Caderno, Rolagem oculta, Acesso, Ocultar/Excluir ficha) vivem
só na coluna. Barra superior própria do
componente (`criatura__topo`, rótulo + régua + `chip-classificacao` `FICHA-CRT-{id zero-padded}`,
igual estrutura de `ficha-visao__topo` do jogador — não fica na página) seguida de dashboard de 3
colunas — Identidade (avatar com cor de identidade via `<input type="color">`, upload de imagem e
seletor de enquadramento — ver adiante —, designação, chips de classificação Origem/Porte/
Comportamento, NA em destaque, VD/Tenacidade/Defesa, Vida, Resistências em grade compacta,
Fraquezas em grade de **2 colunas**, divergência deliberada do mockup — que mostra 1) · Atributos
(grade Físicos/Mentais de cards "sigla + valor + Atributo Efetivo + rolar"; o seletor de Modificador
de 4 barras não fica no card — só dentro do modo de edição) · Status com **4 abas** (`AbaCriatura =
'geral' | 'descricao' | 'ataques' | 'habilidades'`, também divergência deliberada do mockup — que
mostra 2): Geral (Cadência + Bônus de Iniciativa + Deslocamento na mesma linha — deslocamento é um
terceiro item de `.criatura__stats--info`, não card próprio — e Regeneração opcional abaixo),
Descrição (Conceito/Gancho/Motivação, Natureza Física/Tema de Horror, Anotações), Ataques (com a
barra "Rolagem rápida" — `app-rolagem-rapida` — acima da lista de ataques, mesma barra/Montador da
ficha de jogador) e Habilidades (cada uma sua própria aba, grades de cards, Ataque com botões Teste
e Dano) — mesmo
shell/padrões de `FichaVisualizacao` (jogador) e dos blocos canônicos de
`docs/design/tema/_componentes.scss`, alvo de fidelidade
`docs/design/examples/ficha-de-criatura.html`. Abas sempre ocupam 100% da barra (`flex: 1 1 0` em
cada `.criatura__aba` — divergência deliberada do `.abas` canônico, que é do tamanho do conteúdo).
Edição no próprio lugar campo a campo, igual liberdade da ficha de jogador; `FichaEdicaoCriaturaService`
faz o mesmo papel de `FichaEdicaoService` (debounce + `PUT` em lote). Nas listas de item
(`criatura-ataque-lista`/`criatura-habilidade-lista`/`criatura-resistencia-lista`, esta última
reusada por Resistências e Fraquezas) editar/remover por item só aparecem depois de um clique no
botão "Editar"/"Concluir" do cabeçalho da lista (`modoEdicao`, local a cada lista) — "Adicionar"
continua sempre visível, só as ações destrutivas/por-item exigem entrar no modo. Dois blocos fogem
do "edita direto no valor" e usam lápis de seção, como o lápis de Atributos da ficha de jogador:
**Classificação** (os quatro chips viram selects rotulados de uma vez, porque trocar um chip por um
select fazia a linha saltar) e **Atributos**, este com **rascunho + Salvar/Cancelar** — a
distribuição de Modificadores é cota fixa (2 Forte / 3 Médio / 3 Fraco / 2 Frágil,
`shared/regras/criatura`), então emitir a cada clique deixava a ficha inválida e o backend recusava
a gravação; o Salvar só libera quando `validarFichaCriatura` não acusa mais violação de modificador.
No editor de Ataques, a primeira linha é Custo de ação/Nome/Atinge área; Teste/Dano/Dano crítico
dividem a linha seguinte em três colunas iguais e Efeito adicional é um `textarea` inteiro. No
editor compartilhado de Resistências/Fraquezas, Tipo/Subtipo/Valor dividem uma linha única; os dois
desenhos foram confirmados em `1920×1080` e `360×800` sem overflow.
Dois cuidados que valem pra qualquer tela: `<select>` de edição usa `[selected]` na `<option>` (com
`[value]` no `<select>` as opções do `@for` ainda não existem e o controle abre na 1ª), e `.botao`
precisa ser copiado pro SCSS de cada componente (a definição da página não atravessa o
encapsulamento). O refinamento mobile mais amplo de criatura/NPC foi concluído em `m4-10`; ver `docs/specs/done/m4-10-refinamento-mobile-criatura-npc/m4-10-verificacao.md`.

**Enquadramento do avatar (pan/zoom) — jogador e criatura.** Retomada do que `m3-62` tinha deixado
fora de escopo ("crop/editor de imagem no client"), sem processamento de imagem no servidor: só um
metadado (`FichaImagemFocoDto { x, y, escala }`, percentual + zoom, coluna `imagem_foco` JSONB) se
soma a `imagemUrl`, aplicado no avatar via `object-position` + `transform: scale()`. Componente
reusável `AjusteEnquadramentoImagem` (`frontend/.../componentes/ajuste-enquadramento-imagem/`) —
arraste nativo (`pointerdown/move/up`, sem lib) + slider de zoom — renderiza como painel sobreposto
abaixo do avatar nos dois componentes (`FichaVisualizacao`/`CriaturaVisualizacao`). Selecionar um
arquivo novo abre o seletor automaticamente antes do upload; um selo dedicado (canto livre do
avatar) reabre o seletor pra reajustar uma imagem já salva, sem reenviar arquivo. `imagemFoco`
viaja pelo `PUT /ficha/:id` genérico (como `cor`), não pelo endpoint multipart de imagem — são só
números. O rodapé do seletor é `Cancelar` (secundário) → `Confirmar` (primário), ambos no degrau
`medio` de `app-botao`; no mobile o painel se centraliza sob o avatar e mantém dois alvos de 44px
sem corte. Remover a imagem zera o enquadramento junto (sem metadado órfão). Ícone de rolagem
**d20** (não d6) em todo gatilho da ficha de jogador — o sistema só tem testes `Nd20kh1±mod`, então
a troca de `nome="dado"` → `nome="d20"` (`app-icone`) foi total, sem glifo de d6 sobrando em lugar
nenhum.

**Polimento de UI — `m4-04b`:** passo // Identidade ganhou upload de imagem de registro (mesmo
padrão de avatar do guia de jogador, `FichaService.alterarImagem`, segundo request em sequência
após criar a ficha — layout `.guia__campos--base`, caixa à esquerda + Designação/Origem à
direita); revisão de espaçamento entre campos consecutivos fora de um `.guia__campos` (regra
`.campo + .campo` que faltava — campos ficavam colados sem gap) e entre um grid de cards
(Resistências/Fraquezas/Ataques/Habilidades) e o botão "+ Adicionar" logo abaixo.

**Polimento de UI — `m4-04c`:** passo // Atributos trocou o bloco único "Base do VD" (texto
corrido, cortava o stepper no mobile por `.atributo` não ajustar `grid-template-columns` nesse
breakpoint) por 3 cards `.stat` — Base e Limite estáticos, Pontos de Ajuste com um contador real
`gasto/total` (`pontosAjuste()`, mesma fórmula soma-acima-da-Base de
`validarDistribuicaoAtributos` do guia de agente) que trava `passoValido()` em saldo 0, mesmo
padrão do "Saldo de distribuição" do guia de jogador. Dois ajustes decorrentes: os dez atributos
agora nascem na Base ao definir o VD (`mudarVd()`, só na primeira visita ao passo — não apaga uma
distribuição já feita ao voltar e reajustar o VD) em vez de ficarem fixos em `1`; e o piso da
Realocação por atributo passou de `0` para `max(0, Base − 3)`, respeitando o teto de "até 3 pontos"
do documento (sem efeito para VD ≤ 40, onde `Base − 3` já é negativo).

## Guia de criação de ficha — `frontend/src/app/modules/ficha/paginas/criar/`

Rota `/painel/:campanhaId/ficha/nova` (`m3-57`/`m3-58`/`m3-59`) — mesmo componente `FichaCriar`
montado de novo, sem `campanhaId`, em `/fichas/nova` (acervo, m3-28: ficha avulsa, sem campanha).
`FichaCriarDialog` (o formulário único antigo) **não existe mais no código**: era a última
consumidora quem faltava migrar. Tela única por passos — trilha vertical + resumo operacional
progressivo que nunca antecipa classe/Nível/dinheiro antes da escolha real —, rodando sobre
`shared/regras` sem nenhuma chamada ao backend até o "Criar ficha" final. Sem `campanhaId`
(`null`), o guia pula `listarMembros`/`listarFichas` (sem esquadrão, sem seletor de dono no passo
01) e o passo 03 solicita Nível e Prestígio exatos; em campanha, as médias calculadas continuam
como padrão e podem ser sobrescritas manualmente. Ao final, `POST /ficha` sai sem a chave
`campanhaId` quando a ficha é avulsa e
o guia termina em `/fichas/:id`, não em `/painel/.../ficha/:id`. Passos: **01 Base** (dono, só
mestre — não aparece sem campanha —, + codinome + cor de identidade, `m3-61`, + avatar opcional,
`m3-62`: o `File` fica só num signal local até "Criar ficha" — nunca no rascunho salvo em
`localStorage` — e sobe num segundo request, em sequência, logo após o `POST /ficha`) · **02 Classe** (classe/arquétipo, bônus fixo de
atributos, Habilidade Inicial, Saúde base sem Nível/atributos ainda) · **03 Novo agente** (motivo
de entrada + médias de Nível/Prestígio pré-calculadas da campanha, `calcularNovoAgente`, memorial
de cálculo e sobrescrita exata; sem campanha, valores exatos informados diretamente)
· **04 Atributos** (orçamento de 4 pontos de criação,
`calcularOrcamentoAtributos`/`validarDistribuicaoAtributos`) · **05 Habilidades** (só existe com
classe escolhida; vem **antes** de Identidade na trilha — só depois de escolher habilidades o guia
sabe se um Experimento vai ter Peculiaridade, e portanto não vai ter Origem; sempre presente: pacote
inicial obrigatório de 4 Gerais, 2 Gerais + 1 de Classe/Arquétipo ou 2 de Classe/Arquétipo; Civil
escolhe 3 Civis; compõe ainda as vagas de `calcularProgressaoAcumulada`, sem duplicatas —
Experimento não ganha vaga extra, escolhe Peculiaridade pelo mesmo pacote de qualquer outra classe;
o seletor "Adicionar do sistema" (`FichaHabilidadeSeletor`, mesmo componente da ficha viva) busca
por Título, Descrição ou Ambos — `I-028`, `escopoBusca`, padrão Título)
· **06 Identidade** (Personalidade + Origem com catálogo de Formações e `Outra`, imutáveis para o
dono após a criação; desde `m3-75`, `criar()` trima as pontas de todo campo de texto livre —
`personalidade`, `origem.nome/.descricao/.saberDeCampo`, cada `formacao[].texto/.parametro` e
`especialidade.gatilho/.efeito` — só na montagem persistida, nunca durante a digitação; desde
`m3-78`, a Habilidade de Personalidade também vive aqui, logo abaixo do campo "Traço de
personalidade" — 3 blocos sempre visíveis, Base/1ª/2ª Fortificação (níveis 7/14), cada um com
descrição e custo em Energia próprios; a Base é sempre exigida para avançar deste passo, cada
Fortificação só quando o Nível de criação já a desbloqueou, sem bypass de "modo livre" — mesmo
padrão sem-bypass da palavra de Personalidade e da Origem; implementada primeiro no passo
Habilidades, movida para cá no mesmo dia por pedido do autor; `identidade.habilidade` guarda os 3,
só o estágio mais alto desbloqueado é materializado em `dados.habilidades`) · **07 Recursos** (rolagem única e definitiva de `1000 + 4D4×250` +
Bônus Monetário — ou, desde `m3-74`, ignorar a rolagem por um botão dedicado ao lado de "Rolar
dados": ficha final com `$0` de dinheiro base, mesma trava de escolha única, sem gerar entrada de
rolagem) · **08 Equipamento inicial** (kit da loja, orçamento **à parte** do dinheiro —
nunca descontado —, teto $2500/peso 5 do documento — mesma regra para toda classe, inclusive Civil
—, sem modificação; componente próprio `GuiaEquipamentoLoja`, catálogo + carrinho sobre
`CATALOGO_ITENS`/`calcularTotaisCarrinho` de `shared/regras/compras`; pulável, kit vazio é válido;
abas de categoria com `app-icone`/`ICONES_CATEGORIA` local — mesmo padrão de `FichaInventario` —,
busca acima das abas e cruzando todas as categorias, não só a ativa) ·
**09 Revisão** (resumo completo + `POST /ficha`, erro do backend não perde o estado do guia). Os
passos 04/05/08 têm **trava dura** por padrão (não avança com saldo/vaga/orçamento em aberto) com
um "modo livre" que ignora as travas (sempre disponível ao mestre) — regra só do guia, client-side;
o passo 06 (Identidade) também tem trava dura própria (personalidade, Habilidade de Personalidade,
Origem), mas sem bypass de "modo livre" — mesmo padrão de todo campo de identidade obrigatório;
o backend segue com a liberdade de edição da `m3-10`. Rascunho (`GuiaCriacaoRascunhoService`)
serializa o estado em `localStorage` por campanha, oferece "retomar"/"começar do zero" ao reabrir e
some ao concluir; sair do guia usa um `<dialog>` nativo (não `confirm()` nem `beforeunload`, que não
permite UI customizada), com aviso de que o progresso está salvo. Mobile: trilha vira barra de
progresso no topo, resumo operacional vira bottom sheet aberto por um botão dedicado no cabeçalho.

## Encontro de Combate — `backend/encontro`, `frontend/src/app/modules/encontro`

**Cena-mãe (`m7-21`/`m7-22`).** Todo encontro pendura numa `cena` (`encontro.cena_id NOT NULL`,
migrations `0032`/`0033`) e só nasce dentro dela, pela `CenaService` (`backend/src/features/cena/`),
na mesma transação — só para os tipos em que `cenaTemIniciativa` é verdadeiro. O ciclo de vida é o
da cena: abrir (`PLANEJADA → ATIVA`) torna o encontro visível à mesa, encerrar a cena encerra o
encontro junto, e no máximo uma cena `ATIVA` por campanha (abrir/criar já ativa encerra a atual na
mesma operação). **Troca de tipo (`cena-trocar-tipo`).** O mestre troca o tipo da cena
`PLANEJADA` ou `ATIVA` (`POST cena/:id/tipo`, item "Trocar tipo" na coluna de ações dos dois painéis
do mestre, `CenaTrocarTipoDialog`). Na mesma transação: encerra o encontro aberto, altera o tipo e,
se o tipo novo tem iniciativa, abre outro em `MONTAGEM` — não existe "retomar" combate, e a regra
vale também entre Combate/Furtiva/Perseguição. Em cena `PLANEJADA` a montagem descartada é excluída
(soft delete), não encerrada, para não vazar ao histórico da mesa. A cena é travada
(`CenaRepository.travarPorId`, `FOR UPDATE`) e relida na transação de troca e de encerramento. Uma cena acumula encontros `ENCERRADO`
(migration `0041` trocou `uix_encontro_cena_ativo` pelo índice comum `ix_encontro_cena`); no
máximo um aberto por cena é invariante da `CenaService`. O `CenaRepository` lê o encontro mais
recente (`LEFT JOIN LATERAL`) e a service o descarta quando o tipo atual não tem iniciativa
(`linhaNoTipo`). `cena_documento` não é tocado: voltar à Investigação mostra os mesmos documentos.
No painel, `cena:alterada` com tipo diferente refaz a carga da cena (a casca troca de painel para
todos, sem recarregar a página). Como a cena acumula combates, o painel aceita `?encontro=<id>`:
mostra aquele combate (só leitura, no painel de Iniciativa mesmo com o tipo atual sem iniciativa);
o menu de combates encerrados e o redirect de `/iniciativa/:encontroId` levam o parâmetro. `POST campanha/:id/encontro` e `POST encontro/:id/encerrar` mantêm a URL no
`CenaController` (criam uma cena `COMBATE` ativa / encerram a cena-mãe), mas desde a `m7-23`
nenhuma tela os chama — o frontend cria e encerra pelos endpoints de cena (`CenaService` do
frontend, `modules/cena/`). **Trava anti-vazamento:** encontro de cena `PLANEJADA` é só do mestre — `GET` 403,
listagem omite, broadcast descarta o recorte de jogador/espectador; iniciar e pedir iniciativa
exigem a cena aberta. **Jogador só na cena atual** (`jogador-acesso-somente-cena-atual`): o jogador
lê apenas a cena `ATIVA` — `GET cena/:id`, `GET cena/:id/documento`, `GET encontro/:id` (antes de
ler o log) e o broadcast recusam a `ENCERRADA`, e as listagens de cenas/encontros a omitem. A
política única por papel é `backend/src/features/campanha/cena-visibilidade.ts` (mestre: tudo;
jogador: `ATIVA`; espectador: `ATIVA` + `ENCERRADA`, sem ampliação).

**Hub e painel de cena (`m7-23`, `frontend/src/app/modules/cena/`).** `/campanhas/:campanhaId/cenas`
é o `HubCenas`. Para o **jogador** o hub é só um resolvedor: com cena ativa navega a ela
(`replaceUrl`, esqueleto enquanto isso); sem, mostra "Nenhuma cena no momento." e entra sozinho
quando a `cena:alterada`/reconexão trouxer uma. No painel, o voltar do jogador vai à campanha, e
encerramento da cena (evento) ou 403 no refetch (F5, link antigo, reconexão) descarta
cena/encontro/documentos e volta ao hub; a carga da cena é um `switchMap` (resposta atrasada
descartada). Para o **mestre**: cena ativa em destaque, planejadas na ordem manual (setas),
encerradas; "Nova cena" (`CenaCriarDialog`: nome + tipo obrigatório,
"Planejar"/"Abrir agora", confirmação quando já há cena ativa), "Abrir" e "Encerrar". Qualquer
`cena:alterada` da campanha refaz a listagem. `/campanhas/:campanhaId/cenas/:cenaId` é o
`PainelCenaShell`: `cenaTemIniciativa(tipo)` → o painel de Iniciativa abaixo; senão, o painel sem
iniciativa (`m7-24`), também bifurcado por papel. As URLs antigas redirecionam: `/iniciativa` → hub; `/iniciativa/:encontroId`
→ a cena dona do encontro (`redirecionarEncontroParaCena`, consulta `EncontroRecuperadoDto.cenaId`;
falha → hub). No painel, o voltar vai ao hub, "Nova cena" leva ao dialog do hub (`?nova=1`), o menu
de encerrados abre a cena dona de cada combate, e cena `PLANEJADA` ganha o selo "Cena planejada" +
o item "Abrir cena" (pedir iniciativa/iniciar avisam em vez de chamar o backend). `/cena` precisa
estar no `frontend/proxy.conf.json` (entrou na `m7-23`) — sem ele, `GET /cena/:id` não sai do dev
server.

**Painel de cena sem iniciativa (`m7-24`, `modules/cena/paginas/painel-sem-iniciativa-*`).**
Resistência e Investigação, com a coluna de Documentos da `m7-25` acrescentada ao mesmo componente
para a Investigação (ver abaixo). Casca `casca` da Iniciativa sem trilha — **coluna de ações | Rolagens | palco**; blocos
BEM `cena-mestre`/`cena-jogador`. Mestre: categoria "Cena" com "Abrir cena" (`PLANEJADA`) ou
"Encerrar cena" (`ATIVA`), confirmação + `CenaService` + `definirCena`; encerrada é só leitura (só
Ferramentas); palco "Agentes" = `app-espectador-ficha-card` das fichas `JOGADOR` de membros, na
ordem de `ordenarMembros`/`agruparFichasPorMembro` (`campanha-equipe.util.ts`), com
`[mostrarAcoes]` + `[mostrarMenu]="false"` (só o abrir da ficha flutuante; o input `mostrarMenu`
entrou no card nesta task, `true` por padrão). Grade com colunas de `min(440px, 100%)` — o card do
Esquadrão tem ~460px e abaixo de ~440px o rótulo "Energia" encosta no valor. Jogador: só
Ferramentas, a própria ficha (primeira ficha `JOGADOR` dele na campanha) no mesmo
`app-ficha-campanha-card` da `ui-39`, estado vazio sem ficha. **Fichas ao vivo:** o
`EncontroPainelDadosService` entra nas salas `ficha:<id>` do conjunto exibido **só quando
`semIniciativa()`** e refaz `listarFichas` a cada `ficha:alterada` de uma delas; o painel de
Iniciativa não entra em sala de ficha nenhuma (teste da casca prova).

**Coluna Documentos — Investigação (`m7-25`, `backend/src/features/cena/cena-documento.*`,
tabela `cena_documento`, migration `0035`).** Vínculo cena↔documento da biblioteca da M9
(`documento`, M9-02/M9-04): só `ordem`/`em_foco` são estado próprio da cena — quem sabe se um
documento está revelado continua sendo `documento.revelado`, e "apresentar" chama
`DocumentoService.revelarDocumento` (nunca o repository dela). `CenaDocumentoService`:
`listar` (mestre vê tudo; jogador/espectador só o revelado; cena `PLANEJADA` nega quem não é
mestre), `anexar`/`remover`/`reordenar` (mestre-only, cena `ENCERRADA` é só leitura), `focar` (abre
no palco do mestre — não emite, não sincroniza entre dispositivos dele), `limparFoco`
(`DELETE cena/:id/documento/foco`, mesmas permissões, sem revelar/remover/emissão) e `apresentar` (revela +
marca em foco). `CampanhaGateway.emitirCenaDocumentoAlterado` — dataless (`{ campanhaId, cenaId }`,
molde de `campanha:inventario-alterado`) para as três salas; quem recebe refaz o `GET`.
Rolagem rápida/público-oculto ficam no topo da coluna de rolagens, acima do histórico,
no mesmo padrão compacto da campanha; destacar o histórico preserva o rolador.
[Layout e ícones das abas](../specs/done/investigacao-rolagem-coluna-e-icones-abas/verificacao.md).
`EncontroPainelDadosService.documentosCena`/`ehInvestigacao`/`documentoEmFoco` carregam só quando
`cena.tipo === INVESTIGACAO` e assinam `cenaDocumentoAlterado$` (`TempoRealService`) filtrado pela
cena da tela. No mestre: coluna Documentos entre a de ações e Rolagens (`app-documento-cartao` da
M9, subir/descer como `moverPlanejada` do hub, apresentar só quando oculto, remover), "Anexar
documento" na categoria "Cena" (modal listando a biblioteca via `DocumentoService.listar`, menos o
já anexado) e `app-leitor-documento` (M9) no palco acima da grade de Agentes quando há foco (busca
o documento completo por `DocumentoService.recuperar`). No jogador: seção "Documentos apresentados"
(a mesma lista, já recortada pelo backend) — clicar abre o leitor num modal, nada automático.
O segundo clique no focado limpa o palco, mantendo a grade de agentes e a Biblioteca intactas.
`CenaDocumentoLeituraService` (`modules/cena/`, provido por painel) concentra as cargas canceláveis,
erro com retry e atualização de texto/imagem por `documento:alterado`/reconexão: fechar, trocar
documento ou cena e perder acesso invalidam a recuperação pendente. A listagem acompanha os eventos
da Biblioteca e protege GETs/respostas de escrita por geração; troca de cena limpa o foco anterior
antes de publicar a nova identidade. Foco usa transação e bloqueio da cena, liberando o índice
único parcial antes de marcar outro vínculo. O espectador usa a projeção dedicada e
`DocumentosCenaEspectador`, com a mesma abertura voluntária, independente do foco do mestre.
Evidências da correção em `docs/specs/done/fix-documentos-investigacao-selecao-e-leitura/VERIFICACAO.md`.

Tela de Iniciativa (painel de uma cena com iniciativa) com
duas visões em páginas separadas (`ui-39`): `PainelCenaShell` (antes `PainelEncontroShell`) resolve o papel
(`EncontroPainelDadosService.visaoDoMestre`) e monta `PainelEncontroMestre` (todos os controles de
condução) ou `PainelEncontroJogador` (rola a própria iniciativa e só pode avançar o turno da própria
ficha — o backend confirma que o combatente do slot atual pertence à ficha do usuário ativo). O
`EncontroPainelDadosService` (`@Injectable()`, provido pela casca) é o único ponto de carga e de
assinatura de socket; papel desconhecido (membros a caminho) monta a página do mestre, que traz o
esqueleto de carregamento.

**Visão do mestre (`ui-37`).** Com um encontro carregado, o mestre vê o palco de uma só vista
(`PainelEncontroMestre`): `app-coluna-acoes` (Combate/Ferramentas) | `app-trilha-turnos` | coluna fixa de
Rolagens (`app-historico-rolagens-sidebar [fixo]`) | palco com `app-conducao-turno`,
`app-resumo-combatente` (ficha resumida de quem age) e a grade `.grade--compacta.grade--palco`.
Sem combate aberto
(`ui-38`) o mestre mantém a mesma casca, com estado vazio e o dialog "Novo combate" (`app-modal`)
no lugar do antigo formulário inline; "Combate atual" só aparece havendo combate aberto.
Os combates encerrados: menu ancorado no gatilho "N encerrados" (com combate na tela) ou seção
"Combates anteriores" em cartões (sem combate) — ver DESIGN. As leituras puras (turnos por rodada, origem, defesas, sigla) vivem
em `encontro-leitura.util.ts` e são compartilhadas com o cartão. Composição em
`docs/design/DESIGN.md` ("Iniciativa — visão do mestre").

**Visão do jogador (`ui-39`).** Mesma casca (coluna de ações só com Ferramentas | `app-trilha-turnos` |
Rolagens fixas | palco), com a própria ficha (`app-ficha-campanha-card`, `mostrarTopo=false`, sem
cabeçalho de seção) e o bloco `app-acao-jogador` no topo da trilha — rolar a própria
iniciativa (preset da ficha ou `iniciativaFormulaCustom`), avançar turno só na própria vez, "Faltam N
turnos" (`turnosAteAVez`), o chamado do mestre (`iniciativaPedida`) e o aviso "Sua vez!". Sem combatente
com ficha em campo o palco é a grade de leitura. Layout comum às duas visões no parcial
`paginas/_casca-iniciativa.scss`; apoio de teste compartilhado em `painel-encontro.testing.ts`
(excluído do build em `tsconfig.app.json`). Composição em `docs/design/DESIGN.md` ("Iniciativa — visão do
jogador").

**Foto ampliada na trilha.** Nas duas visões, o avatar de quem tem foto (ficha ou avulso com
`imagemUrl`) abre o preview ampliado em hover sustentado de mouse (600 ms, foto inteira em 300×300,
`contain`) — o mesmo do Esquadrão da campanha, via `appPreviewAvatar`
(`shared/preview-avatar/`). Avatar de sigla e toque não abrem nada.

Um combatente **avulso** (sem ficha) só existe dentro do encontro: cor obrigatória + imagem
opcional persistidas em `encontro_combatente` (`cor_avulso`/`imagem_url_avulso`); o modo "Editar
combatentes" troca cor, substitui e remove imagem. `EncontroCombatenteResumoDto` expõe a forma
unificada `corFicha`/`imagemUrl` (ficha ou avulso, conforme a origem) para o cartão não duplicar
apresentação. O mestre tem um atalho de rolagem livre por avulso (expressão de dados livre,
sempre iniciada como oculta; revelar pede a mesma confirmação usada por criaturas); sem ficha,
`PROF`/`NIV` são rejeitados na expressão.

Identidade "de carteirinha": um agente de ficha **não oculta** mostra avatar, dono e
classe/arquétipo para qualquer membro, mesmo sem `usuario_ficha_acesso` — essa concessão protege
só os **números** (vida, defesas, condições, Destreza), nunca a identidade de quem está na mesa;
sem a concessão, o cartão simplesmente não desenha a linha de recursos. Criatura/NPC e um agente
com a própria ficha `oculta` continuam sem vazar nada, imagem inclusive. A ordem de turno em si é
sempre pública.

"Receber dano" (`ReceberDanoDialog`, reusado no cartão do combatente e no rótulo "Vida" da ficha
de agente/criatura) aplica `calcularDanoRecebido` (`shared/regras/encontro`): os quatro tipos
bloqueáveis reduzem por resistência de ficha + custom (piso 0), a resistência **Geral** reduz a
soma dos residuais uma única vez, e o dano **Geral** é irredutível; o delta é sempre clampado para
nunca levar a Vida abaixo de 0 (o backend rejeita Vida negativa, nunca clampa sozinho).

O log (`log-encontro`) é um componente burro: renderiza só o que `EncontroRecuperadoDto.eventos`
já traz recortado pela revelação (§14) — nunca filtra de novo. Qualquer evento novo que carregue
estado de combatente precisa do mesmo cuidado: `emitirEncontroAlterado` é **por usuário**, não por
sala, porque o payload varia conforme o que cada um pode ver.

Mobile (padrão de referência para telas novas): nenhum componente lê `matchMedia` diretamente — um
sinal de intenção (`ajustando`, `aberto`, `acoesAbertas`) é consumido só pelo CSS do breakpoint;
rótulos alternativos (`Energia`/`En`) ficam os dois no DOM, escondidos por `display: none` (também
some da árvore de acessibilidade, sem leitura duplicada). Em 360px: cabeçalho condensado, steppers
atrás de "Ajustar", ações secundárias atrás de "Mais ações", log atrás do próprio gatilho, e
"Avançar turno" fixo no rodapé — mesma receita do rodapé do guia de criação de ficha. No desktop,
abrir uma ficha pela Iniciativa limita a janela a `1100×600` (mestre) ou geometria compacta
(jogador); o jogador com combatente próprio tem o atalho "Minha ficha" fixo, ausente no desktop.

## Tempo real — `backend/core/gateway`

Gateway Socket.IO **broadcast-only**: toda mutação passa por REST, o gateway nunca recebe escrita.
Handshake autenticado pelo mesmo `JwtService` do Passport. Salas `ficha:<id>` e `campanha:<id>`,
reusando a permissão §14 das services: o `CampanhaGateway` só confere o token e emite, e quem entra em
cada sala fica no gateway do módulo dono (`SYSTEM.SPEC.md` §7.3 e §9). Eventos: `ficha:criada`, `ficha:alterada`,
`ficha:recortes-alterados`, `membro:entrou`,
`rolagem:registrada`, `campanha:estado-alterado`, `campanha:inventario-alterado`,
`encontro:alterado` (por usuário — ver "Encontro de Combate" abaixo), `cena:alterada` (`m7-22`:
cena `PLANEJADA` só na sala `campanha:<id>:mestre`; aberta/encerrada na sala cheia + espectador) e
`documento:alterado` (`m9-02`: o que nunca foi visível à mesa só na sala do mestre — ver "Biblioteca
de documentos" abaixo) e os `quadro:*` (`quadro-01`, com a sala por usuário
`campanha:<id>:usuario:<usuarioId>` para o item privado — `SYSTEM.SPEC.md` §9). **Presença de leitura (`m9-09`):** o cliente envia `documento:leitura`
(`{ campanhaId, documentoId | null }`) e o mestre recebe `documento:leitores` — ver "Biblioteca de
documentos".
Os eventos de inventário/estado sinalizam o frontend para reler a fonte de verdade por REST.
`ficha:recortes-alterados` leva `{ campanhaId, fichas, membros }`: `FichaService` compara as
projeções persistidas antes/depois e decide os flags; o gateway somente transporta. Os consumidores
agrupam invalidações por recurso e garantem uma releitura quando outra alteração chega durante um
GET, sem deixar a resposta anterior sobrescrever o estado mais novo.

O `EncontroOuvinte` chama `EncontroService.sincronizarFichaAlterada` depois de todo `ficha:alterada`, pelo
aviso interno `fichaMudou` (correção pós-`m7-17`, ver topo do arquivo): se a ficha alterada for
combatente de algum encontro aberto da mesma campanha (desde a `m7-22` pode haver vários — o da
cena ativa e os das planejadas), o encontro é remontado e `encontro:alterado` é
retransmitido — sem isso, qualquer edição de Vida/Energia/Condição feita **fora** do
`EncontroService` (ficha flutuante do próprio Encontro, ou a ficha "solta" de um combatente ativo)
persistia corretamente mas nunca atualizava os cartões da Iniciativa em tempo real. `Ficha` → `Encontro` continua proibido: a ficha não sabe
que o combate ouve.

## Quadro de investigação — `backend/quadro` e `modules/quadro` (quadro-01 a 09)

Dois quadros por campanha, escolhidos pelo papel: o mestre cria no dele e **lê** o dos jogadores; os
jogadores editam o deles juntos; o espectador só lê. **Item** (nota, documento ou página) existe uma
vez; **lugar** é a presença dele num quadro; há ainda fios, zonas e categorias. REST em
`GET campanha/:id/quadro` e `quadro-jogadores`, e `quadro-{nota,lugar,fio,zona,categoria}`. "Só eu
vejo" é do autor e do mestre, em REST e em evento. Nota tirada do quadro vira **nota solta**,
recuperável; documento ocultado some do quadro dos jogadores sem perder o lugar. O espectador lê as
páginas compartilhadas do esquadrão por aqui.

**Páginas (quadro-03):** a de mestre privada mora no quadro do mestre; as demais, no dos jogadores.
Nascem com lugar (as do Caderno, na zona "Do Caderno"), podem ser tiradas (ficam soltas, no Sumário)
e toda mutação pelo Caderno emite os eventos do quadro. "Só eu vejo": qualquer jogador privatiza uma
do esquadrão e vira o autor; só o autor compartilha. O mestre escreve nas do esquadrão só pelo
Caderno. O editor sobre o quadro reusa o store e o serviço Yjs do Caderno
(`componentes/quadro-pagina-editor`).

**Fio de trecho (quadro-04):** sai de um parágrafo, título, item de lista, linha de tabela ou bloco
de código. A âncora é o texto citado mais o índice do bloco, sem Yjs, e nunca é regravada: "Trecho
apagado" é derivado (`resolverTrecho`, `shared/validators/quadro.trecho.ts`). A extração dos blocos
no frontend é uma só (`modules/quadro/quadro-trecho.ts`; no editor, `editor-markdown-trechos.ts`) e
as duas precisam concordar. Todos os fios passam por cima dos papéis.

**Ponto na foto (quadro-05):** a âncora `{x, y, rotulo}` fica no fio, só na origem. A foto aparece
inteira; a conversão está em `shared/validators/quadro.ponto.ts` e a rotação do papel é aplicada à
ponta do fio em `quadro-geometria.ts`.

**Linha do tempo (quadro-09):** `PUT quadro-lugar/:id/quando`; "Quando" (data do jogo, com ano opcional, `HH:MM`, ou as duas) é do lugar. O
eixo em colunas e as posições na linha são calculados em `modules/quadro/quadro-tempo.ts`, nunca gravados.

**Revelar no quadro (quadro-08):** `POST quadro-documento/:id/revelar`, só do mestre — revela e prende no quadro
dos jogadores (espaço livre ou zona "Do mestre"). `presoPeloMestre` é calculado pelo papel atual de quem prendeu.

**Presença ao vivo (quadro-06):** `quadro:presenca`, efêmera (regra no `SYSTEM.SPEC`, tempo real).
No frontend, `quadro-presenca.store.ts` (provida pela `QuadroTela`) emite e recebe, e
`quadro-presenca.ts` tem as regras puras (mão parada 60 s, sumiço sem batimento em 75 s). Os eventos
de gravação levam `acao` (quem e o quê), de onde sai a linha "No quadro" (`quadro-acao.ts`).

A tela é `/campanhas/:id/quadro` (mestre e jogador) e `/campanhas/:id/espectador/quadro`, as três
com "Quadro" no "Ir para". O
mestre alterna entre o dele e o dos jogadores, em leitura, com "N novas" contadas no navegador. Há
notas, documentos e fotos, fios pelo alfinete ou pelo modo "Ligar", zonas, categorias, sumário com as
notas fora do quadro, "Levar para o meu quadro" e "Prender no quadro" a partir da Biblioteca.
Nota e página assinam quem escreveu ("por X"); documento e foto, quem prendeu **naquele quadro**
("preso por X", `quadro_lugar.usuario_autor_id`) — lugar anterior à migration `0043` não assina.
Papéis são DOM e os fios um SVG único (medição no
[relatório](../specs/done/quadro-02-mural/verificacao.md)).

## Biblioteca de documentos — `backend/documento` (M9)

Documento de campanha `TEXTO` (markdown) ou `IMAGEM` (upload em `documentos/` do armazenamento),
tabela `documento` da migration `0034`. Só o mestre cria, edita, ordena, revela e oculta; todo
documento nasce **oculto**. `DocumentoService.podeLerNaoReveladas` é o recorte único: jogador e
espectador leem só o revelado — a listagem filtra no SQL, e um oculto responde **404** a quem não é
mestre, no `GET` e em qualquer mutação (a mesma resposta de um id inexistente). `documento:alterado`
leva só `{ campanhaId, documentoId, alteracao }` (nunca título, conteúdo ou URL): criar, alterar ou
remover um oculto vai só à sala do mestre; revelar, ocultar, reordenar e mexer num revelado vão à
sala cheia + espectador. Toda escrita avança o `updatedDate` (inclusive revelar/reordenar), e o
`PUT` usa-o como versão otimista (409). A URL da imagem é pública e não revogável (decisão
confirmada da M9); a imagem de um documento removido fica no armazenamento até a faxina (`npm run
armazenamento:faxinar`, I-038: simula por padrão, carência de 30 dias). O
`DocumentoModule` exporta a `DocumentoService` para a `m7-25`.

**Busca (`m9-03`):** `GET campanha/:campanhaId/documento/busca?termo=&pagina=&limite=` →
`PaginatedResult<DocumentoBuscaResultadoDto>` (com `revelado`, para o mestre distinguir o oculto).
Endpoint próprio, fora da busca do caderno (`campanha/:id/busca`): papel e recorte são outros — o
espectador busca o revelado. Mesmo molde (`consultaBusca`, com `contratados_portugues`,
`ts_rank`, trecho com `⟦ ⟧`) e os mesmos limites `BUSCA_CAMPANHA_*`. O recorte
`apenasRevelados = !podeLerNaoReveladas(papel)` está no `WHERE` que a contagem também usa, então o
total não revela quantos ocultos existem.

**Frontend (`m9-04`/`m9-05`, `frontend/src/app/modules/documento/`):** rota
`campanhas/:campanhaId/documentos` (antes do prefixo `campanhas`, só `autenticacaoGuard` +
`rascunhoDocumentoGuard` no `canDeactivate`); a casca `BibliotecaDocumentos` resolve o papel pelos
membros e monta a `BibliotecaMestre` ou a `BibliotecaJogador` — outro papel (ou quem não pode listar
membros) volta à campanha. O espectador tem a rota própria `campanhas/:id/espectador/documentos`
(`espectadorCampanhaResolver`, como a Iniciativa dele): o nome vem do painel resolvido e a página só
chama a API de documento. As três visões montam o `BibliotecaLayout` (casca, lista com a
`BuscaDocumentos` no topo, painel e duas vistas no celular; o que é do mestre entra por projeção) e
o `DocumentoCartao`. A lista alterna abrir/fechar pelo segundo clique (`aria-pressed`);
a busca apenas abre pelo output `abrir`. O mestre mantém a confirmação de descarte no fechamento.
Jogador e espectador dividem o `BibliotecaLeituraStore` (provido por página):
todo `documento:alterado` e a reconexão refazem a lista; `OCULTADO`/`REMOVIDO` do aberto — ou o
aberto que sumiu da lista — fecham o painel com "Este documento não está mais disponível."; versão
nova recarrega em silêncio; `REVELADO` só entra na lista. A busca refaz a primeira página em
silêncio a cada evento e segmenta o trecho por `⟦ ⟧` (`trecho-destacado.ts`) — nunca `innerHTML`.
Mestre: a página guarda a versão otimista de onde a edição partiu e adota a que cada escrita do
próprio mestre devolve; com edição aberta, as ações de versão (revelar, remover, setas) saem de
alcance. Todo `documento:alterado` (e a reconexão) refaz a lista; versão do aberto diferente e sem
edição → recarrega; `REMOVIDO` de outra sessão fecha o painel com aviso. `LeitorDocumento`
(`componentes/leitor-documento/`) é somente leitura e serve à mesa e à `m7-25`. O 409 do salvar e o
400 do upload não viram toast: `ERROS_TRATADOS_NA_TELA`
(`core/interceptors/error-handler.interceptor.ts`). Composição visual em `docs/design/DESIGN.md`,
"Biblioteca de documentos".

**Presença de leitura (`m9-09`):** efêmera, sem banco e sem REST. O cliente envia
`documento:leitura` `{ campanhaId, documentoId | null }`; o `DocumentoGateway` só delega à
`DocumentoService.informarLeitura` (exige vínculo pela `validarAcessoSalaCampanha`; um id que o
usuário não pode ler — oculto, inexistente, de outra campanha — vira `null`), que registra na
`DocumentoLeituraService`: mapa em memória `socketId → { campanhaId, usuarioId, papel, documentoId }`,
por processo (como as salas; várias instâncias em `IDEAS.md` `I-039`). O retrato
(`DocumentoLeitoresDto`, sempre completo) agrupa por usuário+documento, omite o mestre e só sai —
para `campanha:<id>:mestre` — quando muda; um socket do mestre que informa recebe o retrato atual
direto. Limpeza: `handleDisconnect`, `campanha:sair`, `recalibrarSalasCampanhaUsuario` (papel
alterado ou acesso revogado tira o usuário da campanha) e ocultar/remover (a `DocumentoService` tira
os leitores não-mestre do documento). No cliente, `TempoRealService.informarLeitura`; a
`BibliotecaLeituraStore` informa ao abrir/trocar, fechar, destruir e em cada `reconexao$`.

**Presença na tela do mestre (`m9-10`):** `BibliotecaLeitoresStore` (provida pela
`BibliotecaMestre`, extraída para não inchar a página) informa `null` ao montar e em cada
`reconexao$` — é o que entrega o retrato — e substitui o retrato a cada `documento:leitores`
(`TempoRealService.documentoLeitores$`), filtrado pela campanha. Os nomes vêm dos membros que a
casca `BibliotecaDocumentos` já carregou (input `membros` da página, sem GET novo); `usuarioId`
desconhecido aparece como "Membro" e recarrega `listarMembros` uma vez por id. O mapa
`documentoId → leitores` (`documento-leitores.ts`, tipos de apresentação) desce pelo
`BibliotecaLayout` à lista, à busca e ao painel; jogador e espectador ficam com o mapa vazio.

**Importar Markdown (`m9-08`):** na edição de TEXTO, o mestre lê .md/.markdown localmente,
confirma substituir quando há texto e mantém o título. Conteúdo normalizado é rascunho até Salvar;
aviso inline some ao salvar/cancelar/trocar. Normalização e validação comum ao Caderno vivem em
`frontend/src/app/shared/markdown/importar-markdown.ts` (1 MB, vazio e limite de caracteres
recebido do consumidor, recusa sem truncar). Leitura pendente é invalidada ao trocar/reiniciar a
edição e destruir a página. Sem upload do arquivo ou mudança de backend.

**Painel flutuante (`m9-11`):** `BibliotecaFlutuante` (`componentes/biblioteca-flutuante/`) sobre
`app-painel-flutuante` `id="biblioteca"`, montado — sem gatilho próprio, com `alternar()` pelo item
da coluna de ações/menu "⋯"/atalho de cabeçalho — em `painel-sem-iniciativa-mestre`/`-jogador`,
`painel-mestre`/`painel-jogador` (encontro), `visualizar.page` (só com `campanhaId`) e
`detalhe-mestre`/`detalhe-jogador` e `espectador.page` (`m9-12`) — fora da prévia; nessas três o item
abre o painel em vez de navegar. O input `paginaRota` dá ao espectador a rota da página dele.
Inputs `campanhaId`, `campanhaNome`, `ehMestre` (o papel vem da tela, sem `listarMembros`). Provê a
própria `BibliotecaLeituraStore` e só a inicia na **primeira abertura** — tela que nunca abre não faz
requisição de documento; fechar só pausa a presença (`pausarLeitura`/`retomarLeitura`, informa `null`
sem esquecer o aberto), e a store morre com a tela. A store ganhou a **forma mestre**
(`iniciar(id, { mestre: true })`: o aberto não fecha no `OCULTADO`, só no `REMOVIDO`) e o
`erroLista`/`tentarNovamente`. `entrarSalaCampanha`/`sairSalaCampanha` contam referência no
`TempoRealService`, então a store do painel não tira a tela da sala (verificado ao vivo). Revelar/
Ocultar vive em `documento-revelacao.service.ts` (`DocumentoRevelacaoService.alternar` + a trava
`podeRevelarDocumento`), consumido pela `BibliotecaMestre` e pela store. O miolo lista | documento é o
`BibliotecaCorpo` (`componentes/biblioteca-corpo/`, host = `.biblioteca__corpo`), montado pelo
`BibliotecaLayout` (reprojeta os slots de documento; o leitor padrão é o fallback do próprio layout,
porque o `ng-container` reprojetado sempre ocupa o slot do corpo) e pelo painel (`emPainel`: colunas
rolando por dentro e vista única por `@container` abaixo de 800px de janela). O espectador não
alcança a ficha completa (403; acesso não pode ser concedido a ele, `m8-02`); a Iniciativa dele
(sem coluna de ações) segue sem o painel.

**Criar e editar no painel (`m9-13`):** a edição no próprio lugar (título, editor + importar
Markdown, escolher/trocar imagem com a validação de `shared`, aviso 409 com "Recarregar", rodapé
Cancelar/Salvar) saiu da `BibliotecaMestre` para `DocumentoEdicao`
(`componentes/documento-edicao/`, host = `.biblioteca__edicao`), montada pela página e pelo painel
(`emPainel`: o editor estica até o rodapé da janela). Ela guarda o rascunho e faz `alterar`/
`enviarImagem`/`recuperar`; quem monta só adota `salvo`/`imagemEnviada`/`versaoRecarregada`/
`encerrada` e pergunta o descarte por `confirmarDescarte()`. No painel, o "Novo documento" (slot
`[bibliotecaAcaoLista]` do `BibliotecaCorpo`, no fim do divisor da lista) abre o
`DocumentoCriarDialog` **fora** da janela (o `Escape` do dialog não fecha o painel); o criado entra
por `BibliotecaLeituraStore.acrescentarCriado` já em edição. A store, na forma mestre, só sabe *que*
há edição (`editando`): com ela, não recarrega versão nova do aberto (vale o 409) nem fecha o aberto
por uma lista anterior à criação, e Revelar/Ocultar trava. Trocar/fechar documento, criar outro e
fechar o painel perguntam antes (sem rascunho, agem na hora); minimizar/maximizar não mexem na
edição. Sair da tela hospedeira pergunta pelo `RascunhoDocumentoRegistro` (o painel se registra ao
nascer) e o `rascunhoDocumentoPainelGuard`, posto nas rotas `campanhas/:id`,
`campanhas/:campanhaId/cenas/:cenaId`, `campanhas/:campanhaId/ficha/:id` e `fichas/:id`; fechar a
aba avisa pelo `beforeunload`.

`emitirRolagemRegistrada` (m3-27/`m3-77`) usa **duas salas mutuamente exclusivas**, nunca as duas:
com campanha, só `campanha:<id>` (como sempre); ficha solta (`campanhaId === null`, m3-28), só
`ficha:<id>` — a única sala que ela tem. Emitir nas duas ao mesmo tempo duplicaria o evento pra quem
está nas duas salas simultaneamente (`campanha/detalhe`, que ingressa o mesmo socket em
`campanha:<id>` e em `ficha:<id>` de cada ficha visível). `visualizar.page.ts`/
`visualizar-criatura.page.ts` (a ficha numa tela só) assinam `rolagemRegistrada$` desde a `m3-77`:
entram também em `campanha:<id>` quando a ficha pertence a uma, prependam o histórico local e chamam
`BandejaDadosService.mostrar()` — uma rolagem feita por outro caminho (outra aba do dono, o mestre
rolando pela ficha, o Encontro) aparece sem F5. Dedupe contra o eco do broadcast pra quem acabou de
rolar tem duas camadas: histórico por `id` (topo do array, qualquer ordem de chegada) e bandeja por
"rolagem local em voo" (`FichaRolagemRegistroService.enviando$`/`finalizada$`, um contador na página)
— **não** dá pra deduplicar a bandeja só por `id` porque o eco do socket pode chegar **antes** da
resposta HTTP do próprio POST (confirmado ao vivo com clique real), quando o `id` real ainda não
existe no histórico local.

## Simulação pública — `frontend/src/app/modules/simulacao`

Seis abas públicas e 100% client-side (consomem `shared/regras` direto, sem backend): `agente`,
`dt`, `novo-agente`, `patente`, `descanso`, `compras` (com modo Vender). Paridade com a calculadora
antiga confirmada. A aba `descanso` também recebe Medicina, Vontade e as opções Segundo Fôlego e
Metabolismo Acelerado; faixa, fórmula e rolagem vêm integralmente de `shared/regras/descanso`.
Módulo renomeado de "Calculadora" (M1) para "Simulação" (rota `/simulacao`, topbar "Simulação") —
o nome antigo colidia com a calculadora aritmética real da ficha
(`shared/calculadora-flutuante/`, botão "Abrir calculadora"), que não muda de nome nem de escopo.

## Leitor, painel e pesquisa de Regras (M10-06/07/08/09) — `frontend/modules/regras`

As aberturas do Sistema e Guia mantêm o centro e agora usam parágrafos por assunto
(oito/sete), corpo sem itálico generalizado e fechamento isolado em itálico. Lista de nomes,
pausas do Guia, palavras e tarjas preservadas; ajustes na fonte Markdown, sem narrativa
duplicada no frontend. Página/painel nos quatro viewports e duas bases verificados;
[evidências e limites](../specs/done/regras-aberturas-leitura/verificacao.md).

**Auditoria visual de 09/10:** [relatório e mapa das dez specs](../specs/done/regras-auditoria-visual-completa/auditoria.md).
`regras-visual-01` concluída em 10/10: Formação, Níveis, Pontuação Corporal e
Treinamentos projetam 57 pares em duas colunas, metade esquerda seguida da direita,
mantendo fonte original, valores, vazios, busca e âncoras. Tabelas relacionais permanecem
inalteradas. Página e painel normal/maximizado verificados nos quatro viewports;
[evidências e limites](../specs/done/regras-visual-01-pares-tabelas/verificacao.md).
`regras-visual-02` concluída em 10/10: Chip oferece `[quebravel]` optativo
(autorizado pelo autor, padrão `false`); bônus de subclasse/arquétipo usam a opção,
preservando o texto integral dentro da coluna. Híbrido/Acadêmico, bônus curtos,
página e painel conferidos nos quatro viewports;
[evidências e limites](../specs/done/regras-visual-02-bonus-longos/verificacao.md).
`regras-visual-03` concluída em 10/10: tabelas com ameaça na primeira coluna
garantem mínimo de 160px para indicador completo. No mobile a coluna fica fixa e
as colunas seguintes cabem no espaço restante, inclusive no fim da rolagem.
Sete níveis, duas bases, página/painel normal/maximizado nos quatro viewports e
busca conferidos; [evidências e limites](../specs/done/regras-visual-03-rotulos-ameaca-tabelas/verificacao.md).
`regras-visual-04` concluída em 10/10: Saúde do Civil associa recurso, fórmula e
progressão; Afinidade preserva seis pares sob “Nível de Criatura”; Deslocamento e
Alcances usam cartões com condição/tipo e conteúdo associados. Fonte, limites,
vazios e fallback preservados; duas bases, página/painel normal/maximizado nos
quatro viewports e busca conferidos;
[evidências e limites](../specs/done/regras-visual-04-grades-semanticas/verificacao.md).
`regras-visual-05` concluída em 10/10: abas de arquétipo preservam largura
intrínseca de nome/ícone e quebram entre alvos quando necessário, com altura
canônica de 44px no contêiner mobile. Tipografia e primitivos preservados;
nove seleções, página/painel normal/maximizado nos quatro viewports, foco,
teclado e busca em aba oculta conferidos;
[evidências e limites](../specs/done/regras-visual-05-abas-arquetipos-mobile/verificacao.md).
`regras-visual-07` (tachado inline) e `regras-visual-10` (busca: singular e seta) concluídas em 15/10:
[tachado](../specs/done/regras-visual-07-tachado-inline/verificacao.md) · [busca](../specs/done/regras-visual-10-busca-microcopy-mobile/verificacao.md).
`P-120` segue aberto só pelo dado em produção (o Guia publicado ainda traz `~~` literal).
`regras-visual-09` (contraste dos rótulos na base clara) concluída em 15/10 com tokens `--*-texto`:
[verificação](../specs/done/regras-visual-09-contraste-base-clara/verificacao.md).
`regras-visual-08` (passivas de NPC como bloco de habilidade, só na leitura) concluída em 15/10:
[verificação](../specs/done/regras-visual-08-habilidades-passivas-npcs/verificacao.md).
`regras-visual-06` (Formação, efeitos ▢ e ressalva estruturados na leitura) concluída em 15/10:
[verificação](../specs/done/regras-visual-06-notas-e-formacoes/verificacao.md); `P-119` reescopado para dois trechos
editoriais (título do Amaldiçoado e nota de Armazenamento). A `regras-visual-11` foi encerrada com inventário; a execução na produção (Descanso, Defesa de NPC, notas, tachado) é do autor na spec
[livro-correcoes-editoriais-producao](../specs/backlog/livro-correcoes-editoriais-producao.spec.md).
P-124 registra contraste preexistente das marcas não selecionadas de pesquisa
sobre os fundos semânticos de ameaça; permanece aberto.
Há ainda notas/passivas degradadas, tachado literal, contraste na base clara
e acabamento de busca.
Páginas percorridas nos viewports extremos; painel e bases por recortes nos quatro viewports.
Esta auditoria encerra a investigação documental, não certifica o leitor como corrigido.

Topbar Regras e ação da ficha abrem painel global; ↗ abre `/regras/sistema` ou
`/regras/guia` na seção atual. `RegrasLeitor` é o corpo comum, `RegrasPage` cuida
da URL e `RegrasFlutuante` da janela; memória por livro em `RegrasLeituraStore`
durante a sessão. No painel compacto, Sumário e Sistema/Guia dividem uma linha e
a pesquisa fica visível abaixo; resultados continuam no sumário, destaques e contador
no livro. Alça permite redimensionar, com tamanho preservado ao maximizar/restaurar
e posição confinada mesmo após reduzir o viewport. Mobile mantém folha cheia.
[Layout e verificação](../specs/done/regras-flutuante-layout-e-redimensionamento/verificacao.md).
IDs locais isolam página e painel simultâneos. Rotas públicas
lazy, JSON com cache por livro, versão do asset, sumário até nível 3 e títulos até nível 4
navegáveis. O sumário inclui também as três classes e três subclasses sob suas seções;
os cartões têm âncoras próprias, seleção por leitura e IDs isolados por leitor.
Categorias de equipamentos e seus subtítulos de modificações, originados de tabelas,
também aparecem no corpo e no menu: 117 entradas no Sistema, 61 no Guia.
[Verificação](../specs/done/regras-sumario-classes-subclasses/verificacao.md).
URL acompanha a seção sem acumular histórico por scroll; links internos
focam e piscam o título, com movimento reduzido respeitado. Âncora inexistente abre no
topo com aviso. Blocos básicos separados por tipo, cartões nos dois trilhos, documento
máximo 960px à esquerda e tabelas com rolagem própria/coluna fixa no celular.
Painel normal e página mobile usam gaveta; painel maximizado desktop usa dois
trilhos. Rolagem local no painel, cache compartilhado e carga somente ao abrir.
Skeleton e erro/retry próprios; crédito CC BY-SA no rodapé. Botão de topo local a cada
hospedeiro conserva pesquisa, limpa seleção/fragmento e respeita movimento reduzido.
Pesquisa literal a partir de dois caracteres, sem caixa/acento, sobre a projeção
canônica, com debounce de 300 ms; × ao final do campo limpa imediatamente e devolve foco.
Caminho/trecho substituem sumário, com separadores entre resultados. Destaques seguem
o accent do usuário; ocorrência atual preenchida com texto contrastante. Contador e Enter/Shift+Enter,
setas e Esc; outro livro abre com o mesmo termo. Abas ocultas são reveladas ao
navegar, tarjas não casam. Termo e ocorrência por livro são memória da sessão entre
página/painel. Projeção oculta do outro livro tem IDs próprios e não participa do
observador de seção; painel aberto não muda URL/rolagem da página de fundo.
[Verificação da pesquisa](../specs/done/m10-09-pesquisa-regras/m10-09-verificacao.md).
M10-11 retirou o antigo leitor e seus assets/dependência. O site lê
`frontend/public/regras/{sistema,guia}.json`, derivados do Markdown canônico. Blocos ricos entregues na M10-07:
dossiês/arquétipos/origens, equipamentos/modificações/módulos, Guia e ficha completa;
componentes separados em `blocos/`, sem duplicar fórmulas. Notas excepcionais de custo/peso
apresentadas; roteiros distinguem introdução/etapas/conclusão sem repetir conteúdo.
Tabelas mantêm largura mínima legível e rolagem local no mobile. NAs usam marca própria.
[Segunda revisão completa e preparação do editor](../specs/done/regras-segunda-revisao-visual/verificacao.md).
Trio preenchido `vida`/`energia`/`defesa` disponível no catálogo; no leitor, valores
com tooltip por extenso. Vida A, coração cheio sem pulso, confirmada pelo autor.
[Verificação dos blocos ricos](../specs/done/m10-07-blocos-ricos/m10-07-verificacao.md).
[Verificação do painel/celular](../specs/done/m10-08-painel-flutuante-e-celular/m10-08-verificacao.md).
[Verificação e limites](../specs/done/m10-06-pagina-regras/m10-06-verificacao.md).

## Biblioteca de componentes própria — `frontend/src/app/shared/ui/`

Camada de primitivos criada pela `ui-01` para acabar com o bloco BEM copiado (`P-034`). **`app-botao`**
(seletor de atributo — `<button app-botao variante="primario">`, com a fresta
`--botao-opacidade-desabilitado` para a tela que ainda diverge do 0.55 canônico) e **`app-campo`**
(invólucro de campo com rótulo, dica e erro em volta do controle projetado, `[tamanho]` em
`compacto`/`padrao`/`amplo`). Ambos consumidos por `login` e `registro`, que perderam suas cópias
locais. A `ui-04` adotou os primitivos por todos os módulos e eliminou os seletores-base locais;
o `CampoRotulado` permite migrar formulários densos existentes com `<label app-campo>` sem criar
um nó intermediário. O `app-campo` é invólucro, **não** `ControlValueAccessor`: o consumidor continua
escrevendo o controle nativo com `formControlName`, e ele tem de ficar filho DIRETO do `<label>`,
senão a regra global de asterisco obrigatório (`styles/tema/_base.scss`) para de casar — contrato
travado em `campo.component.spec.ts`. `Stat` ganhou a densidade `compacto` e `StepInput` as
variações `compacto`/`mini`, para preservar os guias de criação e a loja sem cópia local.

A `ui-08` adicionou **`app-botao-icone`** ao mesmo diretório: um seletor de atributo aplicado ao
`<button>` nativo para ações unitárias sem rótulo visual. O consumidor informa obrigatoriamente
`aria-label` e `appTooltip`; o primitivo concentra borda, cor, hover, foco e desabilitado, com
`[tamanho]="compacto"` (26 px) ou `padrao` (32 px), ambos promovidos para o alvo de toque de 44 px
no mobile. Senha visível, copiar convite, lápis de edição, ações do caderno e fechar modal usam esse
contrato. Keypads, `app-step-input`, abas, backdrop do modal e controles de domínio compostos ficam
fora dele.

A `ui-09` estendeu a adoção à ficha e à Simulação: ações rotuladas de Inventário, Compras/Vendas e
cartões da ficha usam `app-botao`; confirmações, remoções e ações unitárias por ícone usam
`app-botao-icone`; os três seletores de quantidade em modal do inventário usam `app-step-input`.
Classes `ficha-inv__btn`, `compras-btn` e `ficha-cartao__acao` sobrevivem apenas como ganchos de
layout ou animação de feedback. Incrementos e edições derivadas que são controles de domínio
permanecem fora da API de botão, conforme `I-025`/`I-026`.

A `ui-12` (2026-09-01) separou semântica de estado do accent trocável pelo usuário: `--erro`
referencia o vermelho fixo de `--vida` e é usado por erro de campo e `app-botao
variante="perigo"`, sem depender do accent; `--accent-text` é obrigatório em qualquer
preenchimento de accent (abas ativas, tecla `=` da calculadora); `TemaService` calcula
`--accent-press` para o estado pressionado de botões preenchidos e de contorno, com inversão
controlada nos extremos branco/preto para os três estados não colapsarem.

A `ui-01b` completou a API de `app-botao` com **8 severidades** (`primario`, `secundario`,
`positivo`, `info`, `aviso`, `perigo`, `ajuda`, `contraste`) × **4 estilos** (`preenchido`,
`contorno`, `texto`, `link`, com um padrão por severidade), mais `[tamanho]`, `[posicaoIcone]`,
`[fluido]` e `[carregando]`. Tudo o que a `ui-01` não tinha é **opt-in**: sem `[tamanho]` o
primitivo continua sem definir dimensão, e a base segue exatamente como estava — é o que mantém
`login`/`registro` sem mover um pixel. Ficaram deliberadamente de fora `rounded` e `raised`
(contrariam o raio máximo e a regra de sombra do `DESIGN.md`) e `badge` (é outro componente, não
uma variante). As cores `--help` e `--contrast` nasceram aqui e são as duas únicas da paleta sem
papel de domínio.

A `ui-02` (2026-08-28) acrescentou **`app-modal`** e **`Notificacao`**/`app-notificacoes`.
`app-modal` é elemento (não atributo, como o `Botao`) sobre o
`<dialog>` nativo — `[aberto]`/`[titulo]` obrigatórios, `[largura]` opcional (CSS livre) e
`(fechou)` unificando Escape, clique no `::backdrop` e o "×". O top layer do `<dialog>` elimina o
`P-025` (overlay preso a `position: static` num container rolável) e qualquer `z-index` só para
vencer CSS de terceiro — inclusive o de `GuiaFormula`, que virou consumidor do primitivo e perdeu
o overlay próprio. Três armadilhas relevantes para o próximo primitivo a construir sobre
`<dialog>` (ver `HISTORY.md` do dia para o relato completo): (1) `.modal { display: flex }` puro
perde para `dialog:not([open]) { display: none }` do UA stylesheet **só depois** que a
encapsulação de view do Angular acrescenta `[_ngcontent-xxx]` — o `display` tem que morar em
`&[open] { ... }`; (2) `[largura]` nunca deve virar `[style.max-width]` inline — um `style` inline
vence qualquer media query de responsividade; vira `[style.--modal-largura]` consumida via `var()`
no SCSS; (3) o `<dialog>` só ganha caixa se **nenhum ancestral** tiver `display: none` — `showModal()`
resolve empilhamento (top layer), não geração de caixa —, então um modal cujo gatilho vive numa
aba/rota diferente de onde o modal está fisicamente declarado precisa morar fora de qualquer
container de aba, como `app-receber-dano-dialog` já fazia. `Notificacao` segue o mesmo padrão de
fila em Signals de `BandejaDadosService` (sem RxJS); a severidade `erro` usa `--vida` (fixo), não
`--accent`, para não repetir o `I-024`.

A `ui-03` (2026-08-29) fechou o conjunto de composição visual: **`app-cartao`** (`[titulo]`
opcional — sem ele é só a caixa; índice do cabeçalho por projeção `[cartaoIndice]`, cobre texto e
ícone com um mecanismo só; `[semCaixa]`, adicionado na `P-052`, larga fundo/borda/padding e deixa
só o cabeçalho como divisor de seção solto), **`app-stat`** (`[rotulo]`/`[valor]`/`variante` em
`vida`/`energia`/`positivo`/`alerta` — só exibição pura; um campo editável com rolagem de dado é
outro primitivo, ainda não construído, `IDEAS.md` `I-025`; a `P-054`, 2026-09-06, ampliou
`[tamanho]` com `hero` (30px, destaque das simulações), `[statInfo]` — `ng-content` opcional ao
lado do rótulo para um botão de ajuda — e `[pulso]` — contador que dispara internamente o mesmo
pulso de escala que uma página antes fazia via `ElementRef`), **`app-chip`** (`variante` `padrao`/`sutil`
para rótulo; `severidade` `primario`/`secundario`/`aviso`/`perigo` + `tom` `sutil`/`contorno` para
estado, com slot opcional de `app-icone` — a `ui-13`, 2026-09-01, migrou as cinco cópias locais da
mesma receita para esse modo)
e **`app-abas`**/**`app-aba`**/**`AbaPainel`** (tablist/tab/tabpanel — só para troca de painel no
lugar, não navegação de rota; setas/Home/End com ativação automática, recuperado de um algoritmo
que já existia **escrito e correto** mas nunca ligado a nenhum template em
`ficha-visualizacao.component.ts`, m3-11). A `P-056` (2026-09-06) deu ao mesmo par um irmão:
**`app-segmentado`**/**`app-segmentado-item`** (`role="group"`/item `aria-pressed` — grupo de
seleção única que troca dado ou filtro no lugar, não `tablist`/`tab`; sem `tabpanel` dono, sem
navegação por seta) — Caderno, Leitor de Documentos e Inventário da ficha reimplementavam cada um
o próprio grupo; a identidade (pill, fundo `--surface-2`, item ativo `--accent-dim` + `box-shadow`
interno) seguiu Caderno/Leitor (2 dos 3 consumidores reais já batiam byte a byte); tamanho/conteúdo
do item (ícone só, ícone+texto) ficam pela classe BEM do consumidor no mesmo elemento, como `Aba`.
O `StepInput` (`app-step-input`) foi promovido de
`modules/simulacao/componentes/step-input/` para `shared/ui/stepper/` com o contrato intocado —
mesmo seletor, sem piloto novo (as 4 cópias locais restantes têm obstáculo real: duas mostram um
valor **derivado** — atributo + bônus — que digitação direta editaria errado, duas outras
precisam de um `[tamanho]` compacto que o primitivo ainda não tem, `IDEAS.md` `I-026`).

A `ui-23` complementou esses dois primitivos: o valor de `app-stat` pode faltar sem ser confundido
com zero, e o conteúdo projetado em `[cartaoRodape]` só cria o encerramento com régua quando existe.

Dois bugs só apareceram na verificação ao vivo, nenhum pego por teste unitário isolado: a
navegação por teclado usava o sinal `ativa()` do consumidor (atualiza só no próximo ciclo do
Angular) em vez do foco real de DOM, perdendo passos em setas rápidas; e `.abas__rotulo`, sendo
conteúdo **projetado** pelo consumidor, precisa de `:host ::ng-deep` para o colapso mobile
alcançá-lo — um seletor simples no `.scss` do `Aba` nunca bate no `<span>` de fora (encapsulamento
de view aplica o atributo do TEMPLATE DO CONSUMIDOR, não o do componente).

## Versão e patchnotes — `shared/versao`, `backend/patchnote`, `frontend/patchnotes` (pn-01…pn-07)

A **versão do sistema** tem fonte única: o `version` do `package.json` da raiz (hoje `1.12.0`, publicada em produção em 25/10/2026).
Nota 1.12.0 publicada no R2, tag criada e deploy confirmado: mudanças dos livros, exportação
das publicações, montador em mais telas e ajustes de Regras/Investigação e críticos nos cartões.
API e frontend validados em produção; evidências em `docs/specs/done/publicar-v1-12-0/verificacao.md`.
`npm run versao:sincronizar` alinha os três workspaces e o lock e gera `shared/src/versao.ts`
(`VERSAO_SISTEMA`); um teste de `shared` falha se algo divergir. Ela aparece na topbar (chip ao lado
da marca, com ponto enquanto a última versão vista neste navegador for outra — `VersaoService`, que
o abrir de `/patchnotes` apaga; no mobile vira o item "Novidades" do menu do perfil) e em
`GET /health`. Versões históricas (tags retroativas, uma por bloco de entregas): `v1.0.0` = fim de 01/09/2026 (`306a9714`),
`v1.1.0` = até 08/09 (`641a8529`), `v1.2.0` = até 17/09 (`09381c10`), `v1.3.0` = até 25/09 (`8a405ec0`),
`v1.4.0` = 26–29/09 (o HEAD que carrega a versão).

Os **patchnotes** são públicos e sem tabela: `patchnotes/<versao>.md` (front matter `versao`/`data`/
`titulo` + Markdown com abertura, grupos `# PARA OS PLAYERS`/`# PARA O MESTRE`, blocos `## <emoji> Funcionalidade`
e `# RESUMO…` final; os blocos de balanço Novidades/Melhorias/Correções seguem aceitos) e `patchnotes/indice.json` no
armazenamento — as notas são **versionadas** em `docs/patchnotes/` (front matter com `commit:` nas retroativas) e o **R2 é a
cópia servida**, publicada pelo workflow `versao.yml`. O backend (`PatchnoteService`, sem repository) serve `GET /patchnote` e
`GET /patchnote/:versao` (`@Public()`) com cache em memória de 24 h (o deploy o zera). Uma correção
de nota sem deploy espera o TTL **ou** o `ADMIN` usa o botão "Reiniciar o cache dos patchnotes" no
canto do cabeçalho da página (`POST /patchnote/cache/reiniciar`, `@TiposPermitidos(ADMIN)`, pn-06),
que esvazia o cache e relê índice e nota furando o cache do navegador (`Cache-Control: no-cache` no
pedido). O cache é **por processo**: com mais de uma instância da API, só a que atendeu o `POST` é
esvaziada. A página `/patchnotes[/:versao]` renderiza com
`renderizarMarkdownSeguro` e, para versão inexistente (404) e falha (503), usa o
`DocumentoContencao` compartilhado com a tela de Acesso negado. **Publicar** é ação externa: skill
`publicar-versao` + `npm run patchnotes:publicar` (local, com credencial de escrita do R2 no ambiente
do comando; `--dry-run` mostra o destino). `pn-05` segue aberta até a publicação no R2 real.
Revisão da página: guarda-chuva `pn-revisao-pagina-patchnotes.spec.md` (backlog), cinco tasks `pn-07`…`pn-11` (capítulos,
trilhos, sumário, lista de versões, resumo no topo). **`pn-07` (capítulos e âncoras) pronta:** `capitularPatchnote` em
`patchnote-formato.ts` deriva do Markdown os capítulos (grupo `#` → filhos `##`) com slug estável (sem emoji/acento, `-2`… nos
repetidos) e `publico`; os títulos da nota têm `id`, o fragmento da URL (`/patchnotes/1.4.0#para-o-mestre`) rola até o capítulo
depois que a nota renderiza (espera `document.fonts.ready`, senão mira o texto de reserva) e cada título tem "copiar link".
**Renomear um título de grupo ou bloco numa nota já publicada muda o slug e quebra os links já compartilhados.**

## Tema — `frontend/tema`

"Terminal de Contenção" dark-first com **troca em runtime** (`TemaService`: presets + color picker
com trava de contraste). Tokens CSS + Tailwind apontam para as CSS custom properties, única fonte
de verdade em runtime; o serviço aplica também `color-scheme` no `<html>` para controles nativos
acompanharem a base clara/escura. Botão preenchido sobre `--accent` usa `--accent-text`: o serviço
escolhe dinamicamente branco ou preto pelo maior contraste, e `--accent-hover` ajusta o fundo na
mesma direção para preservar WCAG AA no hover sem restringir presets ou cores customizadas.
`--cor-ficha` (`m3-61`) é um token **separado**, por personagem, não por usuário — nunca ganha
valor fixo em `_tokens.scss`, sempre `[style.--cor-ficha]` inline por instância; ver "Ficha de
jogador" acima e `docs/design/DESIGN.md`.

## Infraestrutura

40 migrations, Knex + Docker Compose local, CI de lint+testes em PR, deploy nativo.
O ambiente local é descartável e reproduzível por `npm run db:reset:dev`: o comando trava o alvo em
`development`/localhost/`contratados_rpg`/`postgres`/armazenamento local, remove o volume sem backup,
reaplica migrations e semeia 5 usuários (incluindo um espectador), 2 campanhas com briefings de
missão, 10 vínculos, 8 fichas de jogador coloridas, 6 NPCs (Civil/Operativo/Elite por campanha) e 3 criaturas de teste
(`CENARIO_DEV.criaturas`, sempre de posse do mestre da respectiva campanha, validadas contra
`shared/regras/criatura`). Cada ficha de jogador tem Personalidade (Base e as duas Fortificações),
Origem completa, habilidade Base materializada, pacote inicial e escolhas de Nível, Iniciativa,
atributos dentro do orçamento e inventário de itens do catálogo. NPCs têm equipamentos, competências,
habilidades e conduta completos, pertencem ao mestre e não são compartilhados automaticamente.
Os agentes têm retrato PNG em
`backend/tools/database/assets/agentes/`, copiado para `backend/uploads/agentes/dev/` a cada seed;
cada usuário possui uma ficha diferente em cada campanha. O seed transacional isolado é
`npm run db:seed:dev`; cenário e credenciais estão em `docs/DEVELOPMENT.md`. Na visão do mestre,
os cartões do **Esquadrão** e a equipe do jogador usam `PreviewAvatar` para ampliar a
foto inteira em 300 px após 600 ms de hover de mouse, sem estado duplicado nas páginas.
A Investigação do mestre e as duas telas do espectador também têm o preview (UI-40;
espectadores aprovados pelo autor); Resistência do mestre fica sem ele. O card de
criatura da campanha usa o ícone canônico de Defesa (UI-42). Os cinco tipos de cena
possuem glifos próprios em `ICONE_TIPO_CENA`; sem cena ativa, Cenas usa a claquete.
Coluna/menu do jogador e prévia acompanham abertura, encerramento e reconexão por
leitura autorizada, incluindo confirmação de ingresso na sala. O autor aprovou
estender os ícones ao mestre, hub, cabeçalhos e tipo selecionado de Nova cena
([UI-41 concluída](../specs/done/ui-41-cenas-icone-por-tipo/verificacao.md)); Furtiva
usa o homem encapuzado. O antigo glifo `combate` permanece nos demais usos.
Nova cena usa o primitivo reutilizável `shared/ui/seletor` para mostrar os ícones
também nas opções abertas, com formulário reativo, teclado e toque; o controle
anterior nativo foi substituído somente nesse local
([correção](../specs/done/ui-41-seletor-opcoes-com-icones/verificacao.md)).
`npm run lint --workspace=backend` também roda `tsc --noEmit -p tsconfig.json` (specs e `tools/`
incluídos, que o build exclui): checagem de tipos completa faz parte do gate do backend.
Orquestração multiagente: o agente principal (Claude Code ou Codex) delega por conta própria a
subagentes Claude (`.claude/agents/`: `implementador` sonnet, `revisor` opus, `testador` haiku, além
do `Explore` embutido) e ao outro agente externo por `scripts/agentes/codex-delegar.sh` /
`claude-delegar.sh` (sandbox read-only ou workspace-write sem rede no Codex; ferramentas restritas no
Claude; profundidade 1 — hook `PreToolUse` impede subagente de chamar os wrappers —, deduplicação
24 h, 2 simultâneas por destino). Política na skill
`orquestracao`. No ambiente cloud o Codex depende de `api.openai.com` liberado na rede do ambiente e
de `CODEX_API_KEY`; sem isso o wrapper sai com `7`/`8` e o orquestrador segue sem delegar.

## Calendário, pastas, Investigação, Caderno e exportação

- **Calendário do mundo** (`/campanhas/:id/calendario`): mestre, jogador e espectador, com documento e página do Caderno
  anexados.
- **Biblioteca em pastas:** uma organização do mestre e outra de jogadores e espectador (este só lê), até 5 níveis.
- **Cena de Investigação:** o quadro no centro, palco compartilhado separado do foco do mestre, documentos de um lado,
  agentes e rolagens do outro.
- **Caderno:** inicial, cursor e seleção de cada colaborador têm a cor da ficha dele alterada por último na campanha.
- **Exportação:** o mestre baixa a campanha em ZIP (um JSON por ficha); o admin copia e importa o JSON de Criatura e
  NPC (Agente não é importável).
