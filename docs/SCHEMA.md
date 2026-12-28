# SCHEMA.md — contratados-rpg

> Schema SQL **alvo** do sistema. As tabelas são criadas por migrations Knex ao longo dos
> milestones (M2 cria usuario/campanha; M3 cria ficha; etc.). Este documento é a referência
> canônica da forma — mantê-lo sincronizado com as migrations é obrigatório.
>
> Regras gerais: BaseEntity em toda tabela, sem DEFAULT, soft delete, constraints sempre
> nomeadas (`pk_`, `fk_`, `uix_`, `ix_`, `chk_`, `trg_`, `fn_`). Ver SYSTEM.SPEC §10.

---

## Infraestrutura de BaseEntity

```sql
-- Function/trigger genéricos de infraestrutura → inglês
CREATE FUNCTION fn_set_updated_date() RETURNS trigger AS $$
BEGIN
  NEW.updated_date := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Cada tabela recebe: CREATE TRIGGER trg_<tabela>_updated_date BEFORE UPDATE ...
```

Campos de BaseEntity em toda tabela:

```sql
id            SERIAL      PRIMARY KEY,       -- CONSTRAINT pk_<tabela>
created_date  TIMESTAMPTZ NOT NULL,
updated_date  TIMESTAMPTZ NOT NULL,
is_deleted    BOOLEAN     NOT NULL,
deleted_date  TIMESTAMPTZ
```

---

## Tabelas de Referência (Enums de coluna)

Criadas com seed na mesma migration. BaseEntity + `codigo` + `descricao`.

```sql
CREATE TABLE tipo_campanha_membro_papel (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- MESTRE | JOGADOR | ESPECTADOR (m8-01)
  descricao VARCHAR NOT NULL
);
-- uix_tipo_campanha_membro_papel_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false
```

> **Papel por campanha × papel global:** esta tabela é o papel de um membro **numa campanha**
> específica (`campanha_membro.tipo_campanha_membro_papel_id`). É independente do papel
> **global** da conta (`tipo_usuario`: `NORMAL`/`ADMIN`/`TESTER`, M6), que vale em qualquer
> campanha e não tem relação com `MESTRE`/`JOGADOR`/`ESPECTADOR`.

### tipo_usuario (M6)

```sql
CREATE TABLE tipo_usuario (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- NORMAL | ADMIN | TESTER
  descricao VARCHAR NOT NULL
);
-- uix_tipo_usuario_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false
```

```sql
CREATE TABLE tipo_ficha (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- JOGADOR | CRIATURA | NPC
  descricao VARCHAR NOT NULL
);
-- uix_tipo_ficha_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE tipo_rolagem_visibilidade (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- PUBLICA | PRIVADA
  descricao VARCHAR NOT NULL
);
-- uix_tipo_rolagem_visibilidade_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE tipo_encontro_status (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- MONTAGEM | ATIVO | ENCERRADO
  descricao VARCHAR NOT NULL
);
-- uix_tipo_encontro_status_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE tipo_cena (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- COMBATE | INVESTIGACAO | FURTIVA | PERSEGUICAO | RESISTENCIA
  descricao VARCHAR NOT NULL
);
-- uix_tipo_cena_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE tipo_cena_status (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- PLANEJADA | ATIVA | ENCERRADA
  descricao VARCHAR NOT NULL
);
-- uix_tipo_cena_status_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE tipo_documento (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- TEXTO | IMAGEM (m9-01)
  descricao VARCHAR NOT NULL
);
-- uix_tipo_documento_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE tipo_calendario_anexo (
  -- BaseEntity...
  codigo    VARCHAR(20) NOT NULL,   -- DOCUMENTO | PAGINA_CADERNO (migration 0047)
  descricao VARCHAR(80) NOT NULL
);
-- uix_tipo_calendario_anexo_codigo_ativo: UNIQUE (codigo, is_deleted)

CREATE TABLE tipo_motor (
  -- BaseEntity...
  codigo    VARCHAR NOT NULL,   -- V4 (regras 4.1.4) | V5 (regras 5.0.0) (migration 0048)
  descricao VARCHAR NOT NULL
);
-- uix_tipo_motor_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false
```

Enums TS espelhos: `TipoCampanhaMembroPapelEnum`, `TipoUsuarioEnum`, `TipoFichaEnum`, `RolagemVisibilidadeEnum`,
`EncontroStatusEnum`, `CenaTipoEnum`, `CenaStatusEnum`, `TipoDocumentoEnum`, `TipoCalendarioAnexoEnum`,
`TipoMotorEnum` (em `shared/src/enums/`). `RolagemVisibilidadeEnum` é coluna relacional de `rolagem` (não vive no
JSONB) — a exceção do §10.3 abaixo não se aplica a ela, segue a regra geral §10.2.12.

> **Enums de conteúdo de jogo** (`ClasseEnum`, `PatenteEnum`, categorias de item, portes…)
> vivem dentro do JSONB `ficha.dados` e **não** têm tabela `tipo_*` (SYSTEM.SPEC §10.3).

---

## usuario (M2; tipo e controle de sessão no M6)

```sql
CREATE TABLE usuario (
  -- BaseEntity...
  login            VARCHAR NOT NULL,
  senha            VARCHAR NOT NULL,   -- hash bcrypt
  nome             VARCHAR NOT NULL,
  tipo_usuario_id  INTEGER NOT NULL,   -- fk_usuario_tipo_usuario
  token_versao     INTEGER NOT NULL    -- começa em 1; permite invalidar tokens emitidos
);
-- uix_usuario_login_ativo: UNIQUE (login) WHERE is_deleted = false
-- Seed da conta inicial do autor ('senhor.contratados') criado na migration (senha como hash bcrypt).
```

## usuario_impersonacao (M6)

Auditoria append-only de uma troca administrativa de identidade. A linha só nasce depois que
origem e alvo foram validados; não contém token, senha ou hash.

```sql
CREATE TABLE usuario_impersonacao (
  -- BaseEntity...
  admin_origem_id   INTEGER NOT NULL,      -- fk_usuario_impersonacao_admin_origem
  usuario_alvo_id   INTEGER NOT NULL,      -- fk_usuario_impersonacao_usuario_alvo
  impersonacao_data TIMESTAMPTZ NOT NULL
);
-- ix_usuario_impersonacao_admin_origem: INDEX (admin_origem_id)
-- ix_usuario_impersonacao_usuario_alvo: INDEX (usuario_alvo_id)
```

## usuario_passagem (M13)

Código de uso único que abre o outro site com a mesma conta (m13-04). Guarda só o resumo do código. Vale
1 minuto, uma vez, e só enquanto a conta existir com o mesmo `token_versao` do pedido.

```sql
CREATE TABLE usuario_passagem (
  -- BaseEntity...
  usuario_id     INTEGER NOT NULL,      -- fk_usuario_passagem_usuario
  token_versao   INTEGER NOT NULL,      -- o da conta na hora do pedido
  codigo_hash    VARCHAR NOT NULL,      -- SHA-256 em hexadecimal
  expiracao_data TIMESTAMPTZ NOT NULL,
  consumo_data   TIMESTAMPTZ
);
-- uix_usuario_passagem_codigo_hash: UNIQUE (codigo_hash)
-- ix_usuario_passagem_usuario: INDEX (usuario_id)
```

## campanha (M2; convite de espectador no M8)

```sql
CREATE TABLE campanha (
  -- BaseEntity...
  nome                        VARCHAR NOT NULL,
  descricao                   TEXT,
  codigo_convite              VARCHAR NOT NULL,   -- entra como JOGADOR; regenerável pelo mestre
  codigo_convite_espectador   VARCHAR NOT NULL,   -- entra como ESPECTADOR (m8-01); idem, independente
  tipo_motor_id               INTEGER             -- fk_campanha_tipo_motor (m12-06, ver nota abaixo)
);
-- uix_campanha_codigo_convite_ativo: UNIQUE (codigo_convite) WHERE is_deleted = false
-- uix_campanha_codigo_convite_espectador_ativo: UNIQUE (codigo_convite_espectador) WHERE is_deleted = false
```

**`tipo_motor_id`, em `campanha` e em `ficha` (m12-06).** Diz com quais regras o registro é calculado.
Aceita vazio só até a m12-08, porque a API anterior ainda cria registros enquanto a nova sobe. Vazio
**vale `V4`**, e quem resolve é o SQL do repositório (`colunaMotor`, em `backend/src/core/motor/`): fora
dele a marca é sempre o código, no campo `motor`.

## campanha_membro (M2)

```sql
CREATE TABLE campanha_membro (
  -- BaseEntity...
  campanha_id                    INTEGER NOT NULL,  -- fk_campanha_membro_campanha
  usuario_id                     INTEGER NOT NULL,  -- fk_campanha_membro_usuario
  tipo_campanha_membro_papel_id  INTEGER NOT NULL   -- fk_campanha_membro_tipo_campanha_membro_papel
);
-- uix_campanha_membro_campanha_usuario_ativo: UNIQUE (campanha_id, usuario_id) WHERE is_deleted = false
-- ix_campanha_membro_usuario: (usuario_id)
```

Regras: uma campanha tem exatamente um membro `MESTRE` no v1 (inicialmente o criador; o papel
é transferível pelo mestre atual — §14); jogador entra via `codigo_convite` com papel `JOGADOR`.
Desde o m8-01, a campanha também tem `codigo_convite_espectador`, independente do de jogador, para
entrar com papel `ESPECTADOR` — o endpoint que aceita esse código e o efeito de permissão do papel
são tasks seguintes do módulo `m8-espectadores-campanha` (m8-01 só prepara banco e contratos).

