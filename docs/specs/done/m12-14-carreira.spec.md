# m12-14-carreira.spec.md

> Task 14/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 21 do
> plano. Aprovada pelo autor em 28/12/2026, junto com as outras até a m12-15.

## Objetivo

Escrever as contas da carreira do agente da 5.0.0. Nenhuma tela muda, e nada usa estas contas ainda.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela.

1. **Patente (`carreira/patentes.ts`).** Queda com a segunda chance e o que o Limite de Crédito cobre.
2. **Missão (`carreira/missao.ts`).** Salário e Prestígio, Pedir Apoio com dívida, entrega e venda do que passa do
   limite.
3. **Novo agente (`carreira/novo-agente.ts`).** Nível, Prestígio, bônus monetário, dinheiro inicial e degrau da
   Herança. O equipamento inicial é conferido em `equipamento/inicial.ts`.
4. **Morte e aposentadoria (`carreira/aposentadoria.ts`, `fragmentos/metamorfose.ts`).** Legado, funções da Base,
   treinamento, fragmento da carne, Amaldiçoado pelo Passado e Metamorfose.

## Critérios de Aceite

1. Tabelas iguais às do livro, por teste que lê o livro.
2. Os exemplos do livro: bônus de D$ 36.000 com Prestígio 24, Campanha de 3 dias por D$ 9.000, Nível 4 com a média 5,
   os cinco Prestígios com média 28 e a Metamorfose do Nível 13.
3. Testes, lint e build do `shared`.

## Fora de Escopo

- O texto da habilidade de um item de herança e das lembranças.
- O Civil jogável.

## Dependências

- [`m12-13-estado-e-recuperacao`](../done/m12-13-estado-e-recuperacao.spec.md).
