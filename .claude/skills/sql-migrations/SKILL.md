---
name: sql-migrations
description: >
  Escrever migration, decidir onde um dado novo vive (coluna, tabela tipo_* ou JSONB dados) e
  escrever consulta no banco. Use ao criar ou alterar tabela, coluna, índice, constraint ou enum de
  coluna, ao preencher dado antigo, ao mexer em repository ou em `*.entidade.ts`, e ao rodar
  db:migrate ou db:rollback — mesmo sem a palavra "migration". Erro aqui é o que não se desfaz em
  produção.
---

# Migrations e SQL — ContratadosRPG

> A regra vive em `docs/SYSTEM.SPEC.md` §10 (vence em conflito), `docs/SCHEMA.md`, `backend/PADRAO.md`
> e `backend/src/core/generics/generics.md`; esta skill traz a ordem e as armadilhas. Número de
> migration escrito em documento está velho: veja o diretório.

## 0. O que não se faz

- O banco do `.env` é o **banco de trabalho do autor**. Teste numa cópia (§5).
- **Nunca `db:reset:dev`** sem pedido: ele apaga o volume inteiro do Postgres, com todos os bancos.
- **`db:rollback` desfaz o último lote inteiro**, não só a última migration, e o `-- DOWN` apaga
  coluna e tabela com o que houver nelas.
- **Push na `master` aplica as migrations pendentes em produção sozinho** (`cloudbuild.yaml` e
  `render.yaml`). Levar para a `master` é decisão do autor.

## 1. Onde o dado vive

| Dado | Lugar |
|---|---|
| identidade, posse, permissão da ficha | coluna de `ficha` |
| conteúdo do jogo | JSONB `ficha.dados`, contrato em `shared/` e `SCHEMA.md` |
| enum de coluna (filtro, ligação) | tabela `tipo_<tabela>_<complemento?>` + coluna `<nome dessa tabela>_id` |
| enum de conteúdo do jogo | enum TS em `shared/src/enums/`, sem tabela |

Mudar o formato de `ficha.dados` na 5.0.0 não é migration: skill `regras-do-jogo`.

## 2. Escrever a migration

`backend/src/database/migrations/NNNN - Frase em português.sql`. O número:

```bash
ls backend/src/database/migrations/ | sort | tail -3
```

Outra sessão pode ter criado uma agora (`git status`). **Migration já aplicada em algum banco não se
edita nem se renomeia**: corrija com uma nova.

- `-- UP` e `-- DOWN`; nunca `BEGIN`, `COMMIT` nem arquivo `.ts`.
- `-- NO TRANSACTION` (logo após `-- UP`) só para o que não roda em transação, como
  `CREATE INDEX CONCURRENTLY`, sozinho no arquivo.
- **O `?` vira parâmetro**, mesmo em migration: no lugar do operador JSONB `?`, use `jsonb_exists`.

Tabela nova leva:

- `id` e as quatro colunas da `BaseEntity`, sem `DEFAULT`;
- o gatilho `trg_<tabela>_updated_date` com `fn_set_updated_date`. **Sem ele o `updated_date` nunca
  muda**: a genérica conta com o gatilho;
- ligação com o nome `<tabela>_id`: é por ele que a genérica faz o `JOIN`;
- `identificador`, se a tela mostra a coisa (`SCHEMA.md`, "Identificador público"; entre lá na
  lista). Tabela `tipo_*` e de ligação ficam sem. É o único `DEFAULT` permitido;
- nomes com prefixo: `pk_`, `fk_`, `uix_`, `ix_`, `chk_` (não `ck_`), `trg_`, `fn_`.

Não entra CHECK, gatilho nem índice para conferir regra do jogo (§10.2.13). Filtro ou ordem em tabela
que cresce pede índice, medido com `EXPLAIN ANALYZE` num banco cheio (§10.2.14).

Exemplos: `0048` (tabela `tipo_*`, coluna nova, dado antigo), `0050` (tabela nova, anterior ao
`identificador`) e `0054` (índices).

