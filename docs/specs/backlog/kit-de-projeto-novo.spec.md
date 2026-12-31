# kit-de-projeto-novo.spec.md

> Task solta, pedida pelo autor em 31/12, no lugar do kit `docs/generic_base/`, removido por estar desatualizado.
> **Conversar antes de implementar:** o escopo abaixo é o ponto de partida, não está fechado. Cobre a `I-066`.

## Objetivo

Um kit para começar um projeto novo já com o jeito de trabalhar daqui: as skills, a arquitetura, os padrões de código
e o **core** técnico que vale compartilhar entre os projetos.

## Entregáveis

> Planos, propostas, auditorias e relatório da task: pasta `kit-de-projeto-novo/` ao lado desta spec.

1. **Skills**, na versão revisada em 31/12, sem o que é do jogo: `task-flow`, `padrao-codigo`, `dto`,
   `convencoes-check`, `sql-migrations`, `gerenciamento-de-impacto`, `tempo-real`, `verify`, `design-fidelity` e
   `orquestracao`, mais os subagentes.
2. **Arquitetura e padrões de código:** o que hoje está em `SYSTEM.SPEC.md`, `CONVENTIONS.md`, `backend/PADRAO.md` e
   no `CLAUDE.md`/`AGENTS.md`, separado do que é do ContratadosRPG.
3. **Core compartilhável**, a escolher peça a peça. Candidatos:

   | Onde | O quê |
   |---|---|
   | `backend/src/core/` | `base`, `generics`, `exceptions`, `filters`, `decorators`, `interceptors`, `search`, `session`, `storage`, `openapi`, `origin` |
   | `backend/src/core/gateway/` | só o genérico: token na conexão, avisos internos, origem. Salas e eventos são do jogo |
   | `frontend-v5/src/app/core/` | `guards`, `interceptors`, serviços genéricos |
   | `frontend-v5/src/app/shared/ui/` | primitivos, sem o tema |
   | `shared/src/` | DTOs e interfaces genéricos |

4. **Ferramentas e processo:** `repo:verificar`, `npm run impacto`, a delegação entre agentes, o modelo de spec, o
   `docs/context/` vazio e o CI.
5. **Como o kit se mantém em dia.** O anterior dependia de espelhar cada mudança à mão e ficou para trás.

## Critérios de Aceite

- Numa pasta vazia, o kit monta um projeto que instala, compila e passa nos testes e no lint.
- Nada no resultado cita o jogo (agente, ficha, campanha, livro, motor de regras).
- As skills do resultado passam num ensaio de uso, como as daqui passaram.
- Há um jeito de saber que o kit ficou para trás sem comparar arquivo a arquivo.

## Fora de Escopo

Proposta, a confirmar na conversa: identidade visual e tema, regras do jogo, publicação de versão e o passo a passo de
deploy. Não mexer no código do ContratadosRPG para servir o kit.

## Dependências

- A revisão das skills commitada.
- A padronização da API terminada: o `backend/src/core/` e o `PADRAO.md` ainda estão mudando.

## Riscos e Mitigação

- **Copiar o que ainda é do jogo** junto com o core. Peça que importa algo de `features/` ou dos motores não é core.
- **Virar uma segunda base para manter.** É o que matou o anterior: decidir o entregável 5 antes dos outros.

## Decisões em aberto

1. O kit mora neste repositório ou num próprio?
2. O core vai por cópia na instalação ou como pacote publicado, que os projetos atualizam?
3. A pilha é fixa (NestJS, Angular, Postgres) ou o kit serve sem ela?
4. O que o anterior não tinha e o autor quer no novo, além do que está acima.

## O que havia no anterior

Modelos de `CLAUDE.md`, arquitetura e convenções, skills, subagentes, scripts, configuração, um instalador
(`instalar-kit.sh`) e uma lista de passos para adotar. Continua no git:

```bash
git show a0fc0689:docs/generic_base/README.md
```
