# Verificação — m15-06, dano

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md), com o Mestre e dois jogadores abertos
> ao mesmo tempo. Análogos: a janela Receber dano e o cartão da Iniciativa do site da 4.1.4, e a janela de golpe da ficha
> 5.0.0.

| Critério | Resultado |
| --- | --- |
| 1. Site atual | nenhum arquivo dele mudou; um combate 4.1.4 pela API segue como antes |
| 2. Combate inteiro | quatro fichas de prova do Nível 7 contra dois inimigos, duas rodadas pela tela: os quatro golpes recebidos dão os números esperados das fichas (32, 22, 28 e 42) e os oito ataques, com o dano médio do livro, dão a conta feita à mão (42, 9, 88 e 43, duas vezes) |
| 3. Golpes juntos | a mesma agente, atingida no mesmo instante pela janela do Mestre e pela da jogadora, perde os dois; quatro pedidos juntos no mesmo inimigo descontam os quatro |
| 4. Segredo do inimigo | nenhum aviso, leitura ou tela do jogador traz Vida ou resistência de inimigo |
| 5. Tamanhos | cartões, janela do inimigo, resistências e tela do jogador em 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado; no celular, alvos de 44 px |

Conferido também: a conta do dano de condição na ficha do agente, no celular; golpe de dois tipos com Fraqueza num e resistência no outro, resistência que o golpe ignora, dano de
Sangramento todo segurado (avisa, não muda a Vida e não cobra de novo), recusa de um tipo que não existe e a prévia do
Mestre sem o botão.

## Testes

- Contas: 2.347. API: 1.764. Site novo: 307 da ficha e 106 da campanha; o resto dele não mudou desde a m15-05. `ngc`, `tsc`
  e `eslint` limpos. Os 132 testes da API que pedem banco próprio não rodaram; os golpes juntos foram conferidos no
  Postgres local.

## Limites

- As resistências do inimigo são por tipo. Resistência a subtipo e imunidade chegam com as criaturas, na M17.
- A metade do dano do inimigo é marcada uma vez só.