## ficha (M3 jogador; M4 criatura/NPC)

```sql
CREATE TABLE ficha (
  -- BaseEntity...
  campanha_id    INTEGER,            -- fk_ficha_campanha (nullable — m3-28, ver nota abaixo)
  usuario_id     INTEGER NOT NULL,   -- fk_ficha_usuario (dono; mestre para CRIATURA/NPC)
  tipo_ficha_id  INTEGER NOT NULL,   -- fk_ficha_tipo_ficha
  tipo_motor_id  INTEGER,            -- fk_ficha_tipo_motor (m12-06, ver nota em campanha)
  nome           VARCHAR NOT NULL,
  dados          JSONB   NOT NULL,   -- conteúdo de jogo — forma abaixo
  revisao        INTEGER,            -- só na 5.0.0 (m13-05): sobe a cada gravação; NULL = 0
  ficha_origem_id INTEGER            -- fk_ficha_ficha_origem: só na cópia de uma ficha da 4.1.4
);
-- ix_ficha_campanha: (campanha_id)
-- ix_ficha_usuario:  (usuario_id)
-- uix_ficha_origem_ativa: UNIQUE (ficha_origem_id) WHERE is_deleted = false AND ficha_origem_id IS NOT NULL
```

**`ficha_origem_id` (m14-02, migration `0051`).** A ficha da 4.1.4 de onde uma cópia 5.0.0 foi trazida. O dia é o
`created_date` da cópia. A cópia não tem campanha, e o mestre da campanha em que a original está agora a vê e edita
como o dono. A original não recebe marca nenhuma.

**`campanha_id` nullable (m3-28 — acervo).** A ficha deixou de ser filha obrigatória da
campanha: `NULL` = ficha **solta** no acervo do dono (`/fichas`), visível/editável só pelo
dono (mais concessões explícitas em `usuario_ficha_acesso`, que continuam ficha-scoped, não
campanha-scoped). Cardinalidade **1:N** — no máximo **uma** campanha por vez; atribuir
(`PUT /ficha/:id/campanha`) **move**, nunca soma. As rotas campanha-scoped
(`/painel/:campanhaId/ficha/*`) continuam existindo em paralelo até a m3-26 aposentá-las —
dívida de rota assumida na m3-28, não no componente (`FichaVisualizar` é o mesmo nas duas
rotas, resolvendo `campanhaId` do payload quando a URL não o traz).

## ficha_mudanca (M13)

Cada gravação de uma ficha 5.0.0 (migration `0050`, m13-05). Dá a ordem das mudanças, impede que o mesmo envio valha
duas vezes e leva a ficha de volta a qualquer ponto. Nada é apagado: voltar atrás é uma linha nova.

```sql
CREATE TABLE ficha_mudanca (
  -- BaseEntity...
  ficha_id           INTEGER NOT NULL,   -- fk_ficha_mudanca_ficha
  usuario_id         INTEGER NOT NULL,   -- fk_ficha_mudanca_usuario (quem mudou)
  codigo             VARCHAR NOT NULL,   -- criado na tela, um por envio
  revisao            INTEGER NOT NULL,   -- a da ficha depois desta gravação
  revisao_base       INTEGER NOT NULL,   -- a que a tela de quem mudou tinha
  revisao_restaurada INTEGER,            -- preenchida quando a gravação foi uma volta
  mudancas           JSONB   NOT NULL,   -- MudancaDto[]
  mudancas_desfazer  JSONB   NOT NULL    -- MudancaDto[] que levam ao ponto anterior
);
-- uix_ficha_mudanca_revisao: UNIQUE (ficha_id, revisao)
-- uix_ficha_mudanca_codigo:  UNIQUE (ficha_id, codigo)
```

## usuario_ficha_acesso (M3)

Concessão de **visualização** de uma ficha a outro membro da campanha.
Dono e mestre não precisam de linha (permissão implícita por papel/posse). Numa ficha de
`JOGADOR` com `ficha.oculta = true`, a linha continua ativa mas **sem efeito** até a ficha ser
exibida de novo — ocultar nunca faz soft delete da concessão (SYSTEM.SPEC §14).

```sql
CREATE TABLE usuario_ficha_acesso (
  -- BaseEntity...
  ficha_id    INTEGER NOT NULL,   -- fk_usuario_ficha_acesso_ficha
  usuario_id  INTEGER NOT NULL    -- fk_usuario_ficha_acesso_usuario
);
-- uix_usuario_ficha_acesso_ficha_usuario_ativo: UNIQUE (ficha_id, usuario_id) WHERE is_deleted = false
```

## pagina_caderno (cadernos de campanha)

Uma linha representa uma página. O caderno não possui tabela própria: é o agrupamento lógico das
páginas ativas por `(campanha_id, usuario_autor_id)`. O tipo (`tipo_pagina_caderno`: `PRIVADA` ou
`ESQUADRAO`, migration 0026) separa a página pessoal da colaborativa. Na `PRIVADA`, o autor precisa
ser membro ativo da campanha para a página aparecer; remover o membro preserva os dados, mas os
exclui de listagens e buscas. A `ESQUADRAO` não tem autor e guarda o estado Yjs.

Desde a `quadro-03`, cada página é também um item do quadro (`quadro_lugar.pagina_caderno_id`).
A migration `0044` prendeu as existentes numa zona "Do Caderno". "Só eu vejo" troca o tipo: ao
privar, `usuario_autor_id` passa a ser quem pediu e o estado Yjs sai; ao compartilhar, o autor sai e
o estado é montado a partir do que o cliente envia.

```sql
CREATE TABLE pagina_caderno (
  -- BaseEntity...
  campanha_id        INTEGER      NOT NULL, -- fk_pagina_caderno_campanha
  tipo_pagina_caderno_id INTEGER  NOT NULL, -- fk_pagina_caderno_tipo
  usuario_autor_id   INTEGER,               -- fk_pagina_caderno_usuario_autor (null = esquadrão)
  titulo             VARCHAR(120) NOT NULL,
  conteudo_markdown  TEXT         NOT NULL,
  estado_colaborativo BYTEA,                -- estado Yjs (só esquadrão)
  busca              TSVECTOR     NOT NULL
);
-- chk_pagina_caderno_autoria_estado: autor sem estado, ou estado sem autor

-- ix_pagina_caderno_campanha_autor: (campanha_id, usuario_autor_id)
-- ix_pagina_caderno_busca: GIN (busca)
```

`fn_pagina_caderno_busca` mantém o vetor com `titulo` em peso A e `conteudo_markdown` em peso B.
A configuração `contratados_portugues` encadeia `unaccent` e `portuguese_stem`, permitindo que uma
consulta sem acento encontre texto acentuado. As anotações existentes em `ficha.dados.anotacoes`
permanecem no JSONB e usam o índice parcial de expressão `ix_ficha_anotacoes_busca`, que combina o
nome da ficha em peso A com as anotações em peso B.

## Quadro de investigação (quadro-01 — migration 0042)

Dois quadros por campanha, distinguidos por `tipo_quadro` (`MESTRE`, `JOGADOR`). Demais tabelas de
referência: `tipo_quadro_item` (`NOTA`, `DOCUMENTO`, `PAGINA`), `tipo_quadro_zona` (`REGIAO`,
`LINHA_DO_TEMPO`) e `tipo_quadro_categoria_cor` (`AMARELO`, `ROSA`, `PESSEGO`, `LILAS`, `VERDE`, `AZUL`,
`AREIA`, `MAGENTA`). Todas as de negócio têm BaseEntity, `campanha_id` e `tipo_quadro_id`.

```sql
CREATE TABLE quadro_nota (       -- conteúdo da nota; tipo_quadro_id é o quadro em que NASCEU
  usuario_autor_id  INTEGER        NOT NULL,
  titulo            VARCHAR(120)   NOT NULL,
  conteudo_markdown VARCHAR(10000) NOT NULL,
  privado           BOOLEAN        NOT NULL  -- "Só eu vejo"; sempre false na nota do mestre
);
CREATE TABLE quadro_categoria (
  tipo_quadro_categoria_cor_id INTEGER NOT NULL,
  nome  VARCHAR(40) NOT NULL,
  ordem INTEGER     NOT NULL
);
CREATE TABLE quadro_lugar (      -- a presença de um item num quadro
  -- quando_ano (opcional), quando_mes, quando_dia, quando_minuto (0..1439, opcional) e quadro_zona_linha_id: "Quando" e linha do tempo (0046)
  tipo_quadro_item_id INTEGER NOT NULL,
  quadro_nota_id      INTEGER,          -- exatamente uma das três referências
  documento_id        INTEGER,
  pagina_caderno_id   INTEGER,
  quadro_categoria_id INTEGER,
  posicao_x INTEGER NOT NULL, posicao_y INTEGER NOT NULL,
  largura   INTEGER NOT NULL,           -- atribuída pelo servidor (QUADRO_LUGAR_LARGURAS)
  rotacao   DOUBLE PRECISION NOT NULL,  -- −3 a 3
  usuario_autor_id    INTEGER           -- quem prendeu (0043); NULL só no lugar anterior a ela
);
-- chk_quadro_lugar_uma_referencia; trg_quadro_lugar_validar_item (referência coerente com o tipo)
-- uix_quadro_lugar_{nota,documento,pagina}_ativo: um lugar ativo por item e quadro
CREATE TABLE quadro_fio (
  quadro_lugar_origem_id INTEGER NOT NULL, quadro_lugar_destino_id INTEGER NOT NULL,
  rotulo VARCHAR(60), duvida BOOLEAN NOT NULL,
  ancora_origem JSONB,   -- trecho de página: {tipo, citacao, indiceBloco} (quadro-04); citacao ''
                         -- = apagada ao compartilhar. Achar: shared/validators/quadro.trecho.ts
                         -- ou ponto na foto: {tipo, x, y (0 a 1), rotulo} (quadro-05)
  ancora_destino JSONB   -- sem uso: âncora só na origem
);
-- chk_quadro_fio_pontas_diferentes
CREATE TABLE quadro_zona (
  tipo_quadro_zona_id INTEGER NOT NULL,
  nome VARCHAR(60) NOT NULL,
  posicao_x INTEGER NOT NULL, posicao_y INTEGER NOT NULL, largura INTEGER
);
```

