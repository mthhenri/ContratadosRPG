# m15-07: as cenas da 5.0.0

> Task 7 do milestone [m15](m15-campanhas.spec.md). **Pausada em 28/12/2026:** o autor decidiu terminar
> primeiro só o motor da 5.0.0; telas, gravação e API voltam depois, com o visual novo. O que já estava
> escrito fica guardado na branch.

## Objetivo

As cenas como no site atual: cinco tipos, planejar, ordenar, abrir, trocar de tipo e encerrar; na Investigação, os
documentos, o quadro, o palco e a mesa. A única mudança vem do livro: a Resistência também tem Iniciativa.

## Entregáveis

- [x] `shared/src/motores/v5/cena/`: quais tipos têm Iniciativa, e a API usando a regra da versão da campanha.
- [x] `frontend-v5/src/app/modules/cena/`: a lista, a página da cena, a Investigação e o roteiro da sessão.
- [x] O combate sai da página da campanha e vai para a da cena.
- [ ] Conferência com a internet caindo no meio da Investigação.

## Critérios de Aceite

- [x] O jogador só vê a cena em andamento e os documentos revelados.
- [x] Abrir uma cena com outra em andamento pergunta antes, e leva a mesa para a nova.
- [x] O espectador e a prévia veem a cena sem nenhum botão que mude algo.
- [ ] A mesa volta ao ponto certo depois de uma queda.

## Fora de Escopo

- Botões de ação das cenas, placar automático, contador de dias e encerramento de missão.

## Dependências

- m15-05 e m15-06.
