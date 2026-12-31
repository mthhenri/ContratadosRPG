---
name: publicar-versao
description: >
  Fecha e publica uma versão do sistema: decidir o número (v1.15.0), escrever os patchnotes / notas
  de versão / changelog em linguagem de jogador, atualizar a versão nos pacotes e subir na master,
  que cria a tag e publica a nota no R2. Use ao pedir "publicar versão", "lançar versão", "fechar
  release", "subir versão", "escrever patchnotes", "atualizar a nota da versão", "bumpar a versão",
  "corrigir uma nota já publicada" ou "a versão da topbar está errada" — mesmo sem a palavra
  "versão" se o pedido for contar aos usuários o que mudou. Publicar um livro na Oficina ou a versão
  das regras (4.1.5, 5.0.0) não é isto. O push na master publica e faz deploy: só o autor manda subir.
---

# Publicar versão — número, nota, master

> A decisão de produto vive em `docs/specs/done/patchnotes-versao-sistema.spec.md` — em conflito, a
> spec vence e esta skill é corrigida (vale a decisão 1 **revisada**; trechos dela ainda falam em publicação
> local). Aqui: **ordem de execução**, **checklist** e **armadilhas**.

## Onde cada coisa vive

- **Versão (fonte única):** `version` do `package.json` da raiz. `npm run versao:sincronizar` alinha os
  workspaces e o lock e gera `shared/src/versao.ts` (`VERSAO_SISTEMA`, na topbar e em `GET /health`).
  `shared/src/versao.spec.ts` falha se divergir, **mas não confere o `frontend-v5`**.
- **Nota:** `docs/patchnotes/<versao>.md`, **versionada no git**; o R2 é a cópia servida ao público
  (`patchnotes/<versao>.md` + `indice.json`). Formato: `references/linguagem-de-jogador.md`.
- **Automação:** `.github/workflows/versao.yml` (+ `scripts/ci/publicar-versao.mjs`), a cada push na
  `master`: se alguma nota ou o `package.json` mudou, ou falta tag, publica **todas** as notas da pasta e
  cria as tags que faltam (a vigente no commit do push, as retroativas no `commit:` da nota).
- **Reserva:** *Actions → Versão e patchnotes → Run workflow* ("Republicar todas as notas" força). O
  `npm run patchnotes:publicar` local grava onde o `.env` da raiz mandar (normalmente `local`, em
  `backend/uploads`, **não** em produção).

## De onde sai a versão

Sai da **`master`**, que é o site no ar. O que está só na `contratados-5` não entra na nota nem leva o
bump; publicar a 5.0.0 é a m12-08, com passo a passo próprio. Se a pasta está em outra branch, suja ou
com outra sessão, **não troque de branch**: trabalhe num worktree da `master`. A `contratados-5` recebe o bump
quando a `master` for trazida para ela (decisão do autor); ali, rode `npm run versao:sincronizar`, que também
alinha o `frontend-v5`.

```bash
git worktree add ../ContratadosRPG-versao master   # depois, npm install dentro dele
git worktree remove ../ContratadosRPG-versao       # ao terminar
```

## Ordem de execução

1. **Situar.** `git fetch --tags origin`; `git rev-list --left-right --count master...origin/master` deve
   dar `0 0`. Última versão: `git describe --tags --abbrev=0 --match 'v*' origin/master`.
2. **O que mudou.** `git log <última-tag>..origin/master --no-merges --format='%ad %s' --date=short` e, para
   o porquê, o `docs/context/HISTORY.md` **da `master`** (por data ou código da task, não o arquivo inteiro). Sem commit
   que o jogador perceba, não há versão: diga isso ao autor.
3. **Não acumule um mês numa versão só.** Intervalo grande: proponha **várias** versões por fronteira de
   commits, cada nota retroativa com `commit:` do último commit da fronteira.
4. **Propor o número e pedir confirmação.** Funcionalidade nova visível → *minor*; só correção → *patch*;
   quebra de uso existente → *major*. **Nunca suba o major sem o autor pedir.**
5. **Redigir a nota** em `docs/patchnotes/<versao>.md`. `data` é o dia da publicação; o `**Período:**` cobre as
   datas dos commits, e a data de cada item diz em que versão ele cai. Como o push publica a pasta inteira, **rascunho que não deve sair não é commitado**.
