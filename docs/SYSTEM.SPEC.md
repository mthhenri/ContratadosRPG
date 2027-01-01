# SYSTEM.SPEC.md — contratados-rpg

> **Leia este arquivo integralmente antes de iniciar qualquer sessão de implementação.**
> Este é o documento de constituição do projeto. Toda decisão técnica e de negócio relevante está aqui documentada.
> Em caso de dúvida sobre qualquer padrão, este arquivo tem precedência sobre qualquer outra fonte.

---

## 1. Visão Geral

**Nome:** contratados-rpg
**Tipo:** Site completo do RPG "Contratados" (SCP Foundation RPG v4)
**Descrição:** Plataforma web para a mesa do autor, com suporte a múltiplas campanhas.
Cobre a calculadora de stats (pública, sem login), sistema de campanhas com papéis
(mestre/jogador), fichas persistentes de jogador, criatura e NPC com cálculo automático
de stats, atualização em tempo real durante a sessão e guia de criação de missão.

**Origem:** sucessor da `contratados-calculadora` (SPA vanilla JS estática), que será
arquivada quando o milestone M1 (paridade da calculadora) for concluído.

### 1.1 Fontes da Verdade do Jogo

A fonte da verdade das regras é **o banco** (M11, Oficina das Regras): cada livro tem a árvore de
peças editada na Oficina do site e as versões publicadas (`livro_versao`). `docs/core/` guarda a
**cópia gerada** da versão `PUBLICADA` atual de cada livro — é o que o Git e os agentes leem. Ela
**não se edita à mão**: o arquivo traz o cabeçalho "gerado — não edite" e o hash do corpo, e
`npm run repo:verificar` acusa edição manual. Para mudar uma regra, altere o livro na Oficina,
publique e rode `npm run regras:exportar` (`-- --conferir` só compara com o banco); a cópia nova vai
no mesmo commit da mudança de código que ela motivar.

| Documento (cópia gerada) | Escopo |
|---|---|
| `docs/core/sistema-v4.1.5.md` | Regras de jogador: atributos, classes, progressão, equipamentos, patentes, descanso, compras |
| `docs/core/guia_de_mestre-v4.2.0.md` | Criação de ameaças: identidade, atributos, modificadores, saúde, defesa, resistências, porte, ações |

`docs/core/sistema-v5.0.0.md` é o livro de regras de jogador da 5.0.0. Até o lançamento, o texto dela muda na Oficina
do Contratados 5, fora deste banco, e a cópia vem de lá, com o próprio cabeçalho e hash. Também não se edita à mão.

O número no nome do arquivo segue a versão publicada (o comando remove o arquivo da versão
anterior). Consulte-os antes de alterar qualquer fórmula, tabela de progressão ou regra de
domínio. **Em conflito entre código e documento, o documento vence.** A importação inicial dos
`.md` originais está preservada em `frontend/scripts/fixtures/fonte-inicial/` e só serve ao
importador (`npm run regras:importar`) e aos testes do normalizador; não é fonte de regra.

---

## 2. Stack Técnica

### Backend
- **Runtime:** Node.js
- **Framework:** NestJS (TypeScript)
- **Banco de dados:** PostgreSQL 16 (local: Docker Compose; produção: Supabase)
- **Query layer:** Knex.js — SQL bruto, sem ORM. O repositório genérico (§7.4) monta as consultas com o Knex
- **Autenticação:** JWT via Passport.js
- **Tempo real:** Socket.IO (`@nestjs/websockets` + `@nestjs/platform-socket.io`) — broadcast-only
- **Validação:** sem biblioteca; o formato e as regras são conferidos no código (§11)
- **Encriptação:** bcrypt

### Frontend
- **Framework:** Angular 21 — standalone components obrigatório
- **UI:** componentes próprios (HTML nativo + SCSS/BEM sobre os tokens do tema), reunidos em
  `frontend/src/app/shared/ui/`; não há biblioteca de componentes de terceiros.
- **Estado:** Angular Signals (signal, computed, effect)
- **Formulários:** Reactive Forms
- **HTTP:** Angular HttpClient com interceptores
- **Tempo real:** cliente Socket.IO
- **Estilos:** SCSS + Tailwind CSS + BEM

### Infraestrutura
- **Local:** Docker + Docker Compose (PostgreSQL 16)
- **Produção:** frontend → Cloudflare; API → Google Cloud Run; banco → Supabase (Postgres)
- **CI:** GitHub Actions — lint + testes em todo PR
- **Deploy:** integração nativa das plataformas — um trigger do Cloud Build compila, migra e
  reimplanta o backend no Cloud Run, e a Cloudflare Pages reimplanta o frontend, ambos
  automaticamente no push para master (sem GitHub Actions no deploy). Migrado do Render em
  2026-09-01 — ver `docs/context/HISTORY.md`.

---

## 3. Estrutura do Repositório

