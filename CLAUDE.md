# AGENTS.md / CLAUDE.md

Este arquivo é a orientação canônica para agentes de código que trabalham no
repositório ContratadosRPG. As instruções valem para o Codex e para qualquer
outro agente compatível com `AGENTS.md`.

## Sincronização com CLAUDE.md

`AGENTS.md` e `CLAUDE.md` são cópias integrais e devem permanecer idênticos.
Ao alterar qualquer um desses arquivos, aplique exatamente a mesma alteração
ao outro na mesma tarefa e confirme que não há diferença entre eles antes de
concluir. Não use um arquivo como redirecionamento, resumo ou complemento do
outro.

A mesma regra vale para `.claude/skills/` e `.agents/skills/`: as duas pastas
são cópias integrais e devem permanecer idênticas arquivo a arquivo, incluindo
auxiliares em `references/`. Alterar uma skill obriga aplicar exatamente a
mesma alteração na outra pasta na mesma tarefa; `diff -r .claude/skills
.agents/skills` deve sair vazio antes de concluir. Nenhuma pasta é resumo,
redirecionamento ou complemento da outra.

### Contrato comum a toda skill do projeto

Toda skill do repositório — existente ou nova — cumpre:

- **Duas cópias idênticas** em `.claude/skills/<nome>/SKILL.md` e
  `.agents/skills/<nome>/SKILL.md` (regra acima), inclusive auxiliares.
- **`description` do frontmatter escrita como gatilho**: em português,
  dizendo quando usar a skill com as palavras que a tarefa real usa — é o que
  faz a skill disparar, não uma descrição curta e genérica.
- **Ponteiro, não cópia**: a skill aponta para a fonte da verdade
  (`SYSTEM.SPEC.md`, `CONVENTIONS.md`, `docs/core/`, `docs/design/`) em vez de
  reescrevê-la — mesmo princípio de `MEMORY.md`.
- **O que a skill carrega de próprio** é ordem de execução, checklist de
  conferência e armadilha de campo — o que a documentação não carrega.
- **Tamanho**: `SKILL.md` até ~150 linhas; excedente vai para
  `<skill>/references/<assunto>.md`.
- **Em conflito** com `SYSTEM.SPEC.md`/`CONVENTIONS.md`/`docs/core/`/
  `docs/design/`, o documento vence e a skill é corrigida na mesma tarefa.
- **Português**, mesmo tom do restante da documentação do projeto.
- **Validação por uso**: uma skill só fecha depois de exercitada em um
  recorte real de trabalho, não só por ter sido escrita.

## Início obrigatório da sessão

Antes de implementar qualquer mudança, leia nesta ordem:

1. `docs/SYSTEM.SPEC.md` — constituição do projeto e autoridade máxima.
2. `docs/CONVENTIONS.md` — convenções de código.
3. `docs/context/CONTEXT.md` — estado atual e próxima tarefa.

Leia também os arquivos específicos de `docs/context/` conforme a pergunta:

- `PROBLEMS.md`: defeitos conhecidos; consulte antes de investigar falhas.
- `HISTORY.md`: decisões e histórico; procure por código da tarefa ou arquivo,
  sem ler o arquivo inteiro.
- `SISTEMA.md`: como cada área funciona hoje; leia a subseção da área que vai tocar.
- `MEMORY.md`: mapa de onde regras, código e documentação vivem.
- `IDEAS.md`: ideias consideradas, mas ainda não incorporadas ao sistema.

Antes de qualquer trabalho de frontend, UI ou estilo, leia
`docs/design/DESIGN.md` e o handoff em `docs/design/tema/`. Nunca desenvolva uma
tela sobre um tema PrimeNG vazio ou padrão.

Cada site tem o seu visual: o `frontend/` segue `docs/design/DESIGN.md`, e o
`frontend-v5/` segue `docs/design/site-v5/VISUAL.md`, que vale no lugar do
`DESIGN.md`. Os tokens do `frontend-v5/` moram em
`frontend-v5/src/styles/tema/_tokens.scss`.

