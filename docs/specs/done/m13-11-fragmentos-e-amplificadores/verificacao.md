# Verificação — m13-11, Fragmentos e Amplificadores

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## Na tela, com a API de verdade

Um roteiro fez o caminho inteiro e apagou a ficha que criou.

| Situação | Resultado |
| --- | --- |
| Comprar um Módulo V de Defesa | desconta D$ 1.000, entra solto e já tira 5 da Energia máxima; o Dom ainda não vale |
| Impor na carne e cumprir a Fome | a Defesa sobe 2 na hora; Desperto, ganha +1 de resistência a dano |
| Forjar uma Pistola e pôr Akimbo | o item entra junto, sem lixeira própria; o par não custa dinheiro e a Energia que ele tira vai de 2 para 3 |
| Descanso longo com o par marcado | volta a ser uma Pistola, o custo volta a 2 e o que estava Desperto adormece |
| Acoplar num Colete e vender o Colete | o fragmento fica solto na ficha |
| Guardar no Estojo | para de tirar Energia |
| Arrancar da carne | aparece a Rejeição Biológica, até "O dia acabou" |
| Fragmentos em metade da Energia máxima | a Anomalia Biológica aparece, pede confirmação e só sai no fim da cena |
| Instalar numa tela | a outra tela mostra na hora |
| Usar o mesmo Amplificador duas vezes | a segunda pede o 1D6; uma condição que o agente já tem manda rolar de novo |
| Fim da cena só pelo teclado | tira a condição do 1D6, a Anomalia Biológica e os usos |
| Quem só visualiza | vê tudo, abre as contas e não tem o que tocar |

## Comparação com o análogo

Análogos: as partes Fragmentos e Amplificadores do inventário da 4.1.4 e a lista do Inventário 5.0.0. Mesma linha com
etiqueta pequena, nome, números e ações à direita, o custo em Energia em azul e o preço em amarelo. Mudou de propósito:
são dois cartões na aba Inventário, sem sub-aba, e cada Dom diz por que não vale quando não vale. Vistos 1920×1080,
1366×768, 960×1080 e 360×800, sem rolagem para o lado. No celular os botões têm 44 px.

Corrigido ao olhar: o fragmento contido aparecia com os números de Desperto durante a Anomalia Biológica (a conta foi
corrigida no motor), o botão "Fim da cena" repetido nos dois cartões, o lugar do fragmento dito duas vezes e
Inconsciente do 1D6 com a duração da cena, quando é até o fim do próximo turno.

## Testes

- Motor da 5.0.0: 1.066, com os dez moldes em todos os Módulos e opções. As 24 fichas de prova seguem iguais.
- API: 1.706 (122 pedem banco e são puladas nesta suíte).
- Site novo: 957. Lint e tipos sem erro. A 4.1.4 não mudou.

## O que ficou de fora

- Rolar extração, dano e cura de um Dom, aplicar o efeito de um Amplificador num teste e recuperar Vida e Energia no
  descanso: m13-12.
- Pergunta para o autor: solto, um fragmento de forma natural paga o custo reduzido ou o cheio? Hoje paga o reduzido.