```
contratados-rpg/
  shared/                       → pacote compartilhado entre backend e frontend
    src/
      dtos/
        usuario/
        campanha/
        ficha/
      enums/
      interfaces/
        standard-response.interface.ts
        paginated-result.interface.ts
      validators/               → constantes puras (fonte única)
      motores/                  → motores de regras do jogo, um por versão (exceção sancionada — §6.6)
        v4/                     → regras 4.1.x; importado como `shared/regras/*`
          agente/               → vida, energia, deslocamento, dano, inventário, percepção…
          dt/
          novo-agente/
          patente/
          descanso/
          compras/
          criatura/             → (M4) criação de ameaças conforme guia de mestre
          dados/                → tabelas do jogo tipadas (progressões, catálogo, modificações…)
    package.json
    tsconfig.json
  backend/
    src/
      features/                 → uma pasta por assunto; dentro, controllers/ services/ repositories/ entities/ guards/…
        autenticacao/
        usuario/
        impersonacao/
        campanha/
        ficha/
      core/                     → o que é técnico e não conhece feature nenhuma
        base/                   → base.entity.ts, base.repository.ts
        generics/               → service e repositório genéricos (§7.4)
        exceptions/
        filters/
        interceptors/
        gateway/                → infraestrutura WebSocket genérica (auth de handshake)
        search/  storage/  session/  origin/
      database/                 → conexão, migrations, TransactionService e @Transactional()
      config/
  frontend/
    src/app/
      modules/
        calculadora/            → páginas públicas: agente, dt, novo-agente, patente, descanso, compras
        campanha/
        ficha/
      core/                     → services, interceptors, guards, signals
      shared/                   → layout, componentes reutilizáveis, pipes
  docs/
    SYSTEM.SPEC.md              → este arquivo — lido no início de toda sessão
    CONVENTIONS.md              → referência rápida de convenções
    SCHEMA.md                   → schema SQL alvo + forma dos documentos JSONB
    core/                       → regras do jogo: cópia GERADA do banco (regras:exportar); não editar à mão
    context/                    → estado do projeto (atualizado após cada task)
      CONTEXT.md                → o que é verdade agora (REESCRITO, teto ~400 linhas)
      SISTEMA.md                → como cada área funciona hoje (editada por área)
      HISTORY.md                → o que aconteceu e por quê (ACUMULA, nunca reescrito)
      PROBLEMS.md               → problemas conhecidos (item sai quando é resolvido)
      MEMORY.md                 → mapa: onde fica o quê / onde estão as regras
      IDEAS.md                  → ideias que ainda não viraram spec
    design/                     → fonte da verdade VISUAL (tema "Terminal de Contenção")
      DESIGN.md                 → guia do tema + mapa de tokens + como ligar
      tema/                     → _tokens/_base/_componentes.scss
      examples/                 → protótipos aprovados (fidelidade visual 1:1)
    core/
      sistema-v4.1.5.md         → fonte da verdade do jogo (jogador)
      guia_de_mestre-v4.2.0.md  → fonte da verdade do jogo (ameaças)
    specs/
      backlog/                  → tasks a implementar
      active/                   → task em andamento na sessão atual
      done/                     → tasks concluídas (histórico)
      discarded/                → tasks descartadas pelo autor (registro; não são fila)
  package.json                  → workspaces root (npm workspaces)
  docker-compose.yml
  .gitignore
  README.md
```

---

### 3.1 Documentação de tarefa e artefatos de execução

Todo trabalho executável tem uma única spec em
`docs/specs/{backlog,active,done,discarded}/<tarefa>.spec.md`. `discarded/` guarda
tasks que o autor tirou de circulação para repensar: não são fila nem referência de
escopo, e uma nova versão nasce como spec nova em `backlog/`. Planos, decisões de design da
tarefa, propostas, revisões, auditorias e relatórios de verificação são **anexos**
em `docs/specs/<estado>/<tarefa>/`, com a spec proprietária ao lado. Mova a spec
e seus anexos juntos ao mudar de estado; corrija os ponteiros de forma mecânica.
Não crie ciclos paralelos por ferramenta ou tipo de atividade (`reviews/`,
`auditorias/`, `superpowers/`, `plans/`, `design/propostas/` ou equivalentes).
Essa regra prevalece sobre destinos padrão de plugins e skills externas.

A spec define o escopo e o aceite; o plano apenas ordena a execução. Auditoria
parcial continua em `active/`, mesmo com relatório produzido. Um registro
retrospectivo identifica expressamente seu alcance: não transforma uma proposta
antiga em requisito aprovado nem comprova conclusão de produto. Rodadas históricas
arquivadas por decisão expressa permanecem em `done/`, com a cobertura restante
registrada numa task aberta; arquivar a rodada não encerra essa cobertura. Specs concluídas
preservam requisitos e decisões; só seus ponteiros podem ser corrigidos numa
realocação documental, sem reescrever o conteúdo histórico.

Capturas, vídeos, logs, dumps, cenários temporários e JSONs de resultados brutos
ficam em `.artifacts/<tarefa>/`, **ignorada pelo Git**, ou em scratch externo.
Nunca force sua inclusão. O relatório textual versionado registra métodos,
comandos/resultados, viewports/estados, comparação, achados e limites; informe
quando uma evidência é local e não vem no clone. Arquivo gerado só vira fonte
versionada quando for asset necessário do produto, fonte canônica ou fixture
reproduzível definida pela spec — não por ter sido usado na verificação.

Documentação permanente continua no seu lugar: regras em `docs/core/`, design
canônico em `docs/design/`, contexto em `docs/context/` e notas de versão em
`docs/patchnotes/`. Esses documentos não são depósitos de execução; propostas pontuais pertencem à sua tarefa.

Execute `npm run repo:verificar` antes do fecho e
`npm run repo:verificar -- --staged` depois de preparar um commit. O CI verifica
os caminhos versionados e os espelhos de agentes/skills; `.gitignore` sozinho
não protege contra arquivo já rastreado ou inclusão forçada.

## 4. Regras de Linguagem

### Princípio

**Teste:** "Esse conceito existiria em qualquer projeto de software?"
- **Sim** → inglês
- **Não** → português

### Tabela de Referência

| Inglês (genérico / arquitetural) | Português (negócio / projeto) |
|---|---|
| Pastas: `controllers/`, `services/`, `repositories/`, `dtos/`, `core/`, `shared/`, `regras/`… | Arquivos de entidade: `ficha.service.ts`, `campanha.repository.ts` |
| Classes genéricas: `BaseEntity`, `BaseRepository`, `StandardResponse`, `PaginatedResult` | Métodos: `criarFicha()`, `listarCampanhas()`, `regenerarConvite()` |
| Campos BaseEntity: `id`, `isDeleted`, `createdDate`, `updatedDate`, `deletedDate` | DTOs: `FichaCriarDto`, `CampanhaAlterarDto` |
| Colunas BaseEntity SQL: `is_deleted`, `created_date`, `updated_date`, `deleted_date` | Tabelas/colunas: `ficha`, `campanha`, `codigo_convite`, `senha` |
| Exceptions: `BusinessException`, `ResourceNotFoundException`, `UnauthorizedAccessException` | Valores de enum: `MESTRE`, `JOGADOR`, `COMBATENTE`, `CRIATURA` |
| Decorators: `@Public()`, `@ActiveUser()` | Módulos de negócio (pasta): `usuario/`, `campanha/`, `ficha/` |
| Padrões técnicos: `auth-token.interceptor.ts`, `global-exception.filter.ts` | Comportamento de negócio: `autenticacao.guard.ts` |
| Peças técnicas inteiras: `generics/`, `storage/`, `transaction.service.ts`, `@Transactional()` | Verbos de service e repositório: `listar`, `recuperar`, `criar`, `alterar` |
| Objetos genéricos de banco: `fn_set_updated_date()`, `trg_ficha_updated_date` | Tabelas/colunas de negócio em SQL |
| Eventos WS de infra (se genéricos) | Eventos WS de negócio: `ficha:alterada`, `membro:entrou` |

---

## 5. Convenções de Nomenclatura

Ver `CONVENTIONS.md` para a referência completa com exemplos. Resumo normativo:

- **DTOs:** `Entidade + Complemento? + Verbo + Dto`. Entrada no infinitivo
  (`FichaCriarDto`), saída no particípio (`FichaCriadaDto`), item de listagem `ResumoDto`.
  Nunca `Atualizar/Atualizado` — sempre `Alterar/Alterado`. Complemento inteiro antes do
  verbo (`FichaDadosAlterarDto`, nunca `FichaAlterarDadosDto`). Recuperação individual
  sempre `EntidadeRecuperarDto { id: number }`.
- **Web DTO:** só o que sai da API se marca, com `Web` antes de `Dto`; o resto não leva marca, e `Interno` não se usa
  em DTO novo. Ver `CONVENTIONS.md`, "Web: o que vai para fora".
- **Herança de DTO:** negócio nunca herda negócio; negócio herda apenas core
  (`PaginatedResult<T>`, classe). Nenhum DTO é alias/re-export de outro.
- **Métodos:** o nome sai do nome do DTO — verbo na frente, sem `Dto`, `Web` nem a entidade da própria classe
  (`UsuarioSenhaAlterarDto` → `alterarSenha`). Português, sem abreviações (nunca `existeLogin`). Ver `CONVENTIONS.md`,
  "Métodos".
- **Variáveis:** nunca abreviadas.
- **Enums:** string enum, valor igual ao nome, SCREAMING_SNAKE_CASE, sempre em `shared/src/enums/`.
- **Zero primitivos** em assinaturas de service e repository — sempre DTO, mesmo com um
  único campo. O `id` de `@Param`/`@Query` é injetado no DTO pela controller.

---

## 6. Pacote Compartilhado (`shared/`)

Workspace npm `@contratados-rpg/shared`, importado por backend e frontend.

### 6.1 O que fica no shared

- **DTOs** — todas as interfaces de entrada e saída da API
- **Enums** — de coluna (papéis, tipos de ficha) e de conteúdo de jogo (classes, patentes…)
- **Interfaces genéricas** — `StandardResponse`, `PaginatedResult`
- **Validators** — constantes puras de validação (fonte única, sem class-validator)
- **Regras de jogo** (`motores/`) — ver §6.6

### 6.2 Importação

```typescript
import { FichaCriarDto }        from '@contratados-rpg/shared/dtos/ficha';
import { ClasseEnum }           from '@contratados-rpg/shared/enums';
import { StandardResponse }     from '@contratados-rpg/shared/interfaces';
import { calcularVida }         from '@contratados-rpg/shared/regras/agente';
```

### 6.3 O que NÃO fica no shared

- Decorators NestJS, componentes Angular, configurações de framework
- Models de banco de dados (backend only)
- Lógica de negócio **de aplicação** (permissões, orquestração, persistência)

### 6.6 Exceção sancionada — motores de regras do jogo (`motores/`)

A regra "lógica de negócio não fica no shared" tem **uma** exceção neste projeto:
`shared/src/motores/` — o motor de regras do jogo (fórmulas de vida, energia, limite de
energia, defesa, deslocamento, dano, inventário, percepção, DT, novo agente, patentes,
descanso, compras/modificações/amplificadores e, no M4, criação de ameaças).

**Racional:** é fonte única exigida pelos dois lados — o frontend calcula instantaneamente
(calculadora e preview de ficha, sem latência de rede) e o backend valida
autoritativamente o que é salvo. Mesmo racional dos validators de fonte única.

**Um motor por versão das regras (M12).** `motores/v4` guarda as contas da 4.1.x e continua sendo
importado como `@contratados-rpg/shared/regras/*`, um apelido no `exports` do pacote e no `paths` do
frontend. As contas da 5.0.0 entram em `motores/v5`, com listas e formatos próprios. Um motor não
importa nada do outro, e a V5 não usa `enums/` nem `dtos/` do shared; a regra de lint
`local/motores-separados` recusa.

**Quem escolhe o motor.** A API pede as contas da versão marcada na ficha ou na campanha ao seletor
`motores/motor.ts` (`@contratados-rpg/shared/motores/motor`). Código desconhecido é erro. Só a API usa o
seletor: cada site importa direto as contas da sua versão, e o lint recusa o contrário. O site informa a
versão dele no cabeçalho `X-Motor-Regras` (ausente = `V4`), e a API recusa alterar ficha de outra versão.
Acervo e lista de campanhas trazem só a versão do site que pediu. Além do seletor, só
`motores/trazer-ficha.ts` conhece os dois motores: ele copia uma ficha da 4.1.4 para a 5.0.0 (m14-02).
`motores/ler-ficha-antiga.ts` usa só a 4.1.4: escreve a ficha antiga em texto, na API, para o site novo mostrar (m14-03).

**Cada campanha só abre no site dela (m15-02).** O `CampanhaVersaoGuard` vale em toda rota `campanha/:id/…`, de
qualquer módulo: uma campanha 5.0.0 não existe para o site da 4.1.4 (404), e o membro de uma 4.1.4 recebe um conflito (409)
no site novo, que mostra o caminho até o outro.

**Quem alcança a 5.0.0 (m13-03).** Até o lançamento, só testers e admins, conferidos no banco a cada vez: no
pedido com cabeçalho `V5` (`AutorizacaoGuard`), na ficha (as duas permissões da `FichaService`) e no vínculo da
campanha (`CampanhaRepository.recuperarMembro`), o que inclui as salas do tempo real. Os tipos liberados moram
em `backend/src/core/motor/motor-acesso.ts`.

**Restrições invioláveis dos `motores/`:**
1. Somente **funções puras e dados tipados** — sem estado, sem I/O, sem Date.now/random
   fora de utilidades de rolagem explícitas
2. **Zero dependências** externas (nem class-validator, nem NestJS, nem Angular)
3. Toda fórmula tem **teste unitário** validado contra `docs/core/sistema-v4.1.5.md` /
   `docs/core/guia_de_mestre-v4.2.0.md`
4. Permissões e persistência **nunca** entram aqui — isso é service do backend

---

## 7. Arquitetura do Backend

### 7.1 Camadas — regras obrigatórias

**Controller — burra.** Só expõe endpoint, aplica guards/decorators e repassa. Sem if,
sem try/catch, sem lógica. Única microinteligência: montar o DTO
(`service.alterar({ id: id, nome: dto.nome }, usuarioAtivo)`), sem spread (`CONVENTIONS.md`, "Como o código é escrito").

**Service — inteligente.** Toda regra de negócio: validações, **verificação de permissões
(§14)**, orquestração de repositórios, chamada ao motor de regras para validar dados de
ficha, e **emissão dos eventos WebSocket após mutação bem-sucedida**. Lança
`BusinessException`, `ResourceNotFoundException` ou `UnauthorizedAccessException`.

**Repository — só SQL.** O repositório é um só, o genérico (§7.4); o `BaseRepository` ainda vai ser juntado nele.
Até lá, quem tem entidade declarada estende `GenericRepository`, e o resto, `BaseRepository`, com `executarConsulta<T>()` /
`executarComando()` / `executarSoftDelete(id)`. Sem lógica, sem if de validação.
Nunca recebe primitivo — sempre DTO (`alterar(dto: FichaInternoAlterarDto)`).

### 7.2 BaseRepository, StandardResponse e exceções

Idênticos ao padrão de referência do autor (ver `CONVENTIONS.md`):
`BaseRepository` com Knex raw + paginação + soft delete; `StandardResponse<T>`
(`sucesso`, `dados`, `mensagem`, `erros?`) montado pelo `response-format.interceptor`;
`global-exception.filter` padroniza erros; exceções carregam o mesmo formato.

### 7.3 Features sem dependência circular

Cada assunto é uma pasta em `features/`. Toda entidade é uma feature; nem toda feature é uma entidade (a
`impersonacao` usa o `usuario` e não tem entidade própria). Onde o texto diz "módulo", é o `*.module.ts` da feature.

Se um módulo usa outro, o outro não o usa de volta, nem por um terceiro, e `core/` não importa nada de
`features/`. Nenhum `forwardRef`. O teste `backend/src/dependencia-circular.spec.ts` confere as três coisas.
Quando dois módulos precisam um do outro:

- o que os dois usam muda para o módulo de que ambos já dependem (como `campanha/cena-visibilidade.ts`);
- quem só precisa **saber** que algo aconteceu se inscreve no `AvisosInternos` (§9).

### 7.4 Service e repositório genéricos

Listar, recuperar, criar, alterar, excluir e reativar ficam prontos em `backend/src/core/generics/`, e o que cada um faz está
no [`generics.md`](../backend/src/core/generics/generics.md). O teste ao lado confere se o código segue o texto. Hoje usam
ela o `usuario`, o `calendario-evento` e, só no repositório, o `ficha-acesso`. Os outros seguem o §7.1 até a vez deles, na
[spec](specs/active/api-generica.spec.md).

---

## 8. Arquitetura do Frontend

- **Standalone components** sempre; **Signals** para estado; **Reactive Forms** em todo
  formulário (sem `ngModel`, mesmo dentro de CVA); **lazy loading** via `loadComponent`.
- Interceptors: `auth-token` (JWT no header), `error-handler` (notificação de falhas), `loading`.
- Estilos: `.scss` sempre, Tailwind para utilitários, BEM em português para classes
  customizadas. Sem `style=""` inline, sem seletor de ID.
- **Calculadora** (`modules/calculadora/`): páginas públicas, 100% client-side, consumindo
  `shared/regras` diretamente — funcionam sem backend.
- **Identidade visual:** **definida** — tema "Terminal de Contenção" (dark-first, IBM Plex),
  com handoff completo em `docs/design/` (tokens, base, componentes, exemplos).
  **Leia `docs/design/DESIGN.md` antes de qualquer trabalho de UI**; estilos de componente
  consomem os tokens do tema (nunca hex solto): a referência é `docs/design/tema/_tokens.scss`, que o `frontend/`
  espelha em `frontend/src/styles/tema/`; o `frontend-v5/` tem os seus. A spec de M1 cobre
  a troca de tema em **runtime** (presets + color picker com trava de contraste), não a
  definição da identidade — essa já está feita.
- **Qualidade visual acima de velocidade:** toda criação ou alteração de UI exige escolher um
  componente análogo aprovado, mapear seus padrões além dos tokens e comparar a implementação na
  aplicação real. A skill `verify` é obrigatória em `1920×1080` e `360×800`, além dos cenários da
  spec. Build, testes, lint, tokens corretos, screenshot ou relato de subagente não substituem a
  inspeção pessoal do agente principal. Sem aplicação real observada, a tarefa visual fica aberta.

---

## 9. Tempo Real (WebSocket)

- **Broadcast-only.** Toda mutação entra por REST (guards + validação + motor de regras).
  O gateway **nunca** recebe escrita no v1. A service emite eventos após salvar.
- **Handshake autenticado:** JWT validado na conexão com o mesmo mecanismo do Passport.
- **Salas** — quem entra em cada uma, com `ficha:entrar`, `ficha-agente:entrar` ou `campanha:entrar` (e sai com o
  `:sair` de cada uma):
  - `ficha:<id>` (ficha 4.1.x) — exige a mesma permissão de visualização do REST (§14).
  - `ficha-agente:<id>` e `ficha-agente:<id>:leitura` (ficha 5.0.0) — a mesma permissão. Quem pode editar entra na
    primeira; quem só visualiza, na segunda, que recebe a revisão sem as partes privadas. Uma conexão fica numa só.
  - Quem perde a leitura de uma ficha (revogação, ou ocultação de ficha de jogador que suspende a concessão) recebe
    `ficha:acesso-revogado` e é retirado das salas dela **antes** de o documento alterado ser emitido.
  - `campanha:<id>` — mestre e jogadores. A sala mistura quem não lê a ficha: nenhum aviso de ficha nela identifica
    ficha oculta ou criatura/NPC. `ficha:criada` (resumo) só sai para ficha de jogador visível; entrada de ficha
    oculta/criatura, saída e mudança de visibilidade vão como invalidadores só com `campanhaId` e cada cliente refaz
    o GET no próprio recorte.
  - `campanha:<id>:espectador` (m8-02) — só `ESPECTADOR`, sala separada da de mestre/jogador. Recebe só o que é
    mandado expressamente a ela: nunca aviso de ficha, inventário, página do caderno ou gestão de membro.
  - `campanha:<id>:mestre` — só quem entrou como `MESTRE`, além da sala cheia. Recebe o que é exclusivo dele.
  - `campanha:<id>:usuario:<usuarioId>` — as conexões de um jogador ou do mestre, para o item "Só eu vejo" do quadro.
    O espectador nunca entra.
- **Avisos** — todo aviso que a API manda, e quem o recebe. "Mesa" é `campanha:<id>` mais
  `campanha:<id>:espectador`. Aviso novo entra aqui na mesma tarefa que o cria.

  | Aviso | Quem recebe |
  |---|---|
  | `ficha:alterada` | `ficha:<id>`, sem os campos privados |
  | `ficha:acesso-revogado` | as três salas da ficha |
  | `ficha-agente:mudou` | `ficha-agente:<id>` inteiro; `:leitura` sem o privado |
  | `ficha:criada`, `ficha:recortes-alterados`, `ficha:removida-da-campanha`, `ficha:visibilidade-alterada` | `campanha:<id>` |
  | `membro:entrou`, `campanha:membro-papel-alterado`, `campanha:estado-alterado`, `campanha:inventario-alterado` | `campanha:<id>` |
  | `campanha:acesso-alterado` | só as conexões da pessoa cujo papel mudou ou foi retirado |
  | `rolagem:registrada`, `rolagem:excluida` | pública: a mesa, com o recorte de cada pessoa; privada: o mestre; pública de ficha sem campanha: `ficha:<id>` |
  | `rolagem:recortes-alterados` | a mesa |
  | `encontro:alterado` | a mesa, com o recorte de cada pessoa |
  | `encontro:iniciativa-pedido` | `campanha:<id>` |
  | `cena:alterada` | cena `PLANEJADA`: o mestre; `ATIVA` ou `ENCERRADA`: a mesa |
  | `cena:documento-alterado` | a mesa e o mestre |
  | `documento:alterado`, `calendario:alterado` | o que a mesa vê ou via: a mesa; o que está oculto: o mestre |
  | `documento:organizacao-alterada` | a do mestre: o mestre; a dos jogadores: a mesa sem o mestre |
  | `documento:leitores` | o mestre |
  | `caderno-esquadrao:pagina-criada`, `caderno-esquadrao:alterado`, `caderno-esquadrao:pagina-excluida` | `campanha:<id>` |
  | `caderno-esquadrao:presenca` | os outros da mesma sala de quem mandou |
  | `quadro:lugar-alterado`, `quadro:item-alterado`, `quadro:fio-alterado`, `quadro:zona-alterada`, `quadro:categoria-alterada`, `quadro:removido` | conforme o quadro, abaixo |
  | `quadro:presenca` | a mesa; com a mão num item "Só eu vejo", o conteúdo só ao mestre |
  | `quadro:presenca-pedida` | `campanha:<id>` |
- **Presença de leitura da Biblioteca (m9-09):** o cliente envia `documento:leitura`
  (`{ campanhaId, documentoId | null }`). É presença efêmera, sem persistência nem REST, como a do
  Caderno, e não é a mutação que a proibição #25 veda. O `DocumentoGateway` só delega: a `DocumentoService`
  valida o vínculo e se o usuário pode ler o documento (senão conta como `null`), e a
  `DocumentoLeituraService` guarda o estado em memória por processo. O retrato completo
  `documento:leitores` vai **só** para `campanha:<id>:mestre`, nunca para a sala cheia nem para a
  do espectador. A presença é limpa na desconexão, em `campanha:sair`, na troca de papel ou
  revogação, e ao ocultar ou remover o documento.
- **Presença do quadro de investigação (quadro-06):** o cliente envia `quadro:presenca` (mão, item
  segurado, fio puxado, no quadro dos jogadores) e o gateway só retransmite, sem decodificar nem
  persistir, com `usuarioId` e papel do próprio servidor, no máximo 20 por segundo por conexão. Vai a
  `campanha:<id>` e `campanha:<id>:espectador`; com a mão num item "Só eu vejo", o conteúdo vai só a
  `campanha:<id>:mestre`, e aos demais um sinal sem mão (`presenca: null`, `privada`). Espectador não emite (só pede, `quadro:presenca-pedir`, que quem está
  presente responde). O quadro do mestre não tem presença. Queda, saída da campanha e troca de acesso
  anunciam a saída. É a mesma exceção efêmera à proibição #25 que a do Caderno.
- **Calendário (`calendario-campanha-mundo`):** `calendario:alterado` (`{ campanhaId }`) é um invalidador
  **sem dados**; o cliente refaz o `GET campanha/:id/calendario?inicio&fim` no próprio recorte. O público vai
  para `campanha:<id>` e `campanha:<id>:espectador`; mudança em acontecimento oculto (ou em anexo dele) vai só
  para `campanha:<id>:mestre`. Escrita só por REST. O calendário também refaz o GET ao ouvir
  `documento:alterado` e a exclusão de página do esquadrão, porque revelar/ocultar muda o que um anexo mostra.
  Mudar a privacidade de uma página ou excluir uma privada chama `CalendarioService.anunciarMudancaDePagina`, que só
  emite `calendario:alterado` se há anexo ativo da página (mesa inteira; só o mestre se o anexo é de acontecimento oculto).
- **Pastas da Biblioteca (`biblioteca-pastas`):** `documento:organizacao-alterada`
  (`{ campanhaId, organizacao }`) é dataless — avisa que a organização de um cargo mudou, e quem a
  recebe refaz o `GET campanha/:id/documento-organizacao`. A organização `MESTRE` vai só para
  `campanha:<id>:mestre`; a `JOGADOR`, para `campanha:<id>` e `campanha:<id>:espectador` **menos**
  `campanha:<id>:mestre` (a sala cheia contém o mestre, por isso o `except`): o mestre nunca recebe
  a mutação da organização dos jogadores. Ocultar um documento emite a da organização `JOGADOR`
  (o vínculo some); excluí-lo emite as duas.
- **Quadro de investigação (quadro-01):** eventos `quadro:lugar-alterado`, `quadro:item-alterado`,
  `quadro:fio-alterado`, `quadro:zona-alterada`, `quadro:categoria-alterada` e `quadro:removido`
  (só ids), todos com `campanhaId` e o cargo do quadro. O quadro do mestre vai só para
  `campanha:<id>:mestre`; o dos jogadores, para `campanha:<id>` e `campanha:<id>:espectador`.
  `quadro:item-alterado` leva nota ou página, e `quadro:removido` inclui `paginaIds`; criar, alterar,
  excluir e mudar a privacidade de uma página pelo Caderno também os emite (quadro-03). Item
  "Só eu vejo", e fio que o toca, vão só para `campanha:<id>:mestre` e para
  `campanha:<id>:usuario:<usuarioId>` — sala por usuário em que entram mestre e jogador, nunca o
  espectador, recalibrada junto com as de papel. Quem perde um item que virou privado recebe
  `quadro:removido` com os ids. A audiência é decidida pela `QuadroPropagacaoService`; o gateway só a
  traduz em salas. O cliente refaz o `GET` ao reconectar.
- **Permissões:** a service de ficha/campanha é o único árbitro — o gateway consulta a
  mesma verificação usada pelo REST. Proibido duplicar regra de permissão no gateway.
- **Um gateway por módulo, na mesma conexão:** o `CampanhaGateway` (`core/gateway`) confere o token, emite os eventos
  e não conhece módulo nenhum. A entrada em cada sala fica no gateway do módulo dono da permissão: `FichaGateway`,
  `CampanhaSalaGateway`, `DocumentoGateway` e `FichaAgenteGateway`.
- **Avisos internos:** quando um módulo precisa reagir ao que aconteceu em outro (a Iniciativa, à ficha que mudou; o
  feed, à ficha que ficou oculta; a leitura, à conexão que caiu), ele se inscreve no `AvisosInternos`. Quem avisa não
  sabe quem ouve, e nada disso sai para o cliente.
- **Resiliência:** cliente ressincroniza (refetch da ficha aberta) ao reconectar —
  necessário porque o Cloud Run escala a zero por padrão e derruba conexões.

---

## 10. Banco de Dados

### 10.1 BaseEntity — obrigatória em toda tabela

```sql
id            SERIAL      PRIMARY KEY,
created_date  TIMESTAMPTZ NOT NULL,
updated_date  TIMESTAMPTZ NOT NULL,
is_deleted    BOOLEAN     NOT NULL,
deleted_date  TIMESTAMPTZ
```

Sem DEFAULT — todos os valores fornecidos explicitamente no INSERT.

### 10.2 Regras SQL — todas obrigatórias

1. Todo SELECT inclui `WHERE [tabela].is_deleted = false`
2. Tabelas em snake_case português singular: `usuario`, `campanha`, `ficha`
3. Colunas de negócio em snake_case português; BaseEntity em inglês
4. Campos de data: `[contexto]_date` (inglês) ou `[contexto]_data` (português) —
   nunca `_at`, `_em`, `data_[contexto]`. Instante → `timestamptz`; calendário puro → `date`
5. Sem DEFAULT em nenhuma coluna. Única exceção: `identificador UUID DEFAULT gen_random_uuid()`, o GUID que o site
   da 5.0.0 mostra (migration 0055), porque o banco o preenche até para quem não conhece a coluna
6. Sem aliases abreviados
7. Parâmetros nomeados `:nome` com objeto — nunca `?`, nunca interpolação
8. INSERT sempre `INSERT INTO ... (...) SELECT :campo ... RETURNING ...` — nunca `VALUES`
9. Soft delete via `executarSoftDelete()` — nunca DELETE físico
10. Objetos genéricos de banco (functions/triggers de infra) em inglês
    (`fn_set_updated_date`); negócio em português

Os itens 7 e 8 não valem para o SQL que o repositório genérico (§7.4) monta pelo Knex (§16, proibições 3, 5 e 6).
11. Constraints/índices/triggers sempre nomeados explicitamente com prefixo:
    `pk_`, `fk_`, `uix_`, `ix_`, `chk_`, `trg_`, `fn_`
12. **Enums de coluna** são tabelas de referência `tipo_<tabela>_<complemento?>`
    (`codigo` + `descricao`), coluna INTEGER FK — nunca `VARCHAR + CHECK` nem ENUM nativo.
    O repositório traduz `codigo ↔ id` no SQL; DTOs/services/frontend só veem o `codigo`.
13. **Regra do jogo fica na API.** Tabela nova não leva CHECK, gatilho nem índice para conferir regra
    do jogo. Chaves, unicidade de identidade (login, convite, vínculo) e o gatilho de `updated_date`
    continuam. O que já existia em 29/12/2026 fica
14. **Filtro de tela tem índice.** Consulta que filtra ou ordena tabela que cresce usa um índice com as
    colunas do filtro e, depois, a da ordem. Conferir com `EXPLAIN ANALYZE` num banco cheio; índice sem
    ganho medido não entra, porque cada gravação o atualiza

### 10.3 Exceção de escopo — enums de conteúdo de jogo

A regra 10.2.12 vale para **colunas**. Enums que vivem **dentro do JSONB `ficha.dados`**
(`ClasseEnum`, `PatenteEnum`, categorias de item, portes, etc.) existem apenas como enums
TS no `shared/`, validados via `@IsEnum` na camada de DTO — **sem** tabela `tipo_*`.
Racional: não são colunas, são conteúdo de documento; a fonte da verdade deles é o
documento do sistema do jogo, não o banco.

### 10.4 JSONB — princípio do modelo de fichas

**Relacional para identidade, posse e permissão; JSONB para conteúdo de jogo.**
Campos de jogo (classe, nível, atributos…) **não** viram colunas — listagens usam
`dados->>'campo'`. A forma dos documentos é contrato tipado no shared
(`FichaJogadorDadosDto`, `FichaCriaturaDadosDto`) e está documentada no `SCHEMA.md`.

**Nada é exclusivamente calculado — todo derivado é snapshot na criação e persistido/editável
(revisto em `m3-10`).** O princípio original "nenhum derivado é persistido" foi **invertido**: **tudo
o que aparece na ficha existe no banco**. Na **criação**, `shared/regras` calcula os derivados uma vez
e eles são **gravados** no `dados` (bloco `derivados`: Vida/Energia máximas, Defesa/Esquiva/Bloqueio,
Deslocamento, Proficiência, Dano de Corpo/Furtivo, Percepção, Inventário máximo, Habilidades/turno,
DT de atributo, Patente…). A partir daí são **stored e editáveis** — o motor **não os recalcula**
sobre as edições (o mestre/jogador reflete eventos de campanha). Subir de nível **soma** o delta de
progressão aos máximos stored, não recalcula. O motor de regras passa a ser **gerador de valores
iniciais** (e ajuda de progressão), **não** trava do estado salvo. Valores stored ausentes (fichas
anteriores a `m3-10`) caem no derivado como fallback. Ver `m3-10`.

### 10.5 Paginação padrão

Query params: `pagina`, `itensPorPagina`, `ordenarPor`, `direcao`; DTOs de filtro de
listagem paginada expõem `allRows?: boolean` (inglês — conceito genérico) que omite
LIMIT/OFFSET mantendo a estrutura `PaginatedResult<T>`.

### 10.6 Configuração de ambiente (.env)

```env
# Banco de dados
DB_HOST=localhost
DB_PORT=5432
DB_NOME=contratados_rpg
DB_USUARIO=postgres
DB_SENHA=postgres

# JWT
JWT_SECRETO=troque-em-producao
JWT_EXPIRACAO=7d

# Aplicação
APP_PORTA=3100
APP_AMBIENTE=development
# Endereços dos sites, separados por espaço: CORS + origens permitidas do Socket.IO
APP_FRONTEND_ORIGEM=http://localhost:4300 http://localhost:4301
```

Backend lê tudo via `ConfigService` injetado — nunca `process.env` direto.

### 10.7 Migrations

Cada migration é um **arquivo `.sql` puro** em `backend/src/database/migrations/`, nomeado
`NNNN - Nome descritivo.sql` — prefixo inteiro sequencial de 4 dígitos (ordem de execução) +
`" - "` + frase legível em português com inicial maiúscula. O Knex continua orquestrando
`db:migrate`/`db:rollback` via um `Knex.MigrationSource` customizado (`sql-migration-source.ts`),
registrado em `knexfile.ts` (CLI) e `database.provider.ts` (runtime). A tabela de controle
continua sendo a `knex_migrations` interna do Knex.

O arquivo tem duas seções, cada marcador sozinho na linha: `-- UP` (obrigatória) e `-- DOWN`
(obrigatória, salvo justificativa em comentário no arquivo).

```sql
-- UP

CREATE TABLE exemplo_tabela (
  id            SERIAL      PRIMARY KEY,
  created_date  TIMESTAMPTZ NOT NULL,
  updated_date  TIMESTAMPTZ NOT NULL,
  is_deleted    BOOLEAN     NOT NULL,
  deleted_date  TIMESTAMPTZ,

  nome          VARCHAR(255) NOT NULL
);

CREATE TRIGGER trg_exemplo_tabela_updated_date
  BEFORE UPDATE ON exemplo_tabela
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_date();

-- DOWN

DROP TRIGGER IF EXISTS trg_exemplo_tabela_updated_date ON exemplo_tabela;
DROP TABLE IF EXISTS exemplo_tabela CASCADE;
```

**Transação automática via Knex — nunca escrita no `.sql`.** O Knex abre uma transação por
migration antes de invocar `up`/`down`; se qualquer instrução do bloco falhar, ele emite `ROLLBACK`
sozinho (tudo ou nada). Por isso o arquivo **nunca** contém `BEGIN`/`COMMIT`/`ROLLBACK` — um
`COMMIT` manual encerraria a transação que o Knex acredita estar aberta e quebraria a garantia.
Única exceção: instruções proibidas dentro de transação (ex.: `CREATE INDEX CONCURRENTLY`) sinalizam
com `-- NO TRANSACTION` logo após o marcador, e o `SqlMigrationSource` desabilita a transação só
naquela migration.

**Exceção de valores literais (só dentro de `migrations/`).** Como migration não recebe input de
usuário, os valores (nomes de tag, feriados, códigos de enum) são **literais SQL** escritos direto
no arquivo (`'Backend'`, `'#3b82f6'`, escapando `'` como `''`) — a única exceção à regra de
parâmetros nomeados (§10.2.7, Proibição #5). O runtime (repositórios) continua 100% `:nomeParametro`.
Todas as demais regras SQL (§10.2 / §16) valem sem afrouxamento.

---

## 11. Validações

**Camada 1 — estrutural:** as DTOs são interfaces, sem class-validator nem `ValidationPipe`. Onde a genérica (§7.4)
vale, o `validarEstrutura` (`backend/src/core/generics/structure.ts`) confere o formato, e um método específico que
grava começa por ele. Nas outras features não há conferência geral de formato: os ids do endereço passam pelo
`ParseIntPipe`, e a service confere o que precisa, com os validadores do `shared` e os motores de regras.

**Camada 2 — negócio (service):** regras que exigem banco ou domínio:
- Login duplicado → `BusinessException('Login já está em uso')`
- Sem permissão na ficha/campanha → `UnauthorizedAccessException()`
- **Maestria inválida** na ficha de jogador (atributo inexistente ou com menos de 6 pontos) →
  `BusinessException` (`m3-10`; segue `sistema-v4.1.5.md`).

> **Revisto em `m3-10`:** o backend **não trava mais faixas do estado salvo** da ficha de jogador —
> **cai** a coerência "HP atual ≤ máximo calculado" e "atributo/nível dentro do limite da classe":
> o usuário tem **liberdade total** para editar (o mestre reflete eventos de campanha). A Vida/Energia
> **atual pode exceder a máxima**; a máxima é **stored/editável** (§10.4). Permanecem: a validação
> **estrutural** (camada 1) e a regra de **Maestria** acima. (Stacks de modificação por patente nunca
> foram implementados — ver `CONTEXT`.)

**Formato de erro padronizado:** `{ sucesso: false, dados: null, mensagem, erros[] }`.

---

## 12. Autenticação e Autorização

- **JWT** com Passport.js — token gerado no login, válido por `JWT_EXPIRACAO`
- **Guard global** `JwtAuthGuard` via `APP_GUARD`
- **`@Public()`** — rotas sem autenticação: login, registro e healthcheck.
  As páginas da calculadora são client-side e não têm rota de API.
- **`@ActiveUser()`** — injeta o payload do JWT no parâmetro do método
- Senhas com bcrypt. Sem fluxo de recuperação por e-mail no v1 — reset manual.

---

## 13. Módulos do Sistema

| Módulo (backend) | Responsabilidade |
|---|---|
| `autenticacao` | Registro, login e geração de JWT |
| `usuario` | Perfil e troca de senha |
| `campanha` | CRUD de campanhas, convite por código, membros e papéis |
| `ficha` | CRUD de fichas (jogador/criatura/NPC), JSONB `dados`, concessões de visualização, validação via motor de regras, emissão de eventos WS |

| Módulo (frontend) | Responsabilidade |
|---|---|
| `calculadora` | 6 páginas públicas client-side: agente, dt, novo-agente, patente, descanso, compras |
| `campanha` | Gestão de campanhas, convites, membros |
| `ficha` | Fichas de jogador/criatura/NPC com cálculo automático via `shared/regras` |

---

## 14. Entidades e Regras de Negócio

> Todas as tabelas incluem BaseEntity. Schema SQL completo e comentado em `SCHEMA.md`.

```
usuario                     login UNIQUE, senha (hash bcrypt), nome

campanha                    nome, descricao, codigo_convite UNIQUE,
                             codigo_convite_espectador UNIQUE (m8-01), tipo_motor_id FK (m12-06)
campanha_membro             campanha_id FK, usuario_id FK, tipo_campanha_membro_papel_id FK
tipo_campanha_membro_papel  codigo: MESTRE | JOGADOR | ESPECTADOR — papel POR CAMPANHA, distinto
                             do papel GLOBAL da conta (tipo_usuario: NORMAL | ADMIN | TESTER, M6)

ficha                       campanha_id FK, usuario_id FK (dono), tipo_ficha_id FK,
                            tipo_motor_id FK (m12-06), nome, dados JSONB
tipo_ficha                  codigo: JOGADOR | CRIATURA | NPC
tipo_motor                  codigo: V4 (4.1.4) | V5 (5.0.0) — com quais regras o registro é calculado

usuario_ficha_acesso        ficha_id FK, usuario_id FK
                            └─ concessão de VISUALIZAÇÃO a outro membro da campanha
```

### Matriz de permissões (validada na service; vale para REST e WebSocket)

| Ação | Dono da ficha | Mestre da campanha | Outro membro (`JOGADOR`) | `ESPECTADOR` |
|---|---|---|---|---|
| Ver ficha | ✅ | ✅ | só com linha em `usuario_ficha_acesso` (suspensa se a ficha de jogador estiver oculta) | ❌ (sempre, mesmo com concessão) |
| Editar ficha | ✅ | ✅ | ❌ | ❌ |
| Criar ficha de jogador | ✅ (a própria) | ✅ | — | ❌ |
| Criar criatura/NPC | ❌ | ✅ | — | ❌ |
| Rolar/registrar rolagem | conforme acesso à ficha | ✅ | conforme acesso à ficha | ❌ (não tem ficha) |
| Ver rolagem pública da campanha | ✅ | ✅ | ✅ | ✅ |
| Ver rolagem privada | autor/mestre | ✅ | só se autor | ❌ |
| Caderno / inventário de esquadrão | — | ✅ | ✅ | ❌ |
| Quadro do mestre: ver e editar | — | ✅ | ❌ (404) | ❌ (404) |
| Quadro dos jogadores: ver | — | ✅ (só leitura, inclui privados) | ✅ (sem os privados dos outros) | ✅ (sem privados) |
| Quadro dos jogadores: editar | — | ❌ (403), exceto "Revelar no quadro" | ✅ | ❌ (403) |
| Gerenciar campanha (convite, membros, papel) | — | ✅ | ❌ | ❌ |

### Calendário do mundo (`calendario-campanha-mundo`)

| Ação | Mestre | `JOGADOR` | `ESPECTADOR` |
|---|---|---|---|
| Ver calendário, acontecimentos públicos e anexos | ✅ | ✅ | ✅ |
| Ver acontecimento `oculto` e os anexos dele (404 para os outros) | ✅ | ❌ | ❌ |
| Mudar o "hoje" do jogo | ✅ | ❌ | ❌ |
| Criar acontecimento / atrelar a um dia ou acontecimento visível | ✅ | ✅ | ❌ |
| Editar ou remover acontecimento e anexo | ✅ qualquer | só o próprio | ❌ |
| Ocultar ou revelar acontecimento | ✅ | ❌ | ❌ |

Datas são `AAAA-MM-DD` puras (`calendario_hoje_data`, `inicio_data`, `fim_data`, `anexo_data`). **O alvo de um
anexo nunca vaza:** se quem pede não pode abrir o documento (oculto) ou a página (`PRIVADA` alheia; `ESQUADRAO`
para o espectador), o anexo vem `bloqueado`, sem título nem id do alvo. Alvo apagado some.

### Regras fundamentais

- **Quadro de investigação** (quadro-01; guarda-chuva `quadro-investigacao-campanha`): dois quadros
  por campanha, escolhidos pelo papel, nunca pelo cliente. O que não se pode ver responde 404; o que
  se vê e não se altera, 403. Item privado ("Só eu vejo": nota marcada ou página `PRIVADA` no quadro
  dos jogadores) é do autor e do mestre. Conteúdo de nota: a do mestre, só ele; a de jogador, o autor
  ou qualquer jogador quando compartilhada; só o autor muda o "Só eu vejo"; o mestre não altera nota
  de jogador, mesmo levada ao quadro dele. Documento no quadro dos jogadores só revelado: ocultar o
  esconde sem apagar o lugar, excluir apaga lugares e fios. **O espectador lê as páginas
  compartilhadas do esquadrão por este quadro** (decisão do autor, 2026-11-29); as rotas do Caderno
  continuam negando-o.
- **Revelar no quadro** (quadro-08): única escrita do mestre no quadro dos jogadores. Numa operação
  da service, revela o documento e o prende num espaço livre da região ocupada ou na zona
  "Do mestre". O lugar é dos jogadores (movem e tiram) e leva o selo "Do mestre".
- **Linha do tempo** (quadro-09): "Quando" e a faixa são do lugar; grava quem edita o quadro.
  Não há detecção de contradição.
- **Página como item** (quadro-03): privada de quem é mestre mora no quadro do mestre; as demais,
  no dos jogadores. Nasce com lugar; tirada do quadro onde mora, fica **solta** e continua no
  Caderno. **"Só eu vejo":** qualquer jogador privatiza uma página do esquadrão e vira o autor; só o
  autor a compartilha de volta (a autoria se perde); a do mestre não se compartilha. O mestre
  escreve nas páginas do esquadrão só pelo Caderno; pelo quadro dos jogadores, lê.
- **Fio de trecho** (quadro-04): o fio pode sair de um trecho de página e guarda o texto citado, que
  segue a audiência do fio. O servidor recusa citação que não está na página; ao compartilhar uma
  privada, apaga a citação que já não está escrita nela.
- **Fio de ponto** (quadro-05): numa foto, o fio pode sair de um ponto marcado na imagem. O ponto é
  do fio, não da foto, e segue a audiência dele: o do quadro do mestre não chega aos jogadores.
- Criatura e NPC usam o **mesmo mecanismo** de ficha: dono = mestre; invisíveis aos
  jogadores por padrão; reveláveis via `usuario_ficha_acesso`. Sem caso especial.
- **Ocultação prevalece sobre concessão** (fix-ficha-oculta-concessao-e-leitura): uma ficha de
  `JOGADOR` vinculada a campanha e marcada `oculta` some para todo terceiro — listagem, leitura
  direta, prévia do mestre, histórico, agregados da lista de campanhas e sala `ficha:<id>` —
  mesmo que ele tenha concessão. A concessão **não é apagada**: fica gravada e suspensa, volta a
  valer sozinha quando a ficha é exibida de novo, e uma concessão feita durante a ocultação só
  passa a valer depois dela. Dono e mestre mantêm leitura e gestão. Não se aplica a criatura/NPC
  (nelas a concessão é a própria revelação) nem a ficha solta, sem campanha.
- **Novo Agente usa o conjunto visível de quem consulta:** quantidade e médias consideram
  somente fichas de jogador retornadas pela listagem autorizada da campanha. Dono inclui
  sua própria oculta; mestre inclui todas; terceiro não inclui concessão suspensa. Criatura
  e NPC ficam fora; espectador não consulta esse agregado. Conjunto visível vazio usa o
  tratamento de primeiro agente. Reduções e arredondamentos do livro permanecem iguais.
- **Rolagem pública de agente oculto preserva o resultado:** a autorização atual recorta a
  identidade estruturada da ficha também no histórico anterior, nas projeções e nos eventos.
  Terceiros recebem `fichaId`, vínculo de combatente, nome e cor nulos, com origem reservada;
  dono e mestre conservam o recorte autorizado. Autoria da conta, resultado, fórmula e rótulo
  livres permanecem públicos. A exclusão segue o mesmo recorte de identidade. Ocultar/exibir
  invalida os feeds por evento contendo somente `campanhaId`, inclusive para espectadores;
  reconexão e respostas em voo não podem restaurar o recorte anterior.
- **No encontro, o agente oculto some do recorte de terceiros** (fix-ficha-oculta-identidade-encontro):
  jogador sem acesso, espectador e prévias sem dono não recebem o combatente, seus slots na ordem
  nem seus eventos de log, e a contagem de combatentes da listagem não o inclui. Durante o turno
  dele, a vez aparece no próximo combatente visível da rodada (no último visível, se ele fecha a
  rodada); a ordem real conduzida pelo mestre não muda. Criatura/NPC não revelada continua na
  ordem com nome e sem números.
- Jogador entra na campanha informando `codigo_convite`; entra com papel `JOGADOR`. Desde o m8-01/
  m8-02, o mesmo campo (`codigoConvite`) aceita também `codigo_convite_espectador` — o servidor
  resolve qual dos dois bateu e concede `JOGADOR` ou `ESPECTADOR` (o cliente nunca escolhe o papel).
  O mestre pode regenerar cada código independentemente (invalida só o correspondente) e alterar
  explicitamente o papel de um membro entre `JOGADOR`/`ESPECTADOR` — nunca a si mesmo, nunca o
  único mestre; promover um espectador a mestre exige primeiro torná-lo `JOGADOR`.
  `ESPECTADOR` nunca obtém ficha, nunca rola e nunca vê dado de gestão (código, membros), mesmo por
  rota direta ou concessão em `usuario_ficha_acesso`. A projeção dedicada entrega identidade
  segura, rolagens `PUBLICA`, agentes não ocultos e a cena ativa redigida. Na Investigação ativa,
  lista e recupera somente documentos revelados vinculados àquela cena. A prévia do mestre usa
  o mesmo recorte, inclusive na recuperação direta de documentos; abertura é voluntária e não
  acompanha o foco do mestre. A sala `campanha:<id>:espectador` é separada da sala de mestre/jogador
  e recebe somente eventos explicitamente encaminhados, nunca conteúdo privado ou gestão.
  `campanha:acesso-alterado` contém apenas `campanhaId` e é enviado diretamente às conexões do
  usuário afetado após recalibrar suas salas, inclusive na remoção; invalida a leitura em curso.
- **Biblioteca em pastas** (`biblioteca-pastas`): a Biblioteca tem **duas organizações independentes
  por campanha, uma por cargo**. A do **mestre** só ele vê e edita. A dos **jogadores** é uma só,
  compartilhada por jogadores e espectadores: jogadores a editam (o que um cria, renomeia ou move
  aparece para todos) e o espectador só a vê. O cargo do usuário na campanha escolhe a organização —
  nenhuma rota recebe a organização do cliente — e a do outro cargo não existe para ele: pasta de
  outra organização responde 404, como um id inexistente; escrita do espectador é 403. Os
  documentos continuam sendo um conjunto só (a revelação segue com o mestre); o que muda por cargo
  é **em que pasta** cada um aparece. Documento sem vínculo está na raiz; documento novo,
  importado ou recém-revelado nasce na raiz. Pastas aninham até 5 níveis. Excluir uma pasta (com
  subpastas e documentos) devolve tudo à raiz da mesma organização — nunca é bloqueado e qualquer
  jogador pode, sem confirmação. Na organização dos jogadores só entra documento revelado; ocultar
  ou excluir o documento limpa o vínculo (sem vazar título) e ele volta à raiz ao ser revelado.
  Ordem: pastas por `ordem` entre irmãs; documento numa pasta, pela `ordem` do vínculo; na raiz,
  a ordem manual do mestre (`documento.ordem`) na organização `MESTRE` e a **ordem de criação**
  na dos jogadores — a ordem do mestre não vaza para a mesa. Edição simultânea: vence a última
  gravação, sem estado corrompido.
- Uma campanha tem exatamente **um** mestre no v1 — inicialmente o criador, mas o papel é
  **transferível** pelo mestre atual a outro membro (o alvo vira `MESTRE` e o mestre atual é
  rebaixado a `JOGADOR`, **atomicamente**; a invariante de exatamente um mestre se mantém).
  O mestre também **remove** jogadores da campanha, mas não pode remover a si mesmo (deixaria
  a campanha sem mestre — transfere o papel ou exclui a campanha). Pelo mesmo motivo, quem é
  mestre de campanha ativa **não exclui a própria conta**: a recusa diz quais são as campanhas, e a
  pessoa exclui cada uma ou transfere o mestre. Nada disso acontece sozinho.
- Toda mutação de ficha é validada contra o motor de regras antes de persistir.
- Soft delete em tudo; nunca DELETE físico.

---

## 15. Milestones

| # | Milestone | Conteúdo | Status |
|---|---|---|---|
| M0 | Fundação | Workspaces, docs, Docker, core/, pipelines, health e2e | backlog |
| M1 | Calculadora | Paridade funcional com o site antigo; regras extraídas p/ `shared/regras` | backlog |
| M2 | Auth + Campanhas | Contas, login JWT, campanhas, convite, papéis | backlog |
| M3 | Ficha de Jogador | CRUD + cálculo automático + permissões + tempo real | backlog |
| M4 | Ficha de Criatura/NPC | Ferramenta do mestre conforme guia de criação de ameaças | backlog |
| M5 | Guia de Missão | Assistente de criação de missão | backlog |
| M6 | Gestão de Usuários & Papéis | Tipo global (NORMAL/ADMIN/TESTER), autorização, gestão do admin, acesso limitado a testers e impersonação administrativa auditável | backlog |

Specs em `docs/specs/backlog/`. Milestones são quebrados em tasks numeradas antes da
implementação. M2+ recebem design detalhado quando chegar a vez.

### Fora de escopo / decisões adiadas

- **Transcrição integrada abandonada em 2026-10-17 e removida em 2026-12-29** — o autor usa outra
  ferramenta. Código, contratos e tabelas saíram na `m15-13-transcricao`; ficam só as specs, como histórico.
- **Troca de tema em runtime** — presets + color picker com trava de contraste são M1; a
  identidade visual em si já está **definida** em `docs/design/` (tema "Terminal de Contenção")
- **Escrita via WebSocket** — v1 é broadcast-only
- **Histórico/versão de ficha** — soft delete + `updated_date` bastam no v1
- **Recuperação de senha por e-mail** — reset manual; sem infra de e-mail
- **Multi-tenant público** — o design isola por campanha, mas onboarding público não é objetivo
- **Rolagem de dados / iniciativa / combate assistido** — candidatos a M6+

---

## 16. Proibições Absolutas

Inegociáveis independente do contexto:

| # | Proibição |
|---|---|
| 1 | **Nunca abreviar** nomes de variáveis, métodos, parâmetros, classes ou arquivos |
| 2 | **Nunca colocar lógica de negócio** na controller — apenas repasse para service |
| 3 | **Nunca usar ORM** — SQL bruto via `knex.raw()`. Só o repositório genérico (§7.4) monta consulta pelo Knex, e as proibições 5 e 6 não valem para o SQL que ele monta |
| 4 | **Nunca omitir** `is_deleted = false` em qualquer SELECT |
| 5 | **Nunca usar `?` posicional** em SQL — sempre parâmetros nomeados `:nome` |
| 6 | **Nunca usar `VALUES`** em INSERT — sempre `INSERT INTO ... SELECT :campo RETURNING` |
| 7 | **Nunca usar DEFAULT** em colunas SQL |
| 8 | **Nunca abreviar aliases** em SQL |
| 9 | **Nunca nomear campo de data fora do padrão** `[contexto]_date` / `[contexto]_data` |
| 10 | **Nunca usar** `process.env` diretamente — sempre `ConfigService` |
| 11 | **Nunca escrever** conceito de negócio em inglês |
| 12 | **Nunca escrever** conceito genérico/arquitetural em português |
| 13 | **Nunca extrapolar** o escopo da task sendo implementada |
| 14 | **Nunca fazer** DELETE físico — sempre soft delete via `executarSoftDelete()` |
| 15 | **Nunca escrever** código sem JSDoc nos métodos públicos de service e repository |
| 16 | **Nunca criar** componente Angular com NgModule — sempre standalone |
| 17 | **Nunca usar** `.css` — todo arquivo de estilo é `.scss` |
| 18 | **Nunca usar** `style=""` inline nem seletor de ID em SCSS |
| 19 | **Nunca passar primitivos** em service/repository — sempre DTO; o id de `@Param`/`@Query` entra no DTO pela controller |
| 20 | **Nunca nomear métodos `existe*`** — usar `validar*` |
| 21 | **Nunca criar DTO** como alias/re-export/subclasse de DTO de negócio — herança só de core (`PaginatedResult`) |
| 22 | **Nunca usar `atualizar`** — sempre `alterar` |
| 23 | **Nunca colocar em repositório A** query de responsabilidade do módulo B |
| 24 | **Nunca representar enum de coluna** como `VARCHAR + CHECK` ou ENUM nativo — tabela `tipo_*` (exceção: enums de conteúdo de jogo dentro do JSONB — §10.3) |
| 25 | **Nunca aceitar mutação via WebSocket** — escrita entra só por REST; gateway é broadcast-only |
| 26 | **Nunca colocar I/O, estado ou dependências** em `shared/src/motores/` — só funções puras e dados tipados |
| 27 | **Nunca alterar fórmula de jogo** sem consultar `docs/core/sistema-v4.1.5.md` / `docs/core/guia_de_mestre-v4.2.0.md` e atualizar os testes — o documento vence o código |
| 28 | **Nunca duplicar regra de permissão** — a service do módulo dono é o único árbitro; REST e WS consomem a mesma verificação |
| 29 | **Nunca hardcodar** cor, fonte ou raio em SCSS/template — todo estilo consome os tokens do tema do site (`frontend/src/styles/tema/`, espelho de `docs/design/tema/`; no `frontend-v5/`, `src/styles/tema/`) (`var(--surface)`, `var(--accent)`, `var(--font-mono)`…); leia `docs/design/DESIGN.md` antes de qualquer UI |
| 30 | **Nunca usar o atributo `title` nativo do HTML** para tooltip — sempre a diretiva `appTooltip` (`frontend/src/app/shared/tooltip/tooltip.directive.ts`), que já resolve hover/toque/teclado e usa os tokens do tema |
| 31 | **Nunca declarar UI pronta sem verificação visual ao vivo** — comparar pessoalmente com um componente análogo aprovado em `1920×1080` e `360×800` (mais os cenários da spec) usando `verify`; build, testes, tokens, pressa ou relato de subagente não substituem esse gate |
| 32 | **Nunca copiar bloco BEM de um primitivo** em `frontend/src/app/shared/ui/` — consumir o componente/diretiva canônico; o consumidor define apenas tamanho e layout locais |