6. **Mostrar ao autor o texto e esperar aprovação.** Ele revisa a nota, não o commit.
7. **Versão nos pacotes.** Edite `version` na raiz → `npm run versao:sincronizar` → confira `git diff --stat`
   (o `package.json` da raiz e o de cada workspace, o lock, `versao.ts`) →
   `npm run build --workspace=shared` e `npm run test --workspace=shared`.
8. **Validar a nota.** Só confere o formato: o índice que aparece é o local, não o de produção. O worktree não
   tem `.env`, por isso o provedor vai na frente:

    ```bash
    ARMAZENAMENTO_PROVEDOR=local npm run patchnotes:publicar -- --dry-run docs/patchnotes/<versao>.md
    ```

9. **Registrar e commitar** `chore(versao): vX.Y.Z` **direto na `master`** (nota, pacotes, lock, `versao.ts`
   e o bloco no topo do `HISTORY.md`), com o trailer de coautoria e, antes, `npm run repo:verificar -- --staged`. **Sem tag local**: a tag nasce no
   workflow.
10. **Simular o push**, já com o commit feito (deve dizer "sim" e criar a tag no commit novo; as linhas
    "tag ignorada" das notas antigas são normais):

    ```bash
    GITHUB_SHA=$(git rev-parse HEAD) GITHUB_EVENT_BEFORE=$(git rev-parse origin/master) \
      node scripts/ci/publicar-versao.mjs --dry-run
    ```

11. **Push, só quando o autor pedir.** Ele dispara o workflow (R2 e tag), o Cloud Build (**aplica as
    migrations e troca a API**) e a Cloudflare (site). Mostre antes `git log --oneline origin/master..master`:
    tudo dali vai junto.
12. **Conferir:** a execução em Actions, `GET <api>/patchnote/<versao>` e a página `/patchnotes/<versao>`. A
    `<api>` é o `apiBase` de `frontend/src/environments/environment.production.ts`.

## Checklist da nota (antes de mostrar ao autor)

- [ ] Nenhum nome de arquivo, rota, tabela, migration, sigla (`P-0NN`, `I-0NN`, `m9-13`) nem termo técnico.
- [ ] Cada item diz o que o jogador/mestre **passa a poder fazer** ou **deixa de sofrer**, e já está no ar.
- [ ] Explica em vez de só listar; vários commits do mesmo recurso viram **um** bloco; grupo vazio não entra.
- [ ] Tem o parágrafo de abertura com o `**Período:**` e o `# RESUMO…` final.
- [ ] `titulo` até 120 caracteres e texto até 50.000; `versao` = a da raiz; `data` real; `commit:` só em
      nota retroativa.

## Armadilhas de campo

- **Sem nota, sem versão.** Se o `package.json` sobe e falta a nota, o workflow falha (`::error::`) antes
  de publicar ou taguear.
- **Cache de 24 h no backend, por instância do Cloud Run.** O deploy o esvazia, mas se a revisão nova
  receber acesso **antes** de o workflow publicar, o índice antigo fica preso. O `ADMIN` tem o botão de
  atualizar no cabeçalho de `/patchnotes` (vale só para a instância que responder); se persistir, rode de
  novo o trigger do Cloud Build. Localmente, reinicie a API.
- **Corrigir uma nota publicada:** edite o `.md`, commite na `master` e, com o aval do autor, suba: o
  workflow republica a versão.
- **Simular o workflow sem `GITHUB_EVENT_BEFORE`** sempre diz que publicaria: não prova nada.
- **Segredos:** sem os cinco `ARMAZENAMENTO_R2_*` em Actions, ou com "Read and write" desligado, o workflow
  falha (`docs/DEPLOY.md`, "Versão e patchnotes"). Credencial nunca em arquivo versionado, log ou commit.
- **Tag retroativa** exige `commit:` na nota, de um commit que exista; o workflow não move tag já criada
  (apagar e recriar é ação do autor).
- **Versão divergente:** rode `npm run versao:sincronizar`, nunca edite `versao.ts`.
- **Caminhos** de `patchnotes:publicar` valem a partir de onde você digitou (usa `INIT_CWD`).
