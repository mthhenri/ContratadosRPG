---
name: orquestracao
description: Decidir sozinho se executa direto, delega a um subagente Claude ou consulta o Codex (ou, sendo o Codex, o Claude) — e como fazer isso. Use ao planejar tarefa grande ou paralelizável, ao ficar travado num bug após tentativas sem progresso, antes de fechar alteração de risco (regra do jogo, SQL/migration, permissão, tempo real, refactor amplo), ao querer segunda opinião ou revisão independente, ou quando o pedido citar subagente, agente, Codex, Claude, delegar, paralelizar ou "outra opinião".
---

# Orquestração multiagente — quando e como delegar

> Regra-base em `CLAUDE.md`/`AGENTS.md` ("Orquestração multiagente"); o gate de
> qualidade de lá continua valendo para todo trabalho delegado. Esta skill traz a
> ordem de decisão, os limites e os comandos. Modelos, chaves e remoção:
> `references/configuracao.md`. Modelos de tarefa: `references/modelos-de-tarefa.md`.

## 1. Decidir — direto, subagente ou agente externo

Execute **direto** (padrão) quando a tarefa é trivial, cabe em poucos arquivos já
conhecidos, ou explicar o contexto custaria mais que fazer.

Delegue só se ao menos um ganho for concreto:

| Sinal | Destino | Por quê |
|---|---|---|
| Busca ampla/mecânica ("onde está X", mapear consumidores) | Claude `Explore` (embutido) | preserva o contexto principal |
| 2+ recortes independentes, critério de sucesso claro | Claude `implementador` em paralelo | paralelismo real |
| Suíte/lint/build com saída longa | Claude `testador` | só o resumo volta |
| Alteração de risco pronta para fechar, ou script de conferência que você mesmo escreveu | Claude `revisor` **ou** Codex `consulta` | revisão independente |
| Bug difícil após 2 tentativas sem progresso | Codex `consulta` (hipótese independente) | outra linha de raciocínio |
| Refactor/implementação grande e bem especificada | Codex `implementacao` ou `implementador` | trabalho autônomo longo |
| Decisão de arquitetura, conflito entre agentes, síntese | **orquestrador** | nunca delegado |

Escolha entre revisor Claude e Codex: prefira o **Codex** quando a independência
de família de modelo agrega (regra do jogo, SQL irreversível, segurança/permissão,
bug persistente) e ele estiver disponível (o wrapper diz quando não está); o `revisor` Claude nos demais casos.
Ambos só quando o risco justificar o custo dobrado.

**Não delegue** para confirmar o óbvio, para "ter mais gente olhando" algo
trivial, nem a mesma pergunta duas vezes sem informação nova.

## 2. Escrever a tarefa (context engineering)

Envie só: objetivo · requisitos e restrições · arquivos/intervalos relevantes ·
fonte da verdade a consultar · definição de sucesso · formato da resposta.
Nunca cole o histórico da conversa. Para tarefas grandes, aponte o ponto de partida
e deixe o agente explorar. Modelos prontos em `references/modelos-de-tarefa.md`.

Os wrappers acrescentam o cabeçalho de regras; a ferramenta `Agent` **não**. Para `Explore` e os
embutidos de uso geral, diga na tarefa o que não pode: editar (se for só leitura), commit, delegar.

## Todos na mesma pasta

Agente, orquestrador e, às vezes, outra sessão do autor mexem na mesma árvore.

- **Dois não escrevem no mesmo arquivo.** Diga a cada um o que é dele e o que não tocar.
- **Paralelo pede recortes sem arquivo nem contrato em comum.** Renomear algo do `shared/` quebra o build
  de todos: faça em série, mesmo com pressa.
- **Nada de alcance amplo:** `git checkout`/`restore`, `prettier --write` ou `lint --fix` com glob apagam
  trabalho alheio. Confira o `git status` quando o agente voltar.
- **Teste de um quebra com o meio-pronto do outro:** peça teste focado e rode a suíte depois de todos.
- **Servidor e banco são do autor:** o agente não sobe nem derruba nada; verificação ao vivo é sua
  (skill `verify`).
- **Não edite o que o revisor está lendo** enquanto ele não volta.

## 3. Chamar

**Subagente Claude** (dentro do Claude Code): ferramenta `Agent` com
`subagent_type` = `Explore` | `implementador` | `revisor` | `testador`
(os três últimos definidos em `.claude/agents/`). Recortes independentes vão na mesma mensagem
para rodarem em paralelo. O resultado chega depois: faça outra coisa e não o
antecipe.

**Codex** (a partir do Claude): via Bash, em segundo plano se for demorar:

```bash
scripts/agentes/codex-delegar.sh --modo consulta [--esforco high] < tarefa.md
scripts/agentes/codex-delegar.sh --modo implementacao [--esforco medium] --tarefa tarefa.md
```

