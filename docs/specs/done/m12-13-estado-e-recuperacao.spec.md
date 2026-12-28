# m12-13-estado-e-recuperacao.spec.md

> Task 13/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passos 19 e 20
> do plano. Aprovada pelo autor em 28/12/2026, junto com as outras até a m12-15.

## Objetivo

Escrever as contas do estado do agente da 5.0.0 (condições, lesões, próteses, Sanidade e Morrendo) e as da
recuperação (descanso, Energéticos e cura). Nenhuma tela muda, e nada usa estas contas ainda.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela.

1. **Condições (`estado/condicoes.ts`).** Grupo e teste de cada uma, as que vêm junto de outra, o que mudam nos
   números e o que deixam o agente fazer.
2. **Lesões e próteses (`estado/lesoes.ts`).** Limiares, efeito, evolução, prótese, preço e limite de Mortais.
3. **Sanidade (`estado/sanidade.ts`).** Pesos, Teste de Medo, DT de uma morte, gatilhos presentes, tratamento e
   limite de Traumas.
4. **Morrendo (`estado/morrendo.ts`).** DT inicial, DT por turno, nova queda na mesma cena e resultado do teste.
5. **Recuperação (`recuperacao/`).** Descanso no campo e na Base, refeições, Energéticos, itens de cura com as
   habilidades e o que um item tomado soma na ficha.

## Critérios de Aceite

1. Tabelas iguais às do livro, por teste que lê o livro.
2. Os exemplos do livro: lesão Grave com 170 contra 110, Morrendo com Lesão Grave, Teste de Medo com DT 25, descanso
   médio insalubre (27 e 0) e descanso médio na Base.
3. Uma lesão Mortal refaz o que usa o atributo; reduções de Defesa de condições diferentes se somam, e a mesma não.
4. Testes, lint e build do `shared`.

## Fora de Escopo

- A duração das condições em turnos: é do combate, na M15.
- O texto de cada Perda e de cada gatilho, que é narrativo.

## Dependências

- [`m12-09-base-do-agente`](../done/m12-09-base-do-agente.spec.md).
