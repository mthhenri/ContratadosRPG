# cenas-redesign-outras-telas.spec.md

> Task solta, aberta a partir da conversa de 2026-11-30 durante a
> [`quadro-07`](../active/quadro-07-cena-investigacao.spec.md). O `CONTEXT.md` já listava "as outras
> telas de cena e o mobile" como os mockups que restam. **Ainda sem direção escolhida:** a spec existe
> para o autor decidir antes de qualquer código. Propostas em
> [`cenas-redesign-outras-telas/propostas.md`](cenas-redesign-outras-telas/propostas.md).

## Objetivo

Levar para as outras telas de cena (Iniciativa do mestre e do jogador, Resistência, e o que sobrar do
mobile) a linguagem que a cena de Investigação ganhou na `quadro-07`: um **palco** no centro, uma coluna
de apoio à esquerda e a **mesa** (agentes e rolagens) sempre à vista à direita.

## Entregáveis

1. O autor escolhe, para cada tela, uma das direções de `propostas.md` (ou pede outra).
2. Um mockup HTML por tela escolhida, aprovado pelo autor antes de qualquer implementação (mesmo ritual
   do `prototipo-cena.html`).
3. Spec(s) de implementação derivadas dos mockups aprovados, uma por tela, no backlog.

## Critérios de Aceite

1. `propostas.md` cobre COMBATE, FURTIVA e PERSEGUICAO (todas com iniciativa) e RESISTENCIA, para mestre,
   jogador e espectador, em `1920`, `1366`, `960` e `360`.
2. Nenhuma linha de código de produção muda nesta task.

## Fora de Escopo

- Implementar qualquer tela (cada uma vira spec própria depois da escolha).
- Regras de combate e de Resistência (`SYSTEM.SPEC.md`, `docs/core/`).

## Dependências

- `quadro-07-cena-investigacao` em `done/`: o padrão de casca (`app-cena-investigacao`) nasce lá.