Permissão, privacidade, "mesmo quadro" e os limites por quadro (500 lugares, 1 000 fios, 50 zonas, 20
categorias) são arbitrados pela `QuadroService`. Uma **nota solta** é a que não tem lugar ativo no
quadro em que nasceu. Ocultar um documento não altera `quadro_lugar` (a leitura o filtra); excluir
documento, página ou nota faz soft delete dos lugares e fios.

## Calendário do mundo do jogo (calendario-campanha-mundo — migration 0047)

```sql
ALTER TABLE campanha ADD COLUMN calendario_hoje_data DATE;  -- o "hoje" do jogo; nulo até o mestre definir

CREATE TABLE calendario_evento (
  -- BaseEntity...
  campanha_id      INTEGER       NOT NULL,  -- fk_calendario_evento_campanha
  usuario_autor_id INTEGER       NOT NULL,  -- fk_calendario_evento_usuario_autor
  titulo           VARCHAR(120)  NOT NULL,  -- chk_calendario_evento_titulo: 1..120 sem as pontas
  descricao        VARCHAR(2000),           -- texto simples
  inicio_data      DATE          NOT NULL,
  fim_data         DATE,                    -- nulo = vale só o dia de início; chk_..._fim e _duracao (<= 1 000 dias)
  cor              VARCHAR(7)    NOT NULL,  -- chk_calendario_evento_cor: ^#[0-9a-f]{6}$
  oculto           BOOLEAN       NOT NULL   -- só o mestre altera
);
-- ix_calendario_evento_campanha_inicio: (campanha_id, inicio_data) WHERE is_deleted = false

CREATE TABLE calendario_anexo (
  -- BaseEntity...
  campanha_id              INTEGER NOT NULL,
  usuario_autor_id         INTEGER NOT NULL,
  tipo_calendario_anexo_id INTEGER NOT NULL,  -- fk_calendario_anexo_tipo
  calendario_evento_id     INTEGER,           -- preso a um acontecimento…
  anexo_data               DATE,              -- …ou preso a um dia: chk_calendario_anexo_lugar (exatamente um)
  documento_id             INTEGER,           -- aponta para um documento…
  pagina_caderno_id        INTEGER            -- …ou para uma página: chk_calendario_anexo_alvo (exatamente um)
);
-- uix_calendario_anexo_lugar_alvo_ativo: um anexo ativo por (lugar, alvo), com COALESCE nas quatro colunas
```

Datas são de calendário **puras**: `DATE`, sufixo `_data`, texto `AAAA-MM-DD` na API; o repositório lê
com `to_char` e a aritmética vive em `shared/src/validators/calendario.data.ts` (nunca `Date`). O
coerente-com-o-tipo do anexo (`DOCUMENTO` ⇒ `documento_id`) e o teto de 20 anexos por lugar são
arbitrados pela `CalendarioService`, que também decide, por quem pede, se o alvo abre (anexo
bloqueado sai sem título nem id do alvo). Excluir um acontecimento faz soft delete dos anexos presos
a ele; alvo apagado faz o anexo sumir da leitura.

## rolagem (M3 — m3-27)

Persistência das rolagens disparadas a partir de uma ficha (teste de atributo, dano, fórmula
avulsa, passo de preset) — histórico por ficha + feed em tempo real na campanha. Relacional para
identidade/permissão; `resultado` em JSONB reusa **1:1** `ResultadoRolagemDto`
(`shared/src/motores/v4/rolagem/rolagem.dtos.ts`) — nenhum tipo novo de resultado.

```sql
CREATE TABLE rolagem (
  -- BaseEntity...
  ficha_id                     INTEGER,            -- fk_rolagem_ficha (nullable — origem, ver chk_rolagem_origem)
  encontro_combatente_id       INTEGER,            -- fk_rolagem_encontro_combatente (combatente avulso, 0024)
  campanha_id                  INTEGER,            -- fk_rolagem_campanha (nullable — ficha solta, m3-28)
  usuario_id                   INTEGER NOT NULL,   -- fk_rolagem_usuario (autor da rolagem)
  rotulo                       VARCHAR NOT NULL,
  formula                      VARCHAR,            -- expressão de dados (ex.: "2d6+3[Físico]") — m3-27-ui22
  tipo_rolagem_visibilidade_id INTEGER NOT NULL,   -- fk_rolagem_tipo_rolagem_visibilidade
  resultado                    JSONB   NOT NULL    -- ResultadoRolagemDto — forma abaixo
);
-- ix_rolagem_ficha:               (ficha_id)
-- ix_rolagem_campanha:            (campanha_id)
-- ix_rolagem_encontro_combatente: (encontro_combatente_id)
-- chk_rolagem_origem (0030, P-076):
--   NOT (ficha_id IS NOT NULL AND encontro_combatente_id IS NOT NULL)
--   AND (ficha_id IS NOT NULL OR encontro_combatente_id IS NOT NULL OR campanha_id IS NOT NULL)
```

**Origem da rolagem (`chk_rolagem_origem`).** Toda rolagem tem exatamente uma de três origens:

- **ficha** — `ficha_id` preenchido, `encontro_combatente_id` nulo (o caso comum);
- **combatente avulso** do encontro — `encontro_combatente_id` preenchido, `ficha_id` nulo
  (`0024`; o nome exibido vem de `encontro_combatente.nome_avulso`);
- **avulsa do mestre na campanha** — os dois nulos e `campanha_id` preenchido (rolagem rápida da
  página da campanha, `0030`). Sem ficha nem combatente, `RolagemResumoDto.nomeFicha` chega `null`
  e o frontend exibe "Mestre" como origem (`montarAutoriaRolagem`).

Ficha **e** combatente juntos, ou nenhum dos dois sem campanha (linha que nenhum histórico
mostraria), são recusados pelo CHECK.

**Autor ≠ dono da ficha, sempre.** `usuario_id` é quem **disparou** a rolagem — o dono da ficha
na maioria dos casos, mas também um visualizador com acesso concedido (`usuario_ficha_acesso`,
quem pode **ver** a ficha pode rolar) ou o mestre. `campanha_id` é resolvido da ficha no momento
do registro (não vem do cliente).

**`formula` é opcional por design.** Guarda a expressão de dados exibida como legenda discreta
no histórico/feed (ui-22, followup pós-lançamento). `NULL` quando quem registra não a informa —
o teste de Atributo direto (`FichaVisualizacao.rolarTesteAtributo`/
`CriaturaVisualizacao.rolarTesteAtributo`) nunca a envia, porque o `rotulo` já é o nome do
atributo e repeti-lo como fórmula seria redundante. Todo outro caminho (rolagem rápida, preset,
dano de item/ataque, avulso do encontro) envia a fórmula usada.

**Visibilidade.** `PUBLICA` (default) aparece para todos os membros da campanha no feed; `PRIVADA`
só para o **autor** e o **mestre** — o mesmo mecanismo cobre o mestre rolando "só para si" (autor
= mestre). Rolagem numa ficha **sem campanha** (`campanha_id NULL`) só alimenta o histórico da
própria ficha; nenhum feed de campanha a recebe.

**Emissão em tempo real (evento `rolagem:registrada`, `CampanhaGateway.emitirRolagemRegistrada`
em `backend/src/core/gateway/campanha.gateway.ts`).** Toda rolagem é emitida após persistir, com a
sala escolhida pela visibilidade: `PUBLICA` vai à sala cheia `campanha:<id>` e à sala do
espectador `campanha:<id>:espectador`; `PRIVADA` vai **só** à sala `campanha:<id>:mestre`
(ingressada apenas por quem entrou como `MESTRE`) — o autor já a recebe pela resposta REST do
próprio POST, e jogador/espectador nunca ingressam essa sala. Ficha sem campanha
(`campanha_id NULL`) não tem sala de campanha: a `PUBLICA` vai à sala `ficha:<id>` e a `PRIVADA` é
no-op. `rolagem:excluida` (soft delete por `ADMIN`) segue o mesmo roteamento.

---

## cena (M7 — m7-21/m7-22)

A **Cena**: raiz tipada da mesa (`docs/core/sistema-v4.1.3.md`, "⬡ Cenas"), com ciclo de vida
`PLANEJADA → ATIVA → ENCERRADA`. O `encontro` (iniciativa) é uma estrutura que a cena pode ter —
só os tipos em que `cenaTemIniciativa` (`shared/regras/cena`) é verdadeiro — e pendura nela por
`encontro.cena_id`, no máximo um por cena.

```sql
CREATE TABLE cena (
  -- BaseEntity...
  campanha_id          INTEGER NOT NULL,  -- fk_cena_campanha
  tipo_cena_id         INTEGER NOT NULL,  -- fk_cena_tipo_cena
  tipo_cena_status_id  INTEGER NOT NULL,  -- fk_cena_tipo_cena_status
  nome                 VARCHAR NOT NULL,
  ordem                INTEGER NOT NULL   -- ordem manual das cenas planejadas da campanha
);
-- ix_cena_campanha: (campanha_id)
```

