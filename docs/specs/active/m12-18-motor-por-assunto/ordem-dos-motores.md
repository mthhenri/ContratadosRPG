# Ordem dos motores

Lista fechada pelo autor em 28/12/2026. Ele ainda pode trocar um nome ou um lugar quando chegar a vez do motor.

Cada linha usa só o que está acima dela. As pastas são de `shared/src/motores/v5/`.

| Ordem | Motor | Objetivo | De onde sai hoje |
| --- | --- | --- | --- |
| 0 | Conta aberta | As parcelas de um número, com bônus e ajuste. Já existe e não se reescreve | `comum/conta.ts` |
| 1 | `CalculadorAtributos` | Quanto vale cada atributo, quantos dados ele rola e os pontos | `atributos/`, `estado/lesoes.ts` |
| 2 | Lesões | O efeito de cada lesão e as próteses. Até a vez dele, o motor 1 chama as funções de hoje | `estado/lesoes.ts` |
| 3 | `LeitorExpressao` | Lê o texto e devolve os passos, sem rolar | Não existe |
| 4 | `RoladorDados` | Segue os passos e sorteia | `rolagem/`, `comum/` |
| 5 | `CalculadorTestes` | Dados, valor fixo, DT, crítico e percepção | `testes/` |
| 6 | `CalculadorDeslocamento` | Quanto o agente anda | `testes/` |
| 7 | `CalculadorDefesa`, `CalculadorDano` | Defesa, reações, resistências e o que passa de um golpe | `defesa/` |
| 8 | Classes | Arquétipo, subclasse e a tabela de Vida e Energia por classe | `classes/` |
| 9 | `CalculadorVida`, `CalculadorEnergia` | Máximos, limite de gasto e Energia negativa | `saude/` |
| 10 | Condições, Morrendo e Sanidade | Um motor para cada | `estado/` |
| 11 | Tabela de patentes | O limite de modificações de cada patente. O resto da Carreira fica na linha 16 | `carreira/patentes.ts` |
| 12 | Itens e Inventário | Modificações, preço, reparo, usos e peso | `equipamento/` |
| 13 | Habilidades, Maestrias, Fragmentos e Amplificadores | O que pode ter, o custo e o efeito em números | Pastas de mesmo nome |
| 14 | Ataque e Explosivo | Teste, dano, alcance e área | `dano/`, `ficha/ataque.ts` |
| 15 | Motor da ficha | Ver [motor-da-ficha.md](motor-da-ficha.md) | `gravacao/`, `criacao/`, `identidade/`, `ficha/` |
| 16 | Combate, Cenas, Descanso e Carreira | Um motor para cada. A iniciativa entra no Combate | `combate/`, `cena/`, `recuperacao/`, `carreira/`, `testes/` |
| 17 | Criatura, NPC e Bando | As contas do Guia de Mestre | Não existem |
| 18 | Prova geral | Um combate inteiro só pelo motor | |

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