## 3. A API antiga continua gravando

Na publicação, a migration roda **antes** de a API nova assumir. A anterior grava no schema novo por
um tempo, e continua no ar se a nova falhar:

- coluna nova em tabela que existe **aceita vazio**; a API nova trata o vazio;
- tirar ou tornar obrigatória fica para uma publicação **seguinte**; antes do `NOT NULL`, preencha de
  novo o que a API antiga gravou nesse intervalo;
- **renomear não se faz com `RENAME`**: coluna nova, cópia, a API grava nas duas, cópia de novo, e só
  depois a antiga sai. Se a antiga é `NOT NULL`, a API continua gravando nela até ela sair;
- preencher dado antigo inclui os excluídos e desliga o gatilho de `updated_date` durante a marca,
  senão tudo parece editado agora (ver `0048`).

## 4. O código que lê e grava

Veja qual classe o repositório estende: a lista de features no padrão do `PADRAO.md` não garante a
genérica (`rolagem` está nela e escreve SQL).

**`GenericRepository`**, com a entidade: coluna nova entra em `campos`
e nos DTOs. Enum de coluna se declara como `"tipo_x.codigo"`, e a genérica traduz. O `JOIN` dela é
interno: com a ligação vazia, **a linha some do resultado**. Filtro em `principais` precisa de índice,
e a lista inclui `"id"`, senão `criar` e `alterar` falham ao reler o que gravaram. Consulta própria é
um método a mais no repositório.

**`BaseRepository`**, com SQL escrito, enquanto não é juntado na genérica (o repositório é para ser um só). A tradução
`codigo ↔ id` está em `encontro.repository.ts`.

Em todo SQL escrito à mão: `:nomeParametro`, nunca `?` nem valor interpolado; `INSERT ... SELECT ...
RETURNING`, nunca `VALUES`; `is_deleted = false` em **cada** tabela lida; nunca `DELETE`.

Depois da coluna, percorra: `SCHEMA.md`, DTOs (`npm run dtos:gerar --workspace=backend`) e o
`seed-dev.ts`. Procure o nome dela em **todo** o `backend/` (inclusive `tools/`): SQL é texto, e
`SELECT`, `WHERE` ou lista de colunas esquecidos não dão erro de compilação.

## 5. Testar numa cópia

Antes de aplicar no banco do autor. Troque `postgres` e `contratados_rpg` pelos do `.env` se forem
outros. No Git Bash:

Criar a cópia (a sobra de um teste anterior é apagada):

```bash
docker exec contratados-rpg-postgres dropdb -U postgres --if-exists contratados_rpg_prova &&
docker exec contratados-rpg-postgres createdb -U postgres contratados_rpg_prova &&
docker exec contratados-rpg-postgres bash -c "set -o pipefail; pg_dump -U postgres contratados_rpg | psql -q -v ON_ERROR_STOP=1 -U postgres contratados_rpg_prova"
```

Ida, volta e ida, conferindo a tabela depois de cada uma:

```bash
DB_NOME=contratados_rpg_prova npm run db:migrate
docker exec contratados-rpg-postgres psql -U postgres -d contratados_rpg_prova -c '\d nome_da_tabela'
DB_NOME=contratados_rpg_prova npm run db:rollback
DB_NOME=contratados_rpg_prova npm run db:migrate
```

Só então apagar:

```bash
docker exec contratados-rpg-postgres dropdb -U postgres contratados_rpg_prova
```

`DB_NOME=` vale só na linha em que está, e vence o `.env`. Depois, `npm run db:migrate` no banco de
trabalho, avisando o autor (ele aplica todas as pendentes). Produção: confira que rodou
(`docs/DEPLOY.md`).

## Antes do commit

Número livre → `-- UP` e `-- DOWN` → prefixos → gatilho e `identificador` → API antiga sobrevive →
ida, volta e ida na cópia → `SCHEMA.md` e quem grava na tabela atualizados.