## Fontes da verdade

A fonte da verdade das regras do jogo é o **banco**, editado na Oficina das Regras
do site. `docs/core/sistema-v4.1.5.md` e `docs/core/guia_de_mestre-v4.2.0.md` são a
**cópia gerada** da versão publicada (`npm run regras:exportar`): leia-os antes de
alterar fórmulas, progressão ou regras de domínio e **nunca os edite à mão** —
`repo:verificar` acusa o cabeçalho ausente ou o corpo alterado. Para mudar uma regra,
altere o livro pela Oficina, publique e exporte de novo. Em caso de conflito, o
documento vence o código. O site lê a API (`/livros/<código>`); não há mais JSON
estático gerado do Markdown.

`docs/core/sistema-v5.0.0.md` é o livro da 5.0.0. Até o lançamento, o texto dela muda na Oficina do Contratados 5,
fora deste banco, e a cópia vem de lá. Também não se edita à mão.

As decisões visuais estão em `docs/design/`. `docs/design/tema/_tokens.scss` é a
referência dos tokens; o `frontend/` roda `frontend/src/styles/tema/_tokens.scss`,
que a espelha: mudar um token muda os dois. Componentes
devem consumir tokens (`var(--surface)`, `var(--accent)`,
`var(--font-mono)` etc.), sem hex, fontes ou raios hardcoded. Reutilize os
padrões BEM de `_componentes.scss`; a identidade é dark-first com IBM Plex.

## Contexto persistente

`docs/context/` tem responsabilidades separadas:

| Arquivo | Responsabilidade | Operação |
|---|---|---|
| `CONTEXT.md` | o que é verdade agora | editar/reorganizar, cerca de 400 linhas |
| `SISTEMA.md` | como cada área funciona hoje | editar a subseção da área |
| `HISTORY.md` | o que aconteceu e por quê | acrescentar no topo |
| `PROBLEMS.md` | o que está quebrado | registrar; remover ao corrigir |
| `MEMORY.md` | onde as coisas vivem | somente ponteiros |
| `IDEAS.md` | o que ainda não é sistema | retirar de abertas ao especificar |

Ao concluir uma tarefa, registre a narrativa completa em `HISTORY.md`, edite
somente as seções afetadas de `CONTEXT.md` e de `SISTEMA.md` e atualize os demais
arquivos quando algo descoberto sobreviver à tarefa. Não acrescente um diário em
nenhum dos dois.
O conteúdo da documentação do projeto é em português.

## Fluxo orientado por especificação

1. Mova `docs/specs/backlog/<tarefa>.spec.md` para `docs/specs/active/`.
2. Implemente exatamente o que a especificação define; não extrapole.
3. Mova a especificação para `docs/specs/done/` ao terminar.
4. Atualize `docs/context/` conforme as regras acima.

Todo material da tarefa fica junto da spec: planos, designs pontuais, propostas,
revisões, auditorias e verificação em `docs/specs/<estado>/<tarefa>/`, com
`<tarefa>.spec.md` ao lado. Mova spec e anexos juntos. A política canônica está
em `docs/SYSTEM.SPEC.md` §3.1; ela prevalece sobre destinos padrão de plugins,
inclusive Superpowers. Nunca crie depósitos paralelos por ferramenta/atividade.
Capturas e saídas brutas ficam em `.artifacts/<tarefa>/`, ignorada pelo Git;
o relatório textual registra as evidências e seus limites. Antes do fecho rode
`npm run repo:verificar`; antes do commit, após preparar os arquivos, rode
`npm run repo:verificar -- --staged`. Correções mecânicas de ponteiros por
realocação são permitidas em specs concluídas, sem reescrever requisitos ou decisões.

Specs de milestone (`m0-*` a `m5-*`) devem ser divididas em tarefas numeradas
antes da implementação. Specs em `done/` são registro histórico e não devem ser
reescritas.

