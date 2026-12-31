---
name: verify
description: >
  Levantar o stack real (Postgres + NestJS + Angular) e dirigir a aplicação de verdade, no site da
  4.1.4 ou no da 5.0.0. Use para verificar, testar ao vivo, rodar o app, "ver funcionando", tirar
  screenshot, montar um cenário com mestre e jogador, conferir uma resposta da API no navegador ou
  provar que o tempo real chega sem recarregar.
---

# Verificação ao vivo — ContratadosRPG

Teste e lint não substituem ver rodando. Antes de capturar, ache a spec dona: captura, log, dump e
script temporário em `.artifacts/<tarefa>/`; o relatório textual em `docs/specs/<estado>/<tarefa>/`
(`SYSTEM.SPEC.md` §3.1). O relatório diz o resultado e o limite sem depender de imagem local.

## 1. O que o autor já tem no ar

O autor costuma deixar o backend (3100) e um site rodando, e o banco local é o dele.

```bash
netstat -ano | grep LISTENING | grep -E ":(3100|4300|4301) "
```

- **Reaproveite o que está no ar.** Não suba um segundo `nest --watch` no mesmo checkout: já derrubou
  o backend do autor.
- **Nunca `npm run db:reset:dev` sem ele pedir:** apaga o volume do Postgres, sem cópia.
- Se precisar derrubar ou reiniciar algo que você não subiu, peça antes.
- O que você criar fica no banco dele: use nomes que se reconheçam (`verif-...`).

## 2. Qual site

| | `frontend/` (4.1.4) | `frontend-v5/` (5.0.0) |
|---|---|---|
| Subir | `npm run frontend:dev` (4300) | `npm run frontend-v5:dev` (4301) |
| Quem entra | qualquer conta | só tester ou admin (a API confere) |
| Sessão no navegador | `contratados-rpg.sessao` | `v5:contratados-rpg:sessao` |
| Cabeçalho no REST | nenhum | `X-Motor-Regras: V5` |
| Criar ficha de agente | `POST /ficha` | `POST /ficha/agente` |

Nos dois: campanha em `/campanhas/:id`, ficha em `/fichas/:id`. Criar ficha pela tela:
`/campanhas/:campanhaId/ficha/nova` na 4.1.4; `/fichas/nova` na 5.0.0, que liga à campanha depois
(`PUT /ficha/:id/campanha`). Sem o cabeçalho, a API entende 4.1.4, e campanha de um motor não
aparece no outro.

## 3. Subir o que falta

Só o que não está no ar. Com o backend do autor rodando, o build do `shared` só se você mexeu nele, e
a migration só se a sua mudança tem uma, avisando: as duas alcançam o que ele está usando.

```bash
npm run db:up
npm run build --workspace=shared
npm run db:migrate --workspace=backend
npm run backend:dev
```

Depois o site da tabela. **DTO ou regra nova em `shared/` pede o build do `shared`**: o backend lê o
`shared/dist`, e o `nest --watch` não vê `shared/src`. Sintoma: testes passam e a rota responde 404,
ou o watcher acusa `TS2724: has no exported member`. DTO mudado pede também `dtos:gerar` e
`openapi:gerar-contratos` (os dois com `--workspace=backend`), e rota de prefixo novo, uma entrada no
`proxy.conf.json` de cada site.

**Porta própria** (o `ng serve` no ar é anterior a um `npm install` ou a uma regra de proxy), com
mudança só de tela: copie o `proxy.conf.json` do site para `.artifacts/<tarefa>/`, na raiz, ponha
`"headers": {"origin": "http://localhost:4300"}` em cada entrada e rode, na pasta do site,
`npx ng serve --port 4310 --proxy-config ../.artifacts/<tarefa>/proxy.conf.json`. Sem o `origin` reescrito, todo `PUT`/`POST` volta
**500** (CORS recusa a porta), com as telas carregando normalmente.

## 4. Montar o cenário

`npm run db:seed:dev` cria contas de teste, campanhas e fichas **da 5.0.0**. Na "Campanha do Codex",
`codex.dev` é o mestre e `jogador.stub.1` tem ficha. A senha está em `SENHA_CONTAS_DEV`, em
`backend/tools/database/cenario-dev.ts`.

**O seed reescreve o que é dele:** as fichas do cenário voltam ao começo, e campanhas, papéis,
documentos e senhas das contas de teste são regravados. Se as contas já existem, entre com elas sem
rodar. Se precisar rodar de novo, pergunte antes.

As contas nascem comuns. Para o site da 5.0.0, promova **todas as que for usar** e só então faça
login:

```bash
docker exec contratados-rpg-postgres psql -U postgres -d contratados_rpg -c \
  "UPDATE usuario SET tipo_usuario_id = (SELECT id FROM tipo_usuario WHERE codigo = 'TESTER') WHERE login IN ('codex.dev', 'jogador.stub.1')"
```

Para a 4.1.4, monte por REST, com contas `verif-`: `/autenticacao/registro`, `/autenticacao/login`,
`POST /campanha`, `POST /campanha/entrar` com `codigoConvite`. A ficha, crie pela tela: `POST /ficha`
pede os `dados` inteiros.

## 5. Dirigir

Playwright é **global**, não está em `node_modules`:

```js
const raiz = require('child_process').execSync('npm root -g').toString().trim();
const { chromium } = require(require.resolve('playwright', { paths: [raiz] }));
```

Entrar sem passar pela tela: grave na chave do site o `dados` da resposta do login, não o envelope
(`{ sucesso, dados, mensagem }`). O `token` precisa ficar na raiz, e o `tipo` vai junto.

```js
await contexto.addInitScript(([chave, sessao]) => localStorage.setItem(chave, sessao),
  ['v5:contratados-rpg:sessao', JSON.stringify(resposta.dados)]);
```

- **Provar "sem recarregar":** plante `window.__sentinela` antes; se a página recarregou, sumiu.
- **Janela externa** (`window.open`): `page.waitForEvent('popup')` devolve a janela, e
  `popup.close()` a fecha de verdade.
- Na 4.1.4, `.ficha-ident__nome` é o codinome e `[aria-label="Aumentar vida"]` / `"Reduzir vida"`
  ajustam a Vida. No site novo, leia a página antes de escolher seletor.
- Tempo real e reconexão: [`references/tempo-real.md`](references/tempo-real.md).
- Bug que muda com o navegador (barra de rolagem, `@supports`):
  [`references/navegadores.md`](references/navegadores.md).

## 6. Tamanhos

Sempre estes, nunca a janela padrão:

| Tamanho | Para quê |
|---|---|
| `360×800` | celular de referência |
| `960×1080` | tela dividida, ao lado de mapa ou chamada |
| `1366×768` | notebook: acha corte por altura fixa |
| `1920×1080` | Full HD |

No site da 5.0.0, a ficha, a campanha e o combate também em `1920×890` (sem rolar a página). Os
pontos de quebra e o que comparar estão na skill `design-fidelity`.