A invariante **no máximo uma cena `ATIVA` por campanha** não vira índice parcial único, pelo mesmo
motivo de `encontro` (subquery proibida no predicado do índice) — é arbitrada pela `CenaService`
(m7-22), que encerra a ativa e ativa a nova **na mesma transação** (`TransacaoService`). Os
encontros anteriores à m7-21 ganharam, pela migration `0032`, uma cena `COMBATE` equivalente (mesmo
nome, status mapeado `MONTAGEM/ATIVO/ENCERRADO → PLANEJADA/ATIVA/ENCERRADA`); a `0033` fez o mesmo
para os criados entre as duas tasks e realinhou o status das cenas cujo encontro avançou nesse
intervalo.

Estados válidos do par cena/encontro a partir da m7-22: `PLANEJADA/MONTAGEM` (preparo, só o mestre
vê), `ATIVA/MONTAGEM` (mesa rolando iniciativa), `ATIVA/ATIVO` (combate) e `ENCERRADA/ENCERRADO`
(histórico). Encerrar a cena encerra o encontro junto; iniciar o combate exige a cena `ATIVA`. Só a
cena `ATIVA` pode ser encerrada — uma `ENCERRADA` é sempre uma cena que a mesa já viu.

## documento (M9 — m9-01)

O **documento de campanha** da "Biblioteca": texto em markdown (`TEXTO`) ou imagem (`IMAGEM`) que o
mestre cria oculto e revela à campanha inteira. PDF fica fora do MVP.

```sql
CREATE TABLE documento (
  -- BaseEntity...
  campanha_id        INTEGER      NOT NULL, -- fk_documento_campanha
  tipo_documento_id  INTEGER      NOT NULL, -- fk_documento_tipo_documento
  titulo             VARCHAR(120) NOT NULL, -- chk_documento_titulo: 1..120 sem contar espaços das pontas
  conteudo_markdown  TEXT,                  -- só TEXTO; chk_documento_conteudo: até 100 000
  imagem_url         VARCHAR,               -- só IMAGEM; URL pública do core/armazenamento
  revelado           BOOLEAN      NOT NULL, -- false ao nascer; o mestre revela/oculta
  ordem              INTEGER      NOT NULL, -- ordem manual da biblioteca da campanha
  busca              TSVECTOR     NOT NULL  -- mantido por trg_documento_busca
);
-- chk_documento_conteudo_ou_imagem: NOT (conteudo_markdown IS NOT NULL AND imagem_url IS NOT NULL)
-- ix_documento_campanha_ordem: (campanha_id, ordem)
-- ix_documento_busca: GIN (busca)
```

`fn_documento_busca` mantém o vetor no molde de `pagina_caderno` (`titulo` peso A,
`conteudo_markdown` peso B, configuração `contratados_portugues` da `0018`); um documento `IMAGEM`
tem só o título no vetor. O banco garante apenas que um documento nunca carrega markdown **e**
imagem juntos; a coerência com o tipo (`TEXTO` ⇒ sem `imagem_url`, `IMAGEM` ⇒ sem
`conteudo_markdown`) exigiria consultar `tipo_documento` num CHECK, o que o PostgreSQL não permite,
e é arbitrada pela `DocumentoService` (m9-02) — assim como o recorte por papel (jogador e
espectador só leem `revelado = true`). Os limites vivem em `shared/src/validators/documento.validators.ts`
(`DOCUMENTO_TITULO_MAXIMO`, `DOCUMENTO_CONTEUDO_MAXIMO`, teto de imagem de 10 MB).

### Pastas da Biblioteca (`biblioteca-pastas` — migration 0040)

Cada campanha tem **duas organizações em pastas independentes**, uma por cargo: `MESTRE` (só o
mestre) e `JOGADOR` (compartilhada por jogadores e espectadores). O cargo é a tabela de referência
`tipo_documento_organizacao` (convenção de enum de coluna; `TipoDocumentoOrganizacaoEnum`). O
documento **nunca** ganha coluna de pasta: o vínculo é tabela própria.

```sql
CREATE TABLE tipo_documento_organizacao (
  -- BaseEntity...
  codigo VARCHAR NOT NULL, descricao VARCHAR NOT NULL  -- 'MESTRE', 'JOGADOR'
);
-- uix_tipo_documento_organizacao_codigo_ativo: UNIQUE (codigo) WHERE is_deleted = false

CREATE TABLE documento_pasta (
  -- BaseEntity...
  campanha_id                    INTEGER     NOT NULL, -- fk_documento_pasta_campanha
  tipo_documento_organizacao_id  INTEGER     NOT NULL, -- fk_documento_pasta_tipo_documento_organizacao
  documento_pasta_mae_id         INTEGER,              -- fk_documento_pasta_mae (null = raiz)
  nome                           VARCHAR(60) NOT NULL, -- chk_documento_pasta_nome: 1..60 sem contar espaços das pontas
  ordem                          INTEGER     NOT NULL  -- posição entre as irmãs (mesma mãe)
);
-- chk_documento_pasta_mae_diferente: a mãe nunca é a própria pasta
-- ix_documento_pasta_campanha_organizacao: (campanha_id, tipo_documento_organizacao_id)
-- ix_documento_pasta_mae: (documento_pasta_mae_id)

CREATE TABLE documento_pasta_vinculo (
  -- BaseEntity...
  documento_id                   INTEGER NOT NULL, -- fk_documento_pasta_vinculo_documento
  documento_pasta_id             INTEGER NOT NULL, -- fk_documento_pasta_vinculo_pasta
  tipo_documento_organizacao_id  INTEGER NOT NULL, -- fk_documento_pasta_vinculo_tipo_documento_organizacao
  ordem                          INTEGER NOT NULL  -- posição entre os documentos da mesma pasta
);
-- uix_documento_pasta_vinculo_documento_organizacao_ativo:
--   UNIQUE (documento_id, tipo_documento_organizacao_id) WHERE is_deleted = false
```

Documento sem vínculo ativo está na **raiz** da organização. A coerência de campanha entre pasta,
mãe e documento, o **teto de 5 níveis** (`DOCUMENTO_PASTA_PROFUNDIDADE_MAXIMA`), a recusa de ciclo
e o cargo que pode escrever são arbitrados pela `DocumentoPastaService`, não por CHECK (dependem
de consultar outras linhas). Excluir uma pasta faz soft delete dela, das descendentes e dos
vínculos delas. Ocultar um documento remove só o vínculo da organização `JOGADOR`; excluí-lo remove
os de todas. A organização `JOGADOR` só lista vínculo de documento revelado (o recorte vai ao `WHERE`).

## encontro (M7 — m7-01/m7-03)

O **Encontro de Combate**: ordem de iniciativa com a Cadência das criaturas intercalada, rodadas e
turnos, vida e condições dos combatentes, espelhado em tempo real na campanha. "Encontro" é o nome
do domínio; a tela se chama **"Iniciativa"**.

**Fonte única.** Vida/Energia e as condições derivadas de um combatente **com ficha** são as da
própria `ficha` — o encontro **não** guarda segunda cópia. Só o combatente **avulso** (sem ficha)
persiste vida no encontro (`vida_maxima_avulso`/`vida_atual_avulso`).

```sql
CREATE TABLE encontro (
  -- BaseEntity...
  campanha_id              INTEGER NOT NULL,  -- fk_encontro_campanha
  tipo_encontro_status_id  INTEGER NOT NULL,  -- fk_encontro_tipo_encontro_status
  nome                     VARCHAR NOT NULL,
  rodada_atual             INTEGER NOT NULL,  -- 0 enquanto MONTAGEM; 1+ quando ATIVO
  turno_indice             INTEGER NOT NULL,  -- posição corrente em ordem_rodada (0-based)
  cena_id                  INTEGER NOT NULL   -- fk_encontro_cena (m7-21; NOT NULL desde a 0033, m7-22)
);
-- ix_encontro_campanha: (campanha_id)
-- ix_encontro_cena: (cena_id) WHERE is_deleted = false AND cena_id IS NOT NULL
--   (0041, cena-trocar-tipo; substituiu o uix_encontro_cena_ativo da 0031 — uma cena acumula
--   encontros ENCERRADO; no máximo um aberto por cena é invariante da CenaService)
```

Desde a m7-22 o encontro só nasce dentro da `CenaService`, na mesma transação da cena — por isso
`encontro.created_date` é igual ao da cena de aplicação, e o `DOWN` da `0032` distingue as cenas de
backfill (criadas depois do encontro) por `encontro.created_date < cena.created_date`.

A antiga invariante **um encontro não-encerrado por campanha** deixou de existir: cada cena
planejada pode ter o seu encontro em `MONTAGEM`. O que vale é **uma cena `ATIVA` por campanha**
(seção `cena` acima), e o encontro "em andamento" que a mesa vê é o não-encerrado da cena ativa.

## encontro_combatente (M7 — m7-01/m7-03)

Um combatente é **ou** uma ficha (`ficha_id` preenchido — agente, criatura ou NPC) **ou** um avulso
(`ficha_id NULL` — inimigo improvisado digitado na sessão). `iniciativa` fica `NULL` até ser rolada
pelo jogador ou atribuída pelo mestre.

