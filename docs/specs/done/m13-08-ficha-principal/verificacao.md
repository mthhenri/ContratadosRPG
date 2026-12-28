# Verificação — m13-08, ficha principal

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## Na tela, com a API de verdade

Um roteiro fez o caminho inteiro no computador e no celular, e apagou as fichas que criou.

| Situação | Resultado |
| --- | --- |
| Lista vazia, criar, duplicar e excluir | funcionam; a ficha nova nasce no Nível 0 com a Vida e a Energia cheias |
| Abrir todos os números da página | 59 de 59 abrem a conta |
| Imagem, cor, Nível e pontos de atributo | salvam na hora; pontos fora da conta avisam |
| Caído | tira 2 da Defesa, "Exposto" aparece com a causa, e a conta diz "Exposto (Caído)" |
| Corroído com 2 acúmulos | entra com tipo e dado, e tira das resistências |
| Vida pelos botões e digitando o total | as duas mandam a diferença |
| Vida em 0 | avisa, oferece a lesão do golpe e Morrendo, com os dados, o bônus e a DT do próximo teste |
| Energia negativa | pede uma penalidade para cada 3 abaixo de 0 |
| Segunda Lesão Leve em Força | avisa antes e vira uma Grave |
| Prótese Quebrada | a lesão volta inteira |
| 3 Mortais; Traumas acima do limite | avisam e não impedem |
| Diante do gatilho; tratado | corta e devolve o limite de gasto |
| Quem só visualiza | vê tudo e não muda nada |
| Voltar ao ponto 1 | pede confirmação, e o histórico mostra a volta |
| Ficha que não existe | diz que não abriu e deixa tentar de novo |

## Comparação com o análogo

Análogo: a lista de fichas e a ficha da 4.1.4, lado a lado com a nova. Mesmos cartões "//", ladrilhos, painéis com
filete, coluna de ações, letra e densidade. Vistos 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado e
com alvos de toque de 44px no celular.

Corrigido durante a inspeção: vermelho demais nos botões de ligar e desligar; o Nível sem número em 1366×768; botões
pequenos no celular; a escolha de penalidade que ficava presa na opção anterior; o campo digitado que reabria com o
valor desistido.

## Testes

- Site novo: 867. Compartilhado: 2.082. API: 1.706, mais 122 que pedem banco e ficaram de fora.
- Lint e tipos sem erro.
- O site da 4.1.4 não rodou de novo: nenhum arquivo dele, nem das contas dele, mudou.

## Limites

- Personalidade, Origem, Maestria e habilidades entram na m13-09; itens, na m13-10. Até lá a ficha mostra os números
  sem eles.
- A ficha diz o que rolar, mas ainda não rola: isso é da m13-12.
