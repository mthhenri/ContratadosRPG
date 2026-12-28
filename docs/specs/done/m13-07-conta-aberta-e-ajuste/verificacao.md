# Verificação — m13-07, conta aberta e ajuste

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## Na tela, com a API de verdade

Uma página de prova local, que não foi para o repositório, mostrou os 61 números de uma ficha. Quem edita a abriu no
computador e no celular, e quem só visualiza, no computador.

| Situação | Resultado |
| --- | --- |
| Abrir a Vida máxima | cada parte com origem, conta e valor; elas somam o total |
| Mudar o total de 107 para 97, com motivo | a ficha guarda −10 e mostra "97 (107 − 10)"; motivo, autor e data aparecem |
| Subir o Nível com a conta aberta em quem edita e em quem visualiza | as duas mudam sozinhas, e a diferença continua −10 |
| Ajuste de +2 na Defesa | Esquivar sobe 2 e diz "Ajuste na Defesa" |
| Quem só visualiza | vê a conta e o ajuste, sem formulário |
| Número que não aceita ajuste, e conta que não é da ficha | abrem sem formulário |
| Zerar | volta ao número da regra |
| Teclado | Enter abre, Enter salva, Esc fecha |

Vistos 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado.

## Comparação com o análogo

Análogo: os ladrilhos de números e as janelas da ficha da 4.1.4. Superfície, bordas, letra, botões, contador e campo
são os mesmos primitivos. Corrigido durante a inspeção: o ajuste vinha colado no total, e o contador ocupava uma
linha só dele no computador.

## Contas

- As 24 fichas de prova dão os 1.430 números. A soma das partes é igual ao total em todos.
- A API recusou o ajuste no bônus de um teste, que não está na lista, e o de atributo sem dizer qual.
- Mudar classe, Nível, item ou condição não apaga ajuste.

## Junto desta tarefa

A Iniciativa mudou no livro no mesmo dia: o agente rerola até tantos dados quanto os Sentidos. O motor diz quantos
(`rerolagensIniciativa`), e a escolha dos dados fica com a tela de rolagem (m13-12).

## Limites

- A Iniciativa de uma ficha 5.0.0 dentro de um combate ainda não mostra a rerolagem: o combate da 5.0.0 é da M15.
