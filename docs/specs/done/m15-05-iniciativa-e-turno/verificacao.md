# Verificação — m15-05, Iniciativa e turno

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md), com o Mestre e dois jogadores abertos
> ao mesmo tempo. Análogos: a Iniciativa do site da 4.1.4 (trilha, condução, cartão e ação do jogador).

| Critério | Resultado |
| --- | --- |
| 1. Site atual | nenhum arquivo dele mudou; um combate 4.1.4 pela API monta, avança e encerra como antes, sem campo novo na resposta |
| 2. Segredo do inimigo | nos avisos e na leitura do jogador, Vida e Destreza chegam zeradas, sem os dados do Mestre; o dano e a condição do inimigo não entram no histórico dele |
| 3. Toque duplo | três pedidos ao mesmo tempo, do jogador e do Mestre, passam um turno só |
| 4. Internet | com a API fora do ar e o turno mudado direto no banco, o Mestre e o jogador mostram a vez certa quando ela volta, sem recarregar; o mesmo com o celular sem rede por dois turnos |
| 5. Tamanhos | Mestre, jogador, prévia e espectador em 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado; no celular, alvos de 44 px |

Combate jogado do começo ao fim pela tela: dois agentes e dois inimigos, pedido da Iniciativa com aviso aos jogadores,
rerolagem, duas rodadas, dano de condição no agente (pela ficha) e no inimigo, condição que acaba sozinha com aviso só ao
Mestre, e encerramento que tira o combate das três telas. Pela API: Destreza 0 no fim, ninguém diz a Iniciativa nem passa
a vez de outro, voltar um turno, e começar outro combate depois.

## Testes

- Contas: 2.344. API: 1.762. Site novo: 306 da ficha e 778 da campanha e do resto. `ngc`, `tsc` e `eslint` limpos. Os 132
  testes da API que pedem banco próprio não rodaram; o toque duplo foi conferido no Postgres local.

## Corrigido durante a conferência

- Um texto só para leitor de tela alargava a página do jogador no celular.
- Tocar no nome curto de um agente, no celular, era um alvo de menos de 44 px.

## Limites

- Voltar um turno não devolve a duração gasta nem o dano sofrido, como no site atual.
- O combate com quatro agentes, com a conta do dano, fica para a m15-06.