## Gate obrigatório de qualidade e conclusão

Uma tarefa de código **não está concluída** enquanto não houver evidência de que
ela respeita a especificação, a arquitetura e, quando aplicável, o contrato
visual. Não declare sucesso apenas porque compila ou porque um teste unitário
passou.

### Prioridade absoluta: qualidade acima de velocidade

Qualidade, fidelidade ao sistema e aderência às regras do projeto têm prioridade
sobre velocidade de entrega. Prazo, pressa, tamanho da spec, limite de contexto,
delegação ou custo de execução **nunca** justificam pular leitura, extração,
testes, revisão ou verificação visual. É preferível levar o dobro do tempo e
entregar uma implementação completa e coerente a entregar cedo e obrigar o
autor a pedir uma segunda implementação para corrigir atalhos previsíveis.

### Rigor com eficiência

Qualidade acima de velocidade não significa maximizar etapas, agentes, chamadas
ou consumo de contexto. O caminho preferido é o menor processo que produza
evidência suficiente e confiável de conformidade. Seja rigoroso com as regras e
eficiente na forma de cumpri-las.

- Use subagentes ou agentes externos somente quando houver ganho concreto —
  trabalho independente com paralelismo realmente útil, preservação do contexto
  principal ou revisão independente (critérios em "Orquestração multiagente").
  Envie a cada um apenas o contexto necessário para sua responsabilidade e evite
  que vários agentes investiguem ou validem o mesmo recorte sem uma justificativa
  concreta.
- Não replique documentos extensos, histórico completo ou saídas de ferramentas
  quando um resumo preciso, referências a arquivos e intervalos relevantes forem
  suficientes.
- Durante a implementação, prefira testes focados e proporcionais ao risco.
  Execute suítes amplas nos gates de integração e conclusão, sem repetir builds,
  lint ou testes idênticos quando nenhuma mudança relevante ocorreu.
- Consolide revisões e verificações. Uma UI deve receber a verificação visual
  completa exigida, normalmente ao final de um corte integrado; não multiplique
  inspeções visuais preventivas se uma única sessão puder cobrir todos os
  viewports e estados. Repita apenas para confirmar correções encontradas.
- Limite logs, snapshots, árvores de acessibilidade e outras saídas ao trecho
  necessário para decidir ou comprovar o resultado.
- Cada etapa adicional deve responder a um risco, requisito ou evidência real.
  Quantidade de atividade não é evidência de qualidade.

Quando não houver tempo ou ambiente suficiente para cumprir todos os gates, a
tarefa permanece **aberta**. Relate o avanço e a pendência; não reduza o padrão
de qualidade para produzir uma aparência de conclusão.

Antes de alterar código:

1. Identifique a fonte de verdade da mudança: spec ativa, documento de regra,
   convenção e, para UI, `docs/design/` e um componente análogo já aprovado.
2. Delimite a responsabilidade: regras puras e contratos compartilhados vivem
   em `shared/`; orquestração e permissão no service; UI só apresenta estado e
   encaminha interações. Não duplique uma regra de domínio no frontend ou
   backend.
3. Ao tocar um componente já extenso, não acrescente uma nova responsabilidade
   sem antes avaliar extraí-la para componente, composable/service ou função
   pura. Se a extração não for proporcional ao escopo, registre no fecho da
   tarefa por que o acréscimo local é seguro.
4. Ao alterar algo usado em vários lugares (ícone, primitivo, token, regra
   pura, DTO, enum, evento, service) ou reaproveitar um item existente num uso
   novo, aplique a skill `gerenciamento-de-impacto`: todo consumidor é avaliado
   e o que mudar além do pedido vai ao autor antes de aplicar
   (`npm run impacto`).

### Biblioteca de componentes é obrigatória