```sql
CREATE TABLE encontro_combatente (
  -- BaseEntity...
  encontro_id        INTEGER NOT NULL,  -- fk_encontro_combatente_encontro
  ficha_id           INTEGER,           -- fk_encontro_combatente_ficha (NULL = avulso)
  nome_avulso        VARCHAR,           -- obrigatório quando ficha_id IS NULL
  iniciativa         INTEGER,           -- NULL enquanto não rolada/atribuída
  cadencia           VARCHAR NOT NULL,  -- CadenciaEnum (SINGULAR quando não é criatura)
  turnos_por_rodada  INTEGER NOT NULL,  -- 1/2/3 nas fixas; >= 4 na Frenética
  ordem              INTEGER NOT NULL,  -- desempate estável definido pelo mestre
  vida_maxima_avulso INTEGER,           -- só avulso; ficha lê da própria ficha
  vida_atual_avulso  INTEGER,           -- só avulso
  condicoes          JSONB   NOT NULL,  -- CondicaoCombatenteDto[] (nome, rodadasRestantes, perdeTurno)
  dados_avulso       JSONB              -- EncontroAvulsoDadosDto, só no avulso da 5.0.0 (0052)
);
-- ix_encontro_combatente_encontro: (encontro_id)
-- ix_encontro_combatente_ficha: (ficha_id)
-- uix_encontro_combatente_encontro_ficha_ativo:
--   UNIQUE (encontro_id, ficha_id) WHERE is_deleted = false AND ficha_id IS NOT NULL
--   → a mesma ficha não entra duas vezes no mesmo encontro
```

**Na 5.0.0 (m15-05).** `dados_avulso` guarda a Destreza, os Sentidos, o Nível de Ameaça e as resistências (m15-06) que o
mestre informa; quem não é mestre só recebe o Nível de Ameaça. `ordem` é regravada quando o combate começa e quando alguém muda de lugar, porque ela
guarda também o desempate que a mesa decidiu. Em `condicoes` do avulso entram `condicao`, `acumulos`, `faces`,
`rodadaDoDano` e `rodadaContada`; as do agente ficam na ficha dele, e o encontro só as lê.

`condicoes` guarda os **marcadores** do encontro (`Sangramento · 2 rodadas`, `Inconsciente · perde
o turno`), com duração em rodadas e expiração automática na virada. Não confundir com as três
condições da ficha (`morrendo`/`machucado`/`inconsciente`, em `FichaEstadoDto`), que são **flags
alternadas manualmente** por quem joga — o motor nunca as recalcula a partir de `vidaAtual`
(m3-10: "o estado narrativo é refletido por quem joga, não travado pelo motor"). O encontro as
**lê** da ficha e as exibe, mas não as grava nem as deduz.

## encontro_evento (M7 — m7-01/m7-03, alimentado na m7-04)

Log do encontro — a trilha legível exibida no painel "Log da rodada" do mockup. `texto` já é a
frase pronta ("sofreu 11 de dano de V. Corvalho"); `rodada`/`turno` posicionam a entrada
(`R3`, `T3 · 2`).

```sql
CREATE TABLE encontro_evento (
  -- BaseEntity...
  encontro_id             INTEGER NOT NULL,  -- fk_encontro_evento_encontro
  encontro_combatente_id  INTEGER,           -- fk_encontro_evento_encontro_combatente (NULL = evento da rodada)
  tipo                    VARCHAR NOT NULL,  -- EncontroEventoTipoEnum
  rodada                  INTEGER NOT NULL,
  turno                   INTEGER NOT NULL,
  texto                   VARCHAR NOT NULL
);
-- ix_encontro_evento_encontro_rodada: (encontro_id, rodada)
```

**Emissão em tempo real (eventos `encontro:alterado` e `encontro:iniciativa-pedido`, sala
`campanha:<id>`).** Broadcast-only (§9): toda mutação entra por REST e a service emite **após**
salvar. Mudanças de vida de combatente com ficha continuam propagando pelo `ficha:alterada` já
existente. O contrato tipado vive em `shared/src/dtos/encontro/` (`m7-01`).

**Trava anti-vazamento (m7-22).** Encontro de cena `PLANEJADA` é exclusivo do mestre: `GET
encontro/:id` recusa (403) quem não é mestre, a listagem o omite, o `encontro:alterado` recusa o
recorte do jogador/espectador (o gateway descarta o socket) e `encontro:iniciativa-pedido` não é
emitido. A cena tem o próprio evento, `cena:alterada` (`CenaAlteradaDto`, resumo), que vai à sala do
mestre enquanto a cena está `PLANEJADA` e à sala cheia + espectador depois de aberta.

**Jogador só na cena atual (2026-09-29).** Para o jogador, cena `ENCERRADA` recebe a mesma trava:
`GET cena/:id`, `GET cena/:id/documento`, `GET encontro/:id` e o recorte do `encontro:alterado`
recusam; as listagens de cenas e encontros a omitem. O espectador mantém a leitura do histórico.
Política única em `backend/src/modules/cena/cena-visibilidade.ts`.

---

## livro, regra_peca e livro_versao (M11 — m11-02)

Os livros de regras (Sistema, Guia do Mestre, expansões) no banco, para a Oficina das Regras. SQL
completo na migration `0036 - Tabelas do livro e das pecas de regra.sql`; o contrato do JSON está em
`shared/src/dtos/livro/` (peça, `dados` por tipo, fotografia) e não é copiado aqui.

| Tabela | Papel | Colunas próprias |
|---|---|---|
| `livro` | quais livros existem | `codigo` (URL `/regras/<codigo>`, minúsculas com hífen, único entre ativos), `titulo`, `ordem` |
| `tipo_regra_peca` | tipos de peça (`TipoRegraPecaEnum`, 30 códigos) | `codigo`, `descricao` |
| `regra_peca` | **cópia de trabalho**, uma linha por peça, em árvore | `livro_id`, `peca_pai_id` (auto-FK), `tipo_regra_peca_id`, `identificador` (UUID estável, único **inclusive entre excluídas**: nunca reaproveitado), `ancora` (opcional; única por livro entre ativas), `ordem`, `dados` (JSONB), `revisao` (trava otimista, ≥ 1) |
| `regra_peca_ancora_antiga` | links antigos continuam valendo | `livro_id`, `regra_peca_id`, `ancora` (única por livro entre ativas) |
| `tipo_livro_versao_situacao` | `RASCUNHO`, `PUBLICADA` | `codigo`, `descricao` |
| `livro_versao` | **fotografias imutáveis** do livro inteiro | `livro_id`, situação, `numero` (editorial), `formato`, `conteudo` (JSONB), `publicacao_data`, `usuario_id`, `nota` |

- `livro_id` em `regra_peca_ancora_antiga` é um acréscimo à modelagem da umbrella: permite ao banco
  garantir a unicidade da âncora antiga por livro. Que ela não colida com a âncora **atual** de
  outra peça é arbitrado pela service (índice não alcança duas tabelas).
- O pai é do **mesmo livro** (FK composta `(livro_id, peca_pai_id)`); pai ativo e ausência de ciclo são
  garantidos no SQL do repositório (criar/mover devolvem `null` se o destino não serve). A
  `regra_peca_ancora_antiga` também é amarrada ao livro da peça por FK composta.
- `regra_peca.revisao`: a alteração só vale se enviar a revisão do banco e a incrementa.
- `livro_versao` é imutável: o trigger `trg_livro_versao_imutavel` recusa UPDATE de livro, situação,
  número, formato, conteúdo, data, autor e nota; só o soft delete passa. O rascunho e a versão atuais
  de um livro são a fotografia mais recente de cada situação.
- `livro_versao.nota` guarda as notas editoriais opcionais em Markdown da publicação;
  texto simples legado continua legível. O campo da publicação oficial é público na consulta
  de mudanças; notas de rascunho continuam fora desse recorte. Sem coluna ou migration nova.
- Alterar, mover e excluir exigem a `revisao` lida. Excluir uma peça exclui suas descendentes e suas âncoras antigas (soft delete, numa instrução);
  a âncora liberada pode ser reutilizada.

---

## Transcrições de gravação — task 01

> **Integração abandonada em 2026-10-17.** Tabelas e migrations preservadas para
> manter dados e compatibilidade do histórico; nenhum endpoint de transcrição é
> registrado na aplicação. Os contratos abaixo descrevem a estrutura persistida,
> não uma funcionalidade disponível. Ver `transcricoes-desativacao`.

Migration `0037 - Tabelas de transcricao.sql`; contrato readonly em
`shared/src/dtos/transcricao/`. Domínio independente de cena/login/Biblioteca,
privado do Mestre atual da campanha. Não armazena WAV ou credenciais.

| Tabela | Conteúdo próprio |
|---|---|
| `sessao_transcricao` | `identificador` UUID único inclusive excluídos, `campanha_id`, `titulo` (1–120), `arquivada` |
| `faixa_transcricao` | UUID único, `sessao_transcricao_id`, `nome_arquivo`, `participante` (sem conta obrigatória), `deslocamento_milissegundos` BIGINT assinado, `identidade_confirmada` BOOLEAN (sem confirmação a faixa não vai ao motor), `silencio_inicial_milissegundos` BIGINT ≥0 nullable (só informativo, nunca aplicado ao offset), `execucao_selecionada_id` nullable |
| `tipo_execucao_transcricao_estado` | `codigo`/`descricao`: PENDENTE, EM_PROCESSAMENTO, CONCLUIDA, FALHA, CANCELADA |
| `execucao_transcricao` | UUID único, `faixa_transcricao_id`, FK de estado, `motor`, `versao_motor`, `idioma`, `configuracao` JSONB objeto, `glossario_efetivo` JSONB nullable (snapshot do que foi entregue ao motor; preenchido pela ingestão da 05) |
| `segmento_transcricao` | UUID estável único por execução, `execucao_transcricao_id`, início/fim BIGINT em ms, `texto_original`, `texto_corrigido` nullable, `revisao` inteira ≥1 |

