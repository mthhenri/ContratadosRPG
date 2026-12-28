# Verificação — m15-04, telas do Mestre e do jogador

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md), com o Mestre e dois jogadores abertos
> ao mesmo tempo. Análogos: a campanha do Mestre e a do jogador no site da 4.1.4, a janela da Biblioteca e a ficha 5.0.0.

| Critério | Resultado |
| --- | --- |
| 1. Site atual | nenhum arquivo dele mudou |
| 2. Mudança dos dois lados | o Mestre tira 1 de Vida na janela: chega à jogadora e ao cartão; ela devolve, e a janela do Mestre mostra |
| 3. Acesso | liberada em "Quem pode ver", a ficha abre só para ler para o outro jogador; fechada, a tela dele volta para a própria |
| 4. Prévia | ficha com "Só leitura", sem botões de mudar ou rolar |
| 5. Tamanhos | Mestre, jogador, prévia e espectador em 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado |

Também conferidos: a janela da ficha maximizada, encolhida (uma coluna), minimizada e trazida de volta, e como folha no
celular; menu do cartão inteiro na tela do celular; teste da jogadora no histórico do Mestre; rolagem do Mestre vista pela
mesa e a privada não; agente criado pela campanha já ligado a ela, excluído em seguida; ida e volta da ficha completa.

## Testes

- Site novo: 301 da ficha e 70 da campanha, todos verdes. `ngc`, `tsc` e `eslint` limpos. API e contas não mudaram, e a
  suíte delas não rodou.

## Corrigido durante a conferência

- A janela da ficha, minimizada, não voltava: tocar no cartão não fazia nada.
- O menu do cartão passaria do fim da tela com cinco ações.

## Limites

- Na prévia, a história e as anotações não aparecem, embora o jogador as veja na ficha dele.
- O Mestre abre uma ficha por vez na janela.