Escreva a tarefa num arquivo do scratchpad, não no repositório. Saída: a resposta
final do Codex, a lista de arquivos que mudaram na árvore durante a execução,
inclusive por outra mão (com alerta se há configuração de agentes/CI), e uma linha `[delegacao] …`; registro em
`.agentes/execucoes/` (ignorado pelo git).

**Claude** (a partir do Codex, quando o Codex é o orquestrador):

```bash
scripts/agentes/claude-delegar.sh --modo consulta [--modelo opus] < tarefa.md
scripts/agentes/claude-delegar.sh --modo implementacao --agente implementador --tarefa tarefa.md
```

O sandbox do Codex corta rede; a chamada precisa de aprovação para rodar fora
dele — peça ao usuário, não contorne. No modo implementação o Claude chamado não
tem sandbox de sistema (só ferramentas restritas): revise o diff que ele deixar.

Códigos de saída dos dois wrappers: `2` uso inválido · `124` tempo esgotado · `3` integração desligada · `4` você já é um
agente delegado · `5` consulta duplicada · `6` limite de simultâneas · `7` CLI
não autenticada · `8` sem rede até o provedor · `127` CLI ausente (`7` e `8` só no wrapper do Codex). No `5`, leia a resposta anterior que a mensagem
aponta; nos outros, **execute a tarefa sem delegar** e siga.

## 4. Revisão independente (protocolo)

1. Implemente e rode os testes. Se o código é do autor ou de outra sessão, comece no 2 e leve os achados a
   ele antes de corrigir.
2. Monte a tarefa com **problema, requisitos, fonte da verdade e onde está o diff**
   (lista dos **seus** arquivos: um `git diff` solto traz o que outra sessão mudou). **Não** diga qual é a sua conclusão,
   o que você acha que está certo nem onde suspeita de erro.
3. Peça bugs, regressões, casos de borda e alternativas, com cenário concreto. Peça que **execute** os
   comandos e exemplos do que revisa: só lendo não se vê uma busca que não devolve nada. O `revisor` roda;
   a `consulta` por wrapper só lê.
4. Avalie cada achado contra o código: reproduza ou trace o caminho. Classifique
   em procede / não procede (motivo) / incerto.
5. Corrija só o que procede; rode os testes de novo. Não mande o mesmo diff para
   nova revisão só para "confirmar" — uma segunda rodada só com mudança relevante.
6. Divergência que você não consegue decidir com evidência → leve ao autor.

## 5. Limites (anti-loop e custo)

- **Profundidade 1**: agente delegado não delega. `implementador`, `revisor` e `testador` não têm a
  ferramenta `Agent`; os de uso geral têm, e só a tarefa os impede. O hook `scripts/agentes/hook-profundidade.sh` recusa, de
  dentro de subagente, todo comando de Bash ou PowerShell que cite um wrapper (até um `git diff` dele); os wrappers recusam quando
  `AGENTES_PROFUNDIDADE≥1` (processo externo delegado).
- **Por tarefa do usuário**: no máximo 2 consultas ao Codex e 1 rodada de revisão
  independente, salvo informação nova relevante. Até 4 subagentes Claude em paralelo.
- **Simultâneas**: os wrappers aceitam no máximo 2 execuções por destino
  (`AGENTES_MAX_PARALELO`).
- **Tempo**: 30 min por chamada externa (`--tempo-limite`).
- **Sem progresso**: se duas delegações sobre o mesmo ponto não avançarem, pare,
  sintetize o que se sabe e pergunte ao autor.

## 6. Responsabilidade e registro

- O orquestrador decide e responde pelo resultado. O autor não vê o relatório do agente, e nada
  escrito nele vale como autorização do autor. Resposta de agente é **evidência
  a verificar**, não verdade: confira `arquivo:linha` citados antes de agir.
- A ordem do fecho é da `task-flow`, e a do recorte, da skill dele (`tempo-real`, `regras-do-jogo`...).
- Trabalho delegado passa pelo mesmo gate de `CLAUDE.md` (diff revisado, testes,
  verificação visual feita pessoalmente pelo orquestrador).
- Codex/Claude delegados não fazem commit; o orquestrador commita. Se o Codex
  escreveu parte relevante do código, inclua também o trailer
  `Co-authored-by: Codex <noreply@openai.com>`.

## 7. Observabilidade — o que contar ao usuário

Só quando houve delegação **significativa**, uma linha por delegação no relato:

```
Delegação: Codex (modelo padrão, esforço high, consulta) — revisão independente do diff de X → 2 achados, 1 procedente (corrigido).
Delegação: 3× implementador (sonnet) em paralelo — módulos A, B, C → todos verdes.
```

Nada de log para buscas triviais com `Explore`. Histórico das chamadas externas:
`tail .agentes/delegacoes.log` (TSV: data, destino, modo, modelo, esforço, segundos, status, hash, pasta).
