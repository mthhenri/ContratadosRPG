# Verificação — m13-13, criação de agente

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local, com agentes
> inventados.

## Na tela, com a API de verdade

Um roteiro entrou pelo botão da lista, montou um agente inteiro e leu a ficha no banco, uma vez em cada tamanho.

| Situação | Resultado |
| --- | --- |
| Entrar num esquadrão com dois colegas de Nível 7 e 42 de Prestígio | Nível 6, 36 de Prestígio, Força Tarefa Especial e D$ 63.000 de Bônus Monetário |
| Trocar para Especialista | o resumo refaz Vida, Energia, Defesa e peso na hora |
| Recarregar a página no meio | volta no mesmo passo, avisa que é um rascunho e oferece começar de novo |
| Equipamento inicial e depois uma compra | o inicial não mexe no dinheiro; a compra desce D$ 1.000 |
| Experimento com imagem | a imagem aparece no resumo e sobe junto com a ficha |
| Comprar uma arma, modificar e devolver | de D$ 2.000 para 1.500, 1.000 e de volta a 2.000 |
| Revisão com coisas faltando | lista o que falta por passo, e "Ir" leva até ele |
| Criar a ficha | abre a ficha, com a Vida cheia; o rascunho some, e voltar no navegador não refaz a criação |
| Só com o teclado | cada passo começa no título, o primeiro campo vem logo depois, e dá para criar |

## Comparação com o análogo

Análogo: o guia de criação da 4.1.4. Mesma trilha numerada à esquerda, corpo no meio, resumo à direita e barra com
Voltar e Continuar, presa embaixo no celular. Mudou de propósito: todo passo abre a qualquer hora, a trilha diz onde
falta algo, e dentro dos passos estão as próprias partes da ficha 5.0.0. Vistos 1920×1080, 1366×768, 960×1080 e
360×800, sem rolagem para o lado.

Corrigido ao olhar: dois botões de loja no mesmo passo, "Do Nível 1 ao 1", "no Nível 0, 1", o rótulo do limite de gasto
quebrado no resumo, o aviso de rascunho que não saía mais e a ficha nova que abria já rolada para baixo.

## Testes

- Motor da 5.0.0: 1.143. As 24 fichas de prova seguem iguais, com 1.430 números.
- Site novo: 1.046. Lint e tipos sem erro. A API e a 4.1.4 não mudaram.

## O que ficou de fora

- As 24 fichas de prova montadas pela tela: m13-14.
- Civil, item de herança, Fragmentos e Amplificadores na criação: os três últimos entram pela ficha.
- Os pontos de atributo deixados pelo antecessor valem na criação e não ficam escritos na ficha. Depois de criada, o
  cartão Atributos avisa que há pontos a mais do que o Nível dá.
