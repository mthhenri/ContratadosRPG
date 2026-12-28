# Ordem dos motores

É um rascunho para o autor montar: juntar, separar, trocar de nome ou de lugar. Os nomes são sugestões.

Cada linha usa só o que está acima dela. As pastas são de `shared/src/motores/v5/`.

| Ordem | Motor | Objetivo | De onde sai hoje |
| --- | --- | --- | --- |
| 1 | `CalculadorAtributos` | Quanto vale cada atributo, quantos dados ele rola e os pontos | `atributos/`, `estado/lesoes.ts` |
| 2 | `LeitorExpressao` | Lê o texto e devolve os passos, sem rolar | Não existe |
| 3 | `RoladorDados` | Segue os passos e sorteia | `rolagem/`, `comum/` |
| 4 | `CalculadorTestes` | Dados, valor fixo, DT e crítico | `testes/` |
| 5 | `CalculadorDefesa`, `CalculadorDano` | Defesa, reações, resistências e o que passa de um golpe | `defesa/` |
| 6 | `CalculadorVida`, `CalculadorEnergia` | Máximos, limite de gasto e Energia negativa | `saude/` |
| 7 | Condições, Lesões, Morrendo e Sanidade | Um motor para cada | `estado/` |
| 8 | Itens e Inventário | Modificações, preço, reparo, usos e peso | `equipamento/` |
| 9 | Habilidades, Maestrias, Fragmentos e Amplificadores | O que pode ter, o custo e o efeito em números | Pastas de mesmo nome |
| 10 | Ataque e Explosivo | Teste, dano, alcance e área | `dano/`, `ficha/ataque.ts` |
| 11 | Motor da ficha | Ver [motor-da-ficha.md](motor-da-ficha.md) | `gravacao/`, `criacao/`, `classes/`, `identidade/`, `ficha/` |
| 12 | Combate, Cenas, Descanso e Carreira | Um motor para cada | `combate/`, `cena/`, `recuperacao/`, `carreira/` |
| 13 | Criatura, NPC e Bando | As contas do Guia de Mestre | Não existem |
| 14 | Prova geral | Um combate inteiro só pelo motor | |

`efeitos/` se divide entre os motores de cada assunto. `enums/` e `textos/` ficam como estão.

## A primeira parte

O motor 1, `CalculadorAtributos`. É pequeno, está escrito na amostra e mostra o ganho: hoje o valor de um atributo é
calculado no arquivo das lesões.

1. Levar `amostra/calculador-atributos.ts` para `atributos/`, com um teste próprio.
2. Fazer `calcularAtributo`, `converterAtributoEmDados` e `contarPontosAtributo` só chamarem o motor. Cuidado com importação
   em círculo entre `atributos/` e `estado/`.
3. Rodar as fichas de prova.
4. Parar e mostrar ao autor.

## O que o leitor de expressão ainda não lê

Tipo de dano, margem de crítico, dado que explode, repetição e `LUTd20` como teste. O site da 4.1.4 lê tudo isso, em
`motores/v4/rolagem/`, que serve de referência e não pode ser importado. Na 5.0.0 um atributo rola 1 + atributo ÷ 2 dados:
**perguntar ao autor o que `LUTd20` deve fazer.**

O que ele já lê foi comparado com a 4.1.4 em 20 mil expressões sorteadas, com os mesmos dados: o total foi igual, fora o +2 do
crítico.