Task 02 (migration `0039 - Glossario identidades e ajuste de faixa da transcricao.sql`):

| Tabela | Conteúdo próprio |
|---|---|
| `termo_glossario_transcricao` | `campanha_id`, `termo` (1–80 caracteres, como digitado), `chave_termo` (NFC + aparado + espaços colapsados + caixa ignorada, calculada em `shared/`); índice único parcial `(campanha_id, chave_termo) WHERE is_deleted = false` — acento diferente é termo diferente |
| `identidade_transcricao` | associação reutilizável por campanha: `nome_origem`, `chave_origem`, `participante`; índice único parcial `(campanha_id, chave_origem)` entre ativos; várias origens podem apontar para a mesma pessoa |

Glossário e identidade são do Mestre atual da campanha (404 uniforme para o resto). O glossário
só guarda dicas de reconhecimento; excluir é soft delete e libera a chave.

Todas têm BaseEntity/trigger de updated_date, sem DEFAULT de negócio. Identidade
relacional e permissão não ficam no JSONB. Faixa→execução selecionada usa FK
composta `(id, execucao_selecionada_id)`→`(faixa_transcricao_id, id)`;
triggers exigem execução ativa CONCLUIDA e impedem invalidá-la enquanto selecionada.
Mudança de estado bloqueia/versiona a faixa, árbitro comum com seleção; criação de
faixa bloqueia e revalida a sessão, serializando com exclusão.
Índices cobrem pais, estado e cronologia. Originais/tempos/identidade de segmento
são imutáveis; mudar correção exige próxima revisão. `null` não editado difere
de `""` editado para vazio. Offsets não reescrevem tempos brutos.

BIGINT temporal respeita o inteiro exato do JSON/TypeScript (±9007199254740991);
início bruto ≥0, fim ≥início. Conversão de segundos arredonda ao ms mais próximo.
Horário efetivo = bruto + offset, inclusive negativo; projeção recusa soma inexata.
Sobreposição nunca é fundida. Seleção explícita de execução será exposta pela
revisão (06); ingestão idempotente/outbox pertence à 05.

Arquivamento é reversível e só muda listagem; exclusão faz soft delete transacional
da raiz e descendentes, sem restore ou remoção do WAV local. A service verifica
Mestre, campanha ativa e pais, inclusive após transferência. API inicial contém
CRUD de sessão e criação/leitura de metadados de faixa; sem upload, inferência,
editor, vínculo Windows ou endpoints cloud.

---

## Vínculo do aplicativo — task 03

Migration `0038 - Vinculo do transcriber.sql`, aplicada somente em PostgreSQL
local descartável durante desenvolvimento. Três tabelas com BaseEntity, PKs
numéricas e UUIDs opacos únicos, trigger de updated_date e FKs explícitas:

| Tabela | Conteúdo próprio |
|---|---|
| `transcricao_vinculo` | Nome do dispositivo, hash SHA-256 do segredo, código de conferência, validade de dez minutos, confirmação atômica |
| `transcricao_dispositivo` | Pedido único, conta/versão de token, hash único, nome e último uso; revogação por soft delete; expiração após 90 dias sem uso válido |
| `transcricao_intencao` | Conta e sessão, validade de dois minutos e instante de consumo único |

Segredo nunca persiste em claro no servidor. Credencial restrita ao aplicativo,
sem autenticar controllers JWT. `DispositivoGuard` obrigatório no controller do
app; o bypass dos guards JWT não torna essas rotas anônimas. Consumo bloqueia
conta/dispositivo e revalida tokenVersao, exclusão, validade e propriedade;
service revalida Mestre da sessão na mesma transação antes do commit.
Confirmação/resgate concorrentes produzem no máximo um sucesso. Nenhum WAV,
chave BYOK ou resultado de inferência é armazenado por esta migration.

## Forma dos documentos JSONB (`ficha.dados`)

> Fontes correntes: `docs/core/sistema-v4.1.3.md` e `docs/core/guia_de_mestre-v4.2.0.md`.
> Os contratos implementados vivem em `shared/src/dtos/ficha/`: `FichaJogadorDadosDto`
> (m3-01), `FichaCriaturaDadosDto` (m4-01) e `FichaNpcDadosDto` (m4-05).
> Citar o livro corrente não declara conformidade integral: realocação/DT de Criatura
> foram adequadas na P-101; Competências/testes de NPC dependem da m4-19 ativa e
> ataques/equipamentos de NPC têm investigação própria na fila documental.
> O backend valida a coerência de domínio via `shared/regras` e a estrutura nos
> recortes implementados; `ValidationPipe` genérico permanece adiado (P-003).
> Campos de jogo nunca viram colunas — listagens usam `dados->>'campo'`.

**Ficha 5.0.0:** `dados` é um `AgenteDadosDto` (`escolhas`, `estado`, `ajustes`, `textos`), de
`shared/src/motores/v5/gravacao/`. Não guarda nenhum total, e parte ausente vale a de uma ficha vazia. As formas
abaixo são as da 4.1.x.

### FichaJogadorDadosDto (final — m3-01)

