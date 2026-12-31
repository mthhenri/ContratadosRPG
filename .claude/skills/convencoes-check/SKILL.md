---
name: convencoes-check
description: >
  Revisar diff, conferir convenções, checar padrão e nomenclatura antes de commitar, fechar uma
  task ou declarar uma alteração pronta. Use ao revisar mudanças, fazer passe final, conferir SQL,
  DTO, nome de método, enum, controller, formulário Angular ou SCSS — mesmo quando o pedido só
  disser "confira".
---

# Convenções Check — passe final do diff

> As regras vivem em `docs/CONVENTIONS.md` (sobretudo "Proibições — Resumo Rápido"),
> `backend/PADRAO.md`, `docs/SYSTEM.SPEC.md` e `CLAUDE.md`; esta skill só faz da revisão um passe
> repetível. Passe mecânico limpo não substitui ler o diff, os testes nem o gate visual.

## 1. O recorte: só o que é desta tarefa

```bash
git -c core.quotepath=false status --short -uall
```

Sem `-uall`, pasta nova aparece só como `?? pasta/`; sem o `quotepath`, nome com acento sai
embaralhado. **Commit já feito** não aparece aqui: veja [`references/buscas.md`](references/buscas.md).

- **Outra sessão pode estar editando o mesmo checkout.** Da lista, separe os arquivos que **você**
  mudou. Não revise, formate nem corrija o resto. Arquivo que as duas mudaram: revise só o seu trecho
  e avise. Erro de lint vindo do trabalho dela se relata, não se conserta.
- Arquivo novo (`??`) entra no recorte, e o `git diff` não o mostra.
- Antes de `--staged` ou de um commit, confira `git diff --cached --name-only`: pode haver arquivo
  dela preparado.
- Violação que já existia, num arquivo seu ou não, vai para `docs/context/PROBLEMS.md` com caminho e
  impacto. Não entra no diff. Auditar o repositório inteiro só a pedido.

## 2. A máquina primeiro

| Quando | Rode, nesta ordem |
|---|---|
| mudou `shared/` | `npm run build --workspace=shared`: backend e sites leem o `shared/dist` |
| mudou um DTO | `npm run dtos:gerar --workspace=backend` |
| em cada workspace mexido | `npm run lint --workspace=<nome>` |
| sempre, antes de fechar | `npm run repo:verificar`; antes do commit, com `-- --staged` |

Falha que já existia se relata à parte. **O lint só cobra o `PADRAO.md` nas pastas listadas em
`backend/eslint.config.mjs`**: feature nova ou convertida entra na lista, senão passa verde sem seguir
o padrão. Build e testes, skill `task-flow`.

Depois rode as buscas de [`references/buscas.md`](references/buscas.md) nos arquivos do recorte. Todo
acerto é violação, exceção ou falso positivo explicado, nunca correção automática.

## 3. Ler o diff

O que nenhuma busca prova:

**Nomes**
- método sai do nome do DTO, sem a entidade da própria classe (`CONVENTIONS.md`, "Métodos");
- DTO que sai da API leva `Web`, e não nasce `Interno` novo (skill `dto`);
- cada uso com o seu DTO, e a variável com o nome dele.

**API** (`PADRAO.md` §7, que é a lista completa)
- comentário e linha em branco em cada passo; nenhum texto solto nem `throw new Error`;
- controller sem regra, `if` ou `try/catch`;
- primitivo em assinatura de service ou repository; DTO de negócio herdando outro;
- permissão fora da service dona; escrita recebida por WebSocket; query de um assunto no
  repositório de outro.

**Regra e tela**
- conta do jogo fora de `shared/src/motores/` (skill `regras-do-jogo`);
- controle sem o primitivo de `shared/ui/` e os inputs dele, ou bloco BEM de primitivo copiado;
- mudança visual pede `design-fidelity` e `verify`: esta skill não vê a tela.

SQL pede também a skill `sql-migrations`.

Confira ainda que a alteração atende a spec, e só a spec.

## 4. Fecho

Registre no relato: o recorte, o que o lint e as buscas acusaram, o que foi para `PROBLEMS.md` e o
que ficou sem conferir. Não declare pronto o que tem verificação obrigatória pendente.
