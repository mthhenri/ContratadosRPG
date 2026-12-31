---
name: task-flow
description: >
  Conduz uma tarefa do início ao fecho auditável: abrir a spec, implementar o que ela define, rodar
  testes, lint e build, registrar em docs/context/ e commitar. Use ao começar uma tarefa, implementar
  a spec, concluir, fechar, atualizar o contexto, registrar no histórico, anotar um problema ou uma
  ideia, ou commitar — não só quando a palavra "spec" aparece.
---

# Fluxo de tarefa — abrir, implementar, conferir, fechar

> A regra vive em `CLAUDE.md` ("Fluxo orientado por especificação" e "Gate obrigatório") e em
> `docs/SYSTEM.SPEC.md` §3.1, que vencem. Esta skill traz a ordem e os comandos.

## 1. Abrir

- `git status` primeiro: **outra sessão pode estar trabalhando nesta pasta**. O que ela mudou não é
  seu.
- Trabalhe no branch em que está. `master` é produção, e levar algo para lá é decisão do autor.
- Mova a spec de `docs/specs/backlog/` para `active/`, com a pasta de anexos. Sem spec, escreva uma
  com `docs/specs/TEMPLATE.spec.md` antes do código. Retoque do autor numa entrega ainda aberta
  continua na mesma spec.
- Spec de milestone ou guarda-chuva se quebra em tarefas numeradas antes. `done/` e `discarded/` não
  são fila.
- Planos, design, revisão e verificação vão em `docs/specs/<estado>/<tarefa>/`, mesmo que outra
  skill sugira outra pasta. Capturas e saídas brutas em `.artifacts/<tarefa>/`.
- Procure a área em `docs/context/PROBLEMS.md`, `SISTEMA.md` e `MEMORY.md`.
- Ideia de `IDEAS.md` que ganhou spec passa de "Abertas" para "Promovidas" já aqui.

## 2. Implementar

Só o que a spec define. Achado fora dela vai para `PROBLEMS.md` (defeito) ou `IDEAS.md` (melhoria).

| Vai mexer em | Skill |
|---|---|
| código | `padrao-codigo`; DTO, `dto` |
| banco | `sql-migrations` |
| conta ou regra do jogo | `regras-do-jogo` |
| tela | `design-fidelity` |
| coisa usada em vários lugares | `gerenciamento-de-impacto` |
| evento, WebSocket | `tempo-real` |

## 3. Conferir

Mudou `shared/`: **primeiro** `npm run build --workspace=shared`, e confira também quem o usa
(`backend`, `frontend` e `frontend-v5`), mesmo sem ter mexido neles. Nos demais casos, o workspace
mexido:

| O quê | Comando |
|---|---|
| teste focado, `shared` e `backend` | `npm run test --workspace=<w> -- <arquivo>` |
| teste focado, os dois sites | `npm run test --workspace=<w> -- --include=<arquivo>` |
| suíte, no fecho | `npm run test --workspace=<w>` |
| lint | `npm run lint --workspace=<w>` (no `backend`, confere também os tipos) |
| build, no fecho | `npm run build --workspace=<w>` |
| tipos dos testes do `shared` | `npm run typecheck --workspace=shared` (já há erros: `P-152`) |

- **O CI só roda em pull request (ou à mão), e não compila o backend nem os sites.** No trabalho
  direto no branch, o que você não rodar ninguém roda.
- Falha de ambiente conhecida, antes de achar que quebrou: os testes dos sites pedem
  `NODE_OPTIONS=--no-experimental-webstorage` (`P-138`); veja também `P-144`, `P-151` e `P-154`.
- Com o backend do autor no ar, avise antes: o build do `shared` chega nele, e o do `backend` apaga e
  refaz o `dist`.
- Tela: skill `verify`, nos viewports do `CLAUDE.md`. Teste verde não substitui.
- Passe final: `convencoes-check`. Mudança de risco pede o `revisor` (skill `orquestracao`).

Falha que já existia se relata separada, e não se conserta de passagem.

## 4. Fechar

1. `verificacao.md` na pasta da tarefa: comandos e resultados, viewports e estados, comparação
   visual, achados e limites. Depois, spec e anexos para `done/`, corrigindo os ponteiros. **Só com
   todo critério cumprido**: faltando um, a spec fica em `active/` com a pendência escrita no
   relatório, e os passos abaixo valem do mesmo jeito.
2. `HISTORY.md`, bloco **no topo**: `## AAAA-MM-DD — <assunto>: <resumo>`, com o que mudou e por quê,
   os testes em número, o que foi visto ao vivo e o que não foi.
3. `CONTEXT.md` (estado e próxima tarefa, "Onde estamos" e a seção afetada) e `SISTEMA.md` (como a
   área funciona), **substituindo** o texto velho. Sem bloco datado. O `CONTEXT.md` tem teto de cerca
   de 400 linhas: o que passar disso é do `HISTORY.md` ou do `SISTEMA.md`.
4. `PROBLEMS.md`: sai o que foi corrigido (o relato fica no `HISTORY.md`); entra o que apareceu.
5. `MEMORY.md`: só se algo mudou de lugar. É ponteiro, não cópia.
6. Mudou `CLAUDE.md` ou uma skill: repita em `AGENTS.md` ou `.agents/skills/`.
7. `npm run repo:test` e `npm run repo:verificar`.

No relato ao autor: o que foi verificado e o que ficou pendente.

### Formatos

Número novo é o maior já usado mais um, e número removido não volta:

```bash
grep -ohE "P-[0-9]{3}" docs/context/PROBLEMS.md docs/context/HISTORY.md | sort -u | tail -1
grep -ohE "I-[0-9]{3}" docs/context/IDEAS.md | sort -u | tail -1
```

O bloco de cada um está no cabeçalho de `PROBLEMS.md` (`P-0NN`) e de `IDEAS.md` (`I-0NN`): copie de
lá, um item por campo.

Trabalho que chegou por PR, fora do fluxo, também vai para o `HISTORY.md` (`IDEAS.md` `I-003`).

## 5. Commit, só quando o autor pedir

- `git add <seus arquivos>`, **nunca `-A`**. Confira com `git diff --cached --name-only`.
- Arquivo que as duas sessões mudaram (o `HISTORY.md`, por exemplo): pergunte ao autor se vai
  inteiro, com o trecho dela, ou fica de fora.
- O índice é um só: se já houver arquivo dela preparado, commite por caminho
  (`git commit -- <seus arquivos>`) e avise.
- `npm run repo:verificar -- --staged`.
- Mensagem `tipo(escopo): frase` em português, como no `git log`, com o `Co-authored-by:` do agente.
  Confira com `git log -1` que o trailer ficou.