Todo controle de interface — botão, campo, chip, cartão, modal, estado vazio, esqueleto,
tooltip e qualquer outro átomo visual — usa o primitivo correspondente em `shared/ui/`
(frontend) através da API completa dele (`[variante]`, `[estilo]`, `[tamanho]`,
`[posicaoIcone]` etc.), nunca um elemento HTML nativo estilizado à mão nem uma receita
local que reinventa o que o primitivo já oferece. Anexar a diretiva do primitivo
(`app-botao`, `app-botao-icone`...) sem também usar os inputs que lhe dão densidade e
forma não conta como reuso: um `app-botao` sem `[tamanho]` (ou sem a classe de receita
que o consumidor tradicionalmente supre nesse papel) sai sem padding, peso ou caixa
alta — ainda parece "nosso componente" no código, mas não parece um controle do produto
na tela, e o defeito não aparece em build nem lint. Antes de declarar uma mudança de UI
pronta, confirme, controle por controle, que ele usa o primitivo certo com os inputs
certos — não só que a diretiva está presente no template.

Se `shared/ui/` não cobrir o que a tela precisa — variante, tamanho, comportamento ou
o primitivo inteiro ausente —, **pare e pergunte ao autor** antes de contornar com
HTML/CSS locais. Ampliar um primitivo existente ou criar um novo é decisão do autor,
nunca escolha unilateral do agente; proponha as opções com o trade-off de cada uma e
implemente só depois da resposta.

### Processo obrigatório para qualquer UI ou estilo

Toda mudança que crie ou altere UI, layout, componente visual ou estilo segue
este processo, sem exceção:

1. Antes de editar, escolha e registre o **componente análogo aprovado** que
   servirá de referência. “Usar os tokens” não basta: mapeie também shell,
   densidade, hierarquia, espaçamento, controles, estados, iconografia e
   comportamento responsivo.
2. Inspecione o análogo no código e, quando disponível, na aplicação real.
   Reutilize componentes e padrões existentes antes de criar uma variação.
3. Construa primeiro um corte visual representativo. Não cubra um formulário
   HTML genérico com tokens e trate isso como fidelidade ao design.
4. Rode a aplicação real e use obrigatoriamente a skill `verify`. Verifique no
   mínimo `1920×1080` e `360×800`, além de todos os viewports e estados exigidos
   pela spec. Percorra os estados relevantes; uma captura só do estado inicial
   não valida uma tela interativa.
5. Compare visualmente a implementação renderizada com o análogo escolhido.
   Confirme explicitamente: parece parte do mesmo produto; tem a mesma densidade
   e hierarquia; usa os controles, ícones e estados canônicos; não parece HTML
   genérico; não tem overflow; foco, contraste e alvos de toque estão corretos.
6. Corrija qualquer divergência **antes** de apresentar a implementação ao
   autor. Build, testes, lint, uso correto de tokens e ausência de overflow são
   necessários, mas não substituem essa comparação visual.

Se o trabalho foi delegado, o relato ou screenshot do subagente não encerra o
gate. O agente principal deve inspecionar pessoalmente a UI renderizada nos
viewports obrigatórios antes de entregá-la. Se a aplicação real não puder ser
executada ou observada, a tarefa visual permanece aberta; nunca declare que a
UI está pronta com base apenas no código.

Antes de declarar uma tarefa pronta:

1. Revise o diff completo contra a spec e as convenções; confirme que não há
   hardcodes ou atalhos que contornem a fonte de verdade.
2. Rode build, testes, lint e checagens proporcionais ao risco. Relate os
   comandos, os resultados e qualquer falha preexistente separadamente.
3. Para UI, cumpra integralmente o processo visual obrigatório acima. Registre
   o análogo usado, os viewports e estados observados, a comparação visual e as
   correções feitas durante a inspeção. Testes, lint e relato de subagente não
   substituem essa etapa.
4. No fecho, liste de forma auditável o que foi verificado e o que permaneceu
   pendente. Um item sem verificação obrigatória fica **aberto**, não "concluído".

