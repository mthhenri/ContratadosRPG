# Investigação: o espectador com a visão do mestre

## Por quê

O autor quer a cena de Investigação do espectador quase igual à do mestre: poder ocultar o que não está
usando para enxergar o quadro. Pedido de 2026-12-01.

## Escopo

A cena de Investigação em `/campanhas/:id/espectador/iniciativa` (espectador e mestre em prévia de
espectador). Jogador, prévia como jogador, a tela "Quadro" e as outras cenas não mudam.

## Requisitos

Os mesmos da tela do mestre (`investigacao-mestre-menos-poluida` e `investigacao-mesa-lado-a-lado`), em leitura:

1. "Revelado pelo mestre" recolhe numa faixa (modo largo).
2. Agentes em grade de retratos, com o botão de mostrar defesas; sem abrir ficha.
3. Com a coluna da esquerda recolhida, agentes e rolagens ficam lado a lado; cada um fecha pelo próprio botão.
4. O palco minimiza num selo (largo e médio) e reabre quando algo é apresentado.
5. As escolhas ficam salvas no navegador.

## Abordagens consideradas

- **Componente único da Mesa** (`app-cena-mesa`) e o estado de recolhimento num serviço que a tela provê
  (escolhida): mestre e espectador não divergem; quem não provê o serviço (jogador, prévia) fica como está.
- Copiar a Mesa para a página do espectador: duas cópias de marcação, estilo e comportamento.

## Fora de escopo

O título cortado no cabeçalho do celular (registrado em `PROBLEMS.md`).

## Verificação

Testes focados, suíte, lint e a tela real do espectador e do mestre em 1920, 1366 e 360, mais a do jogador
sem mudança.
