# Verificação — m12-11, classes, habilidades e Maestrias

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| Catálogo comparado com `sistema-v5.0.0.md` | 116 habilidades em 16 listas (nome, custo e momento), 30 Maestrias, atributos bônus dos 9 arquétipos e dos 3 Experimentos |
| Escolhas | as três formas de começar, as trocas nos dois sentidos, repetida, proibida e de Nível futuro |
| Números | 32 habilidades com conta, num agente de Nível 7 |
| Tanque | 1 de Vida por Nível, sem depender de quando foi pego; 11 de resistência com Armadura e Escudo |
| Ataque | dado atual da arma, troca de atributo, margem, resistência ignorada, soco com Peso do Corpo |
| `shared` | 1.710 de 1.710 testes, 267 deles da 5.0.0. Lint da pasta sem aviso, build ok |
| Pacote compilado | catálogo e conferência respondem iguais no `dist` |

## Leituras feitas aqui

- A habilidade inicial de um arquétipo só é de quem escolheu o arquétipo, inclusive na melhoria "Outra classe ou
  outro arquétipo". É o que diz "Arquétipos".
- Resistir à Dor ("resistência a todo dano") entra como resistência a dano; contra Mental ela não reduz.
- Redução, duração e distância de habilidade não ficam abaixo de 0 com atributo negativo.
- "+1 dado de dano" num soco ou Acessório sem dado do Corpo não soma nada.

## Limites

Nada usa estas contas ainda. As habilidades de cura entram na m12-13, e a conferência com as 24 fichas de prova é
da m12-15.