Esta regra é deliberadamente mais forte que uma preferência de estilo: ela é a
definição de pronto do repositório. **Qualidade acima de velocidade** é uma
decisão do autor e prevalece sobre a pressa de entregar uma feature.

## Orquestração multiagente

O agente que recebe o pedido do autor — Claude Code ou Codex — é o
**orquestrador**: interpreta, planeja, decide a arquitetura, sintetiza e responde
pelo resultado. Ele decide **sozinho**, sem o autor pedir, quando executar direto,
quando delegar a um subagente Claude (`.claude/agents/` e o `Explore` embutido) e
quando consultar o outro agente externo (`scripts/agentes/codex-delegar.sh` ou
`scripts/agentes/claude-delegar.sh`). A política, os limites e os comandos estão
na skill `orquestracao`; leia-a antes de delegar.

- Execução direta é o padrão. Delegue só com ganho concreto: paralelismo real,
  busca mecânica ampla, saída longa de testes, bug sem progresso após duas
  tentativas, ou revisão independente de alteração relevante ou de risco.
- Na revisão independente, passe problema, requisitos e onde está o diff — nunca
  a sua conclusão — e só depois compare as análises.
- Agente delegado não delega (profundidade 1), não faz commit nem push e não
  repete consulta equivalente sem informação nova.
- Resultado de agente é evidência a verificar, não verdade; o gate de qualidade
  acima vale integralmente para trabalho delegado.
- Quando houver delegação significativa, informe ao autor em uma linha: agente,
  modelo, para quê e o resultado relevante.

## Estrutura e arquitetura

Este é um monorepo com quatro workspaces:

- `shared/` (`@contratados-rpg/shared`): DTOs, enums, interfaces, validadores e
  `motores/`, os motores puros de regras consumidos pelo frontend e backend. O da 4.1.x fica
  em `motores/v4` e é importado como `shared/regras/*`.
- `backend/`: API NestJS e gateway Socket.IO. Fluxo:
  `controller (fino) → service (regra de negócio) → repository (SQL puro)`. Cada assunto é uma
  pasta em `backend/src/features/`, com uma subpasta por camada; o técnico fica em `backend/src/core/`.
- `frontend/`: Angular 21 standalone com Signals e PrimeNG 21. Calculadoras são
  públicas e client-side e usam `shared/regras`.
- `frontend-v5/`: o site da 5.0.0 (M13), copiado do `frontend/` aos poucos, com as contas de
  `shared/motores/v5`. O que ele guarda no navegador passa por `chaveNavegador()`.

DTOs e enums nunca são redefinidos em `backend/` ou `frontend/`.

## Regras de idioma e nomenclatura

Use inglês para conceitos genéricos de software (pastas, arquivos e classes de peça técnica,
`BaseEntity`, exceções e decorators) e português para conceitos do domínio
(entidades, métodos, variáveis, DTOs, valores de enum, tabelas e colunas).

DTOs seguem `Entidade + Complemento? + Verbo + Dto`:

- entrada: infinitivo (`FichaCriarDto`, `FichaAlterarDto`);
- saída: particípio (`FichaCriadaDto`, `FichaAlteradaDto`);
- listagem: saída resumida (`FichaResumoDto`);
- o que vai para fora da API: `Web` antes de `Dto` (`FichaCriarWebDto`);
- consultas calculadas: `Entidade + Recorte + Dto`, sem verbo;
- value objects: somente o nome do conceito + `Dto`.

Só o que sai da API se marca; o resto não leva marca. O código ainda tem `Interno`
e DTOs de fora sem `Web`: não crie `Interno` novo. Detalhe em
`docs/CONVENTIONS.md`, "Web: o que vai para fora".

DTOs de negócio declaram seus campos e nunca herdam de outros DTOs de negócio.
A única herança permitida é de DTOs core genéricos/arquiteturais. Todo DTO vive
em `shared/src/dtos/`; consulte `.agents/skills/dto/SKILL.md` antes de criar ou
nomear um DTO.