Contrato: `shared/src/dtos/ficha/ficha.dtos.ts`. Referências de classe, atributos,
estado e inventário em `sistema-v4.1.3.md`. O documento vence o código (proibição #27);
revisões de crítico por contexto continuam na fila, sem inferir uma rolagem posterior.

```jsonc
{
  "classe": "COMBATENTE",             // ClasseEnum — codifica classe base, subclasses
                                      // (EXPERIMENTO_*) e CIVIL; NÃO há campo "subclasse" à parte
  "arquetipo": "LUTADOR",             // ArquetipoEnum | null — null p/ Experimento ou Civil
  "nivel": 5,                         // 0–20 inteiro
  "prestigio": 12,                    // inteiro; pode ser negativo; a Patente é DERIVADA daqui
  "atributos": {                      // os 10 atributos (Sentidos é um deles, não campo à parte)
    "destreza": 2, "forca": 4, "luta": 3, "pontaria": 1, "vigor": 3,
    "intelecto": 1, "medicina": 0, "sentidos": 2, "social": 1, "vontade": 2
  },
  "maestria": "forca",                // keyof atributos | null — atributo com Maestria (m3-10);
                                      // único na ficha, só em atributo com 6+ (sistema-v4.1.3.md)
  "identidade": {                     // m3-23: opcional — ausente em fichas anteriores a esta task
    "personalidade": "Determinado",   // string | null — uma única palavra, um adjetivo
    "origem": {                       // FichaOrigemDto | null — imutável após definida (m3-24 trava)
      "nome": "Bombeiro",
      "descricao": "...",
      "formacao": [                   // exatamente 2 FichaFormacaoDto
        { "bonus": "COMBATE_RESISTENCIA_TIPO_DANO", "parametro": "Químico", "texto": "+3 de resistência a dano Químico" },
        { "bonus": null, "parametro": null, "texto": "+1 dado em testes de Escalada" } // bonus:null = custom autorizado pelo Mestre
      ],
      "especialidade": { "gatilho": "...", "efeito": "DADO_EXTRA" },
      "saberDeCampo": "..."
    }
  },
  "contrato": "0000",                 // m3-40: opcional, texto livre — só o Mestre altera
                                      // (dono/visualizador só leem; backend trava o dono)
  "estado": {
    "vidaAtual": 34,                  // atual PODE exceder a máxima (m3-10)
    "energiaAtual": 18,               // pode negativar; PODE exceder a máxima (m3-10)
    "vidaMaxima": 34,                 // m3-10: snapshot na criação, depois editável (opcional;
    "energiaMaxima": 18,              //        ausente em fichas antigas → cai no derivado)
    "sequelas": [ { "nome": "Paranoia", "descricao": "..." } ],          // temporárias
    "traumas":  [ { "nome": "...", "descricao": "...", "tratado": false } ], // permanentes, tratáveis
    "lesoes":   [ { "atributo": "forca", "pontos": 1,
                    "severidade": "LEVE", "permanente": false } ],       // remove ponto de atributo
    "morrendo": false, "machucado": false, "inconsciente": false
    // m2-16b: as três condições de sistema-v4.1.3.md ("Condições") rastreadas na ficha.
    // Opcionais (retrocompat) — ausente equivale a false. Alternadas MANUALMENTE pelo dono/mestre,
    // nunca recalculadas a partir de vidaAtual (mesma filosofia de m3-10: liberdade de edição).
  },
  "derivados": {                      // m3-10: TODO derivado é snapshot na criação e depois EDITÁVEL
    "defesa": 14, "esquiva": 12, "bloqueio": 16,   // "nada exclusivamente calculado" — tudo no banco
    "deslocamento": 9, "proficiencia": 2,
    "danoCorpoACorpo": 3, "danoFurtivo": 6,
    "percepcao": 15, "inventarioMaximo": 20,
    "habilidadesPorTurno": 2, "dtAtributo": 16
    // opcionais/retrocompat: ausentes → fallback ao cálculo de shared/regras (fichas antigas)
  },
  "rolagens": [                       // m3-15: presets de rolagem de dados salvos na ficha
    // m3-29 (gramática v3): a fórmula especifica tudo — NÃO há mais campo "modo".
    // Um teste é a expressão explícita `LUTd20kh1 + PROF` (kh/kl, margem `cm`, explosão `!`/implosão `?`).
    // Presets legados com "modo":"TESTE" migram na CARGA (normalizarPresetLegado, shared/regras/rolagem)
    // e persistem a fórmula nova no próximo save — o backend guarda o JSONB opaco (não valida rolagem).
    { "nome": "Ataque (Luta)", "formula": "LUTd20kh1 + PROF", "descricao": "..." }
  ],
  "habilidades": [
    { "nome": "6º Sentido", "categoria": "GERAL", "custoEnergia": 0, "descricao": "..." }
    // custoEnergia: número ([N E]), 0 ([0 E]) ou null (custo variável [X E])
    // categoria: HabilidadeCategoriaEnum (GERAL/CLASSE/ARQUETIPO/SUBCLASSE/OUTRA_CLASSE/…)
  ],
  "inventario": {                     // reusa o formato do carrinho da calculadora M1 (sem tipo duplicado)
    "itens": [ /* CarrinhoItemDto de shared/regras/compras — item + modificações */ ],
    "amplificadores": [ /* AmplificadorAplicadoDto de shared/regras/compras */ ]
  },
  "anotacoes": "...",                 // m3-51: opcional, mesmo tratamento de "historia" abaixo —
                                      // só dono/mestre veem e editam; visualizador só-acesso nunca
                                      // recebe este campo (omitirCamposPrivados)
  "historia": "..."                   // m3-50: opcional, texto livre — só dono/mestre veem e
                                      // editam; um visualizador só-acesso nunca recebe este campo
                                      // (omitido em FichaService.recuperarFicha e no broadcast
                                      // ficha:alterada — omitirCamposPrivados, mesmo mecanismo
                                      // que a m3-51 reusa para "anotacoes")
}
```

**Sub-inventários próprios (m3-44 — Pochete/Bolso de Corpo).** `CarrinhoItemDto` ganhou dois campos
opcionais: `id?` (atribuído só a um item Armazenamento cujo catálogo marca `inventarioProprio` —
hoje Pochete/Bolso de Corpo, doc: "Possui inventário separado") e `containerId?` (aponta pro `id` do
container onde este item foi guardado). Um container vestido com `id` abre sua própria lista
(`listarSubInventarios`, `shared/regras/compras`): a capacidade vem do `bonus` do catálogo, e os
itens com `containerId` correspondente pesam só contra ela, nunca contra o inventário principal —
`calcularTotaisCarrinho` exclui os dois dos totais do pool principal. Containers de antes desta task
(sem `id`) continuam se comportando como um armazenamento comum até serem removidos/recriados.

**Nada é exclusivamente calculado — todo derivado é persistido (revisto em `m3-10`).** O princípio
antigo ("nenhum derivado persistido") foi **invertido**: **tudo o que aparece na ficha existe no
banco**. Na **criação**, `shared/regras` calcula os derivados uma vez e eles são **gravados** no bloco
`derivados` (Vida/Energia máximas ficam em `estado`; Defesa/Esquiva/Bloqueio, Deslocamento,
Proficiência, Dano de Corpo/Furtivo, Percepção, Inventário máximo, Habilidades/turno, DT de atributo,
Patente… ficam em `derivados`). A partir daí são **stored e editáveis** — o motor **não os recalcula**
sobre as edições; a **atual pode exceder a máxima**; subir de nível **soma** o delta de progressão aos
máximos stored. Campos `derivados` **opcionais** — ausentes em fichas anteriores a `m3-10` caem no
cálculo de `shared/regras` como fallback. (A Patente segue derivada do Prestígio como rótulo; se
editada, mora em `derivados`.)

**Ainda fora do contrato:** Dinheiro corrente e Peculiaridade de Experimento — entram quando as
tasks de ficha os exigirem. **Identidade** (Personalidade, Origem) entrou em **m3-23**
(`FichaIdentidadeDto`, `shared/regras/identidade`): a tabela `FORMACOES` cobre as 21 linhas de bônus
de Formação do documento, mas só 5 têm campo hoje em `derivados` (`esquiva`/`bloqueio`,
`deslocamento`, `danoCorpoACorpo`, `danoFurtivo`, `inventarioMaximo`) — as outras 16 (modificadores de
rolagem, duração de efeito, resistências, Sobrecarga, Iniciativa, DT de reparo) ficam modeladas e sem consumidor até os
campos/motor que as aplicarão existirem. `FichaFormacaoDto.bonus: null` é o escape do documento ("Bônus
adicionais podem ser autorizados pelo Mestre") — nesse caso só o `texto` livre é exibido. Sem
validação nem trava de imutabilidade ainda (`m3-24`); sem UI ainda (`m3-25`).
**Maestrias** entraram em **m3-10** (`maestria`, campo único `keyof atributos | null`). As
sub-coleções de jogo — **sequelas/traumas/lesões** (Sanidade), **habilidades**, **inventário** e
**presets de rolagem** (`rolagens`) — moram no `dados` e ganham editores/abas nas tasks `m3-11`…`m3-15`.

### FichaCriaturaDadosDto (final — m4-01)

Contrato: `shared/src/dtos/ficha/ficha-criatura.dtos.ts`, exportado pelo subpath `./dtos/ficha`
(mesmo subpath de `FichaJogadorDadosDto`). Guia v4.2.0, capítulo "Guia de Criação de Ameaças".
P-101 registra distribuição inicial, DT contextual e exemplos de referência. O exemplo
abaixo é estrutural e usa snapshots livres; não é transcrição de "A Estátua" nem migração
de fichas existentes. Modificador soma ao teste e participa da DT, sem alterar o atributo.

Criatura e NPC **não compartilham forma** (M4 fecha dois DTOs, não um com variação — a mecânica
divergiu). Segue a mesma filosofia de `FichaJogadorDadosDto`: tudo que aparece na ficha é
persistido (`m3-10`), Vida Máxima/Defesa são **snapshot na criação + editáveis depois** (o motor
não recalcula sobre a edição), sem Maestria (mecânica exclusiva de jogador).

Designação (nome da criação) não é campo de `identidade` — é `ficha.nome` (coluna relacional,
mesmo campo que jogador usa), editado sob o rótulo "Designação" em `CriaturaVisualizacao`. Fonte
única: um campo `designacao` próprio aqui divergia de `ficha.nome` sempre que um dos dois era
editado sem o outro (achado ao vivo).

```jsonc
{
  "identidade": {
    "origem": "SCP_ADAPTADO",           // OrigemCriaturaEnum: SCP_ADAPTADO | ORIGINAL
    "conceito": "...",                  // "linha de conceito" — 1 frase, o gancho de criação
    "naturezaFisica": "...",
    "comportamento": "CACADORA",        // ComportamentoCriaturaEnum: CACADORA|TERRITORIAL|OPORTUNISTA|INDIFERENTE|INTELIGENTE|CAOTICA
    "motivacao": "...",
    "ganchoUnico": "...",
    "temaHorror": "..."                 // opcional
  },
  "na": "MEDIA",                        // NivelAmeacaEnum: NULA|BAIXA|MEDIA|ALTA|EXTREMA|CATASTROFICA|APOCALIPTICA
  "vd": 30,                             // Valor de Desafio — meta de design que orienta o resto da ficha
  "atributos": {                        // valor final (Base do VD + Pontos de Ajuste + Realocação); mesmos 10 campos do jogador
    "forca": 3, "destreza": 4, "luta": 5, "pontaria": 2, "vigor": 3,
    "intelecto": 2, "medicina": 2, "sentidos": 3, "social": 0, "vontade": 2
  },
  "modificadores": {                    // fixo: 2 FORTE / 3 MEDIO / 3 FRACO / 2 FRAGIL, um por atributo — valor atrelado ao VD
    "forca": "MEDIO", "destreza": "FORTE", "luta": "FORTE", "pontaria": "FRAGIL", "vigor": "MEDIO",
    "intelecto": "FRACO", "medicina": "FRACO", "sentidos": "MEDIO", "social": "FRAGIL", "vontade": "FRACO"
  },
  "tenacidade": "PADRAO",               // TenacidadeEnum: DESCARTAVEL|FRAGIL|PADRAO|ROBUSTA|RESISTENTE|IMPLACAVEL|ABSOLUTA
  "vidaMaxima": 1050,                   // snapshot: VD × multiplicador de Tenacidade (m3-10: editável depois)
  "vidaAtual": 1050,
  "defesa": 30,                         // snapshot: 15 + VD ÷ 2 (m3-10: editável depois); Contra-Ataque tem gatilho próprio no guia
  "resistencias": [ { "tipo": "FISICO", "subtipo": null, "valor": 36 } ],   // soma ≤ Limite (2×VD; +25% por Fraqueza extra além da 1ª)
  "fraquezas":    [ { "tipo": "EXPLOSAO", "subtipo": null, "valor": 20 } ], // ao menos 1; mínimo 5 ou metade das resistências
  "regeneracao": {                      // opcional — campo ausente = sem regeneração
    "modo": "PASSIVA",                  // PASSIVA | CONDICIONAL
    "intensidade": "MODERADA",          // RESIDUAL|MODERADA|ALTA|SEVERA|IMPARAVEL
    "valor": 105,                       // absoluto — % da Vida Máxima calculado uma vez na criação
    "condicao": null                    // texto — obrigatório quando modo = CONDICIONAL
  },
  "porte": "MEDIO",                     // PorteCriaturaEnum: MINUSCULO|MEDIO|GRANDE|ENORME|GIGANTE|TITANICO|COLOSSAL
  "deslocamento": {                     // ao menos um modo declarado; cada campo é opcional
    "terrestre": 9, "voador": null, "aquatico": null, "sobrenatural": null
  },
  "cadencia": "SINGULAR",               // CadenciaEnum: SINGULAR|DUPLA|TRIPLICE|FRENETICA
  "turnosPorRodada": 1,                  // 1/2/3 nas fixas; valor declarado >= 4 na Frenética
  "iniciativaBonus": 0,                 // opcional — Habilidade Especial Passiva de +X somado à Iniciativa (~10% da VD, sugestão)
  "ataques": [
    { "nome": "Esmagamento", "teste": "LUTd20kh1+12", "custoAcao": "PADRAO", // MOVIMENTO|PADRAO|COMPLETA
      "dano": "4D12+10[Físico]", "danoCritico": "8D12+20[Físico]", "area": false,
      "efeito": "Vigor DT 20 ou Imobilizado por 1 turno" }             // opcional — reduz 1 patamar de dano quando presente
  ],
  "habilidades": [
    { "nome": "Imobilidade Absoluta", "tipo": "PASSIVA",               // PASSIVA|ATIVA|GATILHO
      "descricao": "...", "restricao": null }
  ],
  "anotacoes": "..."                    // opcional, mesmo tratamento privado do jogador (dono/mestre)
}
```

### FichaNpcDadosDto (codificado em m4-05 — capítulo "Guia de Criação de NPCs")

O NPC é descrito no guia como uma "versão otimizada" da estrutura de agente: mesmos dez atributos,
Vida e reações, mas o teto de tudo vem da **Categoria** em vez de classe/Nível livre. Mesma
filosofia de `m3-10` — Vida/Defesa/Energia são snapshot editável, nunca recalculados sobre a
edição.

**M4-19 — Competências e testes:** `competencias` é uma lista única de chaves de atributos
base positivos, com quantidade por Categoria (0/2/3/4/5). Os dados derivados são
nenhum/1D4/1D6/2D6/3D6. `modificadoresTeste` soma ao resultado; `dadosTeste` ajusta só
o pool D20. Ambos são mapas opcionais de inteiros, inclusive negativos, como no Jogador.
Ausência dos campos é legado sem configuração automática; criação e configuração explícita
exigem a seleção canônica. Alterar recursos não acrescenta escolhas ao legado.
Os dados de Categoria não entram no atributo, nos recursos ou na DT
(`10 + Nível + 2 × Atributo`). Crítico do D20 mantido soma +2 uma vez ao teste,
sem dobrar Competência/Nível/fixo. Rolagens do NPC são sempre privadas e exclusivas do mestre,
inclusive histórico.

**M4-20 — Ataques e equipamentos:** `inventario` reusa `CarrinhoItemDto`
(`shared/regras/compras`) sem o envelope `FichaInventarioDto` do Jogador — NPC não tem
amplificadores (Guia não os menciona). `patenteEquivalente` é a patente do agente que o
mestre escolheu para este NPC, restrita ao subconjunto válido da `categoria` (Guia —
"Patente Equivalente"); o limite de modificações por item é lido direto de
`LIMITES_MODIFICACAO` (sem Prestígio). Categoria Civil não tem patente equivalente e não pode
ter Proteções/Explosivos no inventário — mesma dupla vetada já decidida para o Civil jogador.
Ambos os campos são opcionais; ausência é legado sem equipamento. Sem coluna ou migration
nova (JSONB).

Defesa/Bloquear/Esquivar persistidos continuam bases manuais: ficha, listagens e encontro
apresentam `calcularDefesasNpc` (base + equipamento). Resistências do equipamento em uso
vêm de `montarResistencias`; não ganham snapshot próprio no JSONB. Equipamento não aplica
orçamento, teto de peso ou sobrecarga do agente. Modificações respeitam o catálogo, conflitos
e limites da patente escolhida; ausência de patente não permite modificações.

| Categoria | Patente(s) equivalente(s) |
|---|---|
| Civil | nenhuma |
| Operativo | Agente, Operador |
| Veterano | Experiente, Veterano |
| Elite | Força Tarefa, Força Tarefa Especial, Operações Especiais |
| Lendário | Líder Operacional |

```jsonc
{
  "identidadeNarrativa": {
    "nome": "...",
    "funcao": "..."                     // propósito operacional / relevância no arco
  },
  "categoria": "VETERANO",              // CategoriaNpcEnum: CIVIL|OPERATIVO|VETERANO|ELITE|LENDARIO — teto de poder
  "nivel": 8,                           // 0–20; funciona como Proficiência (ataque, Defesa, DT)
  "cooperacao": 6,                      // 0–10, estado ATUAL — mutável em jogo pelas regras padrão, não fixo pós-criação
  "competencias": ["luta", "medicina", "sentidos"], // Veterano: 3 escolhas; ausência é legado
  "modificadoresTeste": { "medicina": 2 }, // resultado; ausência por atributo = 0
  "dadosTeste": { "medicina": -1 },     // pool D20; não altera o atributo base nem o D6
  "atributos": {                        // mesmos 10 campos do jogador; cap por Categoria arbitrado por shared/regras (Veterano: 4)
    "forca": 2, "destreza": 3, "luta": 4, "pontaria": 2, "vigor": 3,
    "intelecto": 2, "medicina": 1, "sentidos": 1, "social": 1, "vontade": 2
    // só a Categoria Civil trava Luta/Pontaria em 0 por padrão; exceção justificada (ex-militar) desbloqueia manualmente
  },
  "vidaMaxima": 245,                    // snapshot: Base(25) + (Nível 8 + VIG 3) × Multiplicador(20) da Categoria (m3-10: editável depois)
  "vidaAtual": 245,
  "condicoes": { "morrendo": false },  // m4-07: ativa ao chegar a 0; cura não remove sozinha
  "defesaBase": 18,                     // snapshot: 10 + Nível (m3-10: editável depois)
  "bloquear": 21,                       // snapshot: Defesa Base + VIG
  "esquivar": 21,                       // snapshot: Defesa Base + DES
  "patenteEquivalente": "VETERANO",     // PatenteEnum escolhida pelo mestre dentro da faixa da Categoria; ausente = sem modificação
  "inventario": [                       // CarrinhoItemDto (shared/regras/compras), sem amplificadores; ausente/[] = sem equipamento
    { "nome": "Pistola Padrão", "categoria": "ARMAS_DE_FOGO", "custo": 300, "peso": 1,
      "quantidade": 1, "guardada": false, "modificacoes": [] }
  ],
  "energia": {                          // modelo depende da Categoria; maxima/atual 0 e recarga null para Civil
    "maxima": 21,                       // Veterano = Reserva Fixa: 12 + DES × 3; Elite/Lendário usam Pool + Recarga
    "atual": 21,
    "recargaPorTurno": null             // só Elite/Lendário (modelo Pool + Recarga); null nos demais
  },
  "sanidade": {                         // esquema análogo a estado.sequelas/traumas do jogador; efeito a critério do Mestre
    "sequelas": [], "traumas": []
  },
  "habilidades": [
    { "nomeNeutro": "Disparo de Supressão", "nomeNarrativo": "Cabeça Abaixada", // narrativo opcional
      "tipo": "ATIVA",                  // PASSIVA | ATIVA
      "custoEnergia": 4,                // só Ativas; ausente/null em Passiva
      "descricao": "...", "restricao": null }
  ],
  "condutaCombate": {                   // roteiro "Conduta de Combate" do guia
    "gatilhosFuga": "...",
    "prioridadesAlvo": "...",
    "reacaoFerimentoSevero": "..."
  },
  "anotacoes": "..."                    // opcional, mesmo tratamento privado do jogador (dono/mestre)
}
```

**DT de atributo não é persistida.** Diferente dos `derivados.dtAtributo` do jogador (um único
valor stored), a DT de um NPC é `10 + Nível + (Atributo × 2)` e varia por **qual** atributo o
contexto exige (Vontade para manipulação, VIG para pressão física…) — `shared/regras/npc` calcula
sob demanda, nunca persiste um valor único.

Contrato em `shared/src/dtos/ficha/ficha-npc.dtos.ts`, exportado por `./dtos/ficha`, como
interfaces readonly sem class-validator. Reusa `FichaAtributosDto`, `FichaSequelaDto` e
`FichaTraumaDto`. `CategoriaNpcEnum` e `HabilidadeTipoNpcEnum` são enums de conteúdo JSONB,
sem tabela `tipo_*`. O tipo de habilidade é próprio do NPC para excluir `GATILHO` em compilação:
uma Passiva condicional continua `PASSIVA`, conforme o guia.

O contrato não adiciona marcador de exceção Civil: o motor valida o cap sem bloquear
Luta/Pontaria autorizadas pelo mestre (`m4-06`). A `m4-07` acrescenta
`condicoes?: FichaNpcCondicoesDto`, com `morrendo: boolean`; ausência em documento anterior
equivale a `false`. Criação/edição/ajuste de Vida usam `shared/regras/npc.resolverMorrendo`:
Vida ≤ 0 ativa a condição, cura mantém a condição, remoção explícita exige Vida positiva.
Testes de Vigor por turno e socorro continuam narrativos; não se herdam Machucado,
Inconsciente ou lesões de agente. O estado é lido pelos resumos e pelo Encontro na ficha,
sem segunda cópia no combatente.

A API própria usa `FichaNpc*Dto` de `ficha-npc-operacao.dtos.ts`, sem herança de DTOs de negócio:
`POST /ficha/npc`, `GET/PUT /ficha/npc/:id` e `PATCH /ficha/npc/:id/vitalidade`.
Criação exige mestre e define a posse pela sessão; leitura/edição reusam a matriz de permissões
e o documento mantém snapshots editados. Imagem, concessão, exclusão, duplicação e atribuição
reusam os endpoints genéricos. O campo relacional `oculta` não substitui concessão no NPC:
jogador vê apenas mediante acesso explícito, independentemente desse campo.
