# m12-10-dano-e-equipamento.spec.md

> Task 10/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passos 14
> e 15 do plano. Aprovada pelo autor em 28/12/2026, junto com as outras até a m12-15.

## Objetivo

Escrever as contas de dano e de equipamento da 5.0.0, com a loja inteira. Nenhuma tela muda, e nada usa estas
contas ainda.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela.

1. **Loja (`equipamento/*.dados.ts`).** Os 109 itens com preço, peso e porte; base, alcance e munição das armas;
   explosivos, escudos, proteções e mochilas; as modificações de cada categoria com empilhamentos e bloqueios;
   e a tabela de patentes (`carreira/`), que decide empilhamentos e vagas.
2. **Regras do item (`equipamento/`).** O que cada item aceita, conferência contra a patente e os bloqueios, preço,
   peso, inventário, Sobrecarregado e os bônus que o equipamento em uso dá à ficha, no formato da m12-09.
3. **Em campo.** Aplicar e remover modificação, reparo e montagem de explosivo com Sucata.
4. **Dano (`dano/`).** Fórmula aberta por parcela, Corpo, ataque com arma, escudo, exótica e Acessório, troca de
   tipo, crítico, furtivo, Espinhos, resistência ignorada, condições com DT e dado por acúmulo, munição e
   explosivos.

## Critérios de Aceite

1. As listas do motor têm os mesmos nomes, preços, pesos, empilhamentos e bloqueios do livro, por teste que lê o
   livro.
2. Exemplos do livro: 2D8 + 2D6 + 24, 4D8 + 2D6 + 30, 1D8 + 2D6 + 12, crítico 46 e 14 de resistência.
3. As decisões de 27/12 sobre peso, Akimbo, Tanque no escudo e Camuflada têm teste próprio.
4. Testes, lint e build do `shared`.

## Fora de Escopo

- Habilidades que mudam o ataque (m12-11), dano de fragmento (m12-12) e cura (m12-13).
- Texto dos itens: a loja da tela sai do livro, na M13.

## Dependências

- [`m12-09-base-do-agente`](../done/m12-09-base-do-agente.spec.md).