Use `alterar`, nunca `atualizar`; o nome do método sai do nome do DTO que ele
recebe (`docs/CONVENTIONS.md`, "Métodos"); não abrevie variáveis; enums são string enums em `shared/src/enums/`, com valores
`SCREAMING_SNAKE_CASE` iguais aos nomes. Antes de escrever código, consulte
`.agents/skills/padrao-codigo/SKILL.md`.

## Backend, SQL e dados

Antes de escrever no `backend/`, leia `backend/PADRAO.md`: é o padrão de escrita da API.

- Controllers são finos: sem regra, `if` ou `try/catch`; só podem mesclar ids de
  `@Param`/`@Query` no DTO, propriedade por propriedade, sem spread (`service.alterar({ id: id, nome: dto.nome })`).
- Services concentram validações, permissões, orquestração e emissão de eventos
  após mutações bem-sucedidas.
- Repositories contêm somente SQL. O repositório é um só, o genérico: `BaseRepository` ainda vai ser juntado
  nele. Até lá, quem tem entidade declarada estende `GenericRepository`; o resto, `BaseRepository`
  (`executarConsulta<T>()`, `executarComando()`, `executarSoftDelete(id)`).
- Todo `SELECT` filtra `is_deleted = false`; nunca faça DELETE físico.
- Use parâmetros nomeados (`:nomeParametro`), nunca `?` ou interpolação.
- INSERTs usam `INSERT ... SELECT :campo ... RETURNING`, nunca `VALUES` nem
  `DEFAULT`.
- Use aliases descritivos; tabelas são singulares em português snake_case.
- Datas genéricas usam `_date`; datas de negócio usam `_data`.
- Enums de coluna são tabelas `tipo_*`; enums de conteúdo dentro de `ficha.dados`
  permanecem enums TypeScript em `shared/`.
- A configuração do backend passa por `ConfigService`; não use `process.env`
  diretamente.

Colunas relacionais de `ficha` tratam identidade, posse e permissão. Conteúdo do
jogo fica no JSONB `dados`, cujo contrato está em `shared/` e `docs/SCHEMA.md`.

Permissões: o dono edita sua ficha; o mestre edita qualquer ficha da campanha;
outros membros só visualizam quando há uma linha em `usuario_ficha_acesso`;
criaturas/NPCs pertencem ao mestre e ficam ocultos até serem compartilhados.
O backend valida fichas usando `shared/regras`, e exclusões são sempre soft
delete.

## Comandos úteis

```bash
npm install
npm run db:up
npm run db:migrate --workspace=backend
npm run backend:dev       # API em http://localhost:3100
npm run frontend:dev      # SPA em http://localhost:4300
npm run frontend-v5:dev   # SPA da 5.0.0 em http://localhost:4301
npm run test --workspace=shared
npm run test --workspace=backend
npm run versao:sincronizar   # alinha a versão do sistema (fonte: package.json da raiz)
```

Para **publicar uma versão** (número, patchnotes, tag, R2), use a skill `publicar-versao`.

Para verificação manual da aplicação real, consulte
`.agents/skills/verify/SKILL.md`. Testes e lint não substituem essa verificação
quando a tarefa exige observar a aplicação em execução.

## Segurança operacional

Preserve alterações existentes do usuário. Antes de qualquer comando destrutivo,
confirme o alvo e a necessidade. Não use reset destrutivo nem apague arquivos
fora do escopo. Após alterar código, rode a verificação proporcional ao risco e
relate claramente o que foi validado.

## Coautoria de commits

Todo commit criado por um agente neste repositório deve incluir um trailer
`Co-authored-by:` que identifique o agente responsável, usando a identidade
apropriada à ferramenta (por exemplo, `Codex <noreply@openai.com>` ou a
identidade configurada para Claude). A regra vale em qualquer chat, sessão ou
momento de trabalho; antes de concluir um commit, confira a mensagem efetivamente
gravada com `git log` ou `git show`.
