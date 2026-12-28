# m12-15-conferencia-geral.spec.md

> Task 15/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 22 do
> plano. Aprovada pelo autor em 28/12/2026, junto com as outras contas da 5.0.0.

## Objetivo

Juntar as contas da 5.0.0 numa só: entra o que o agente é, saem todos os números da ficha. Conferir tudo de uma vez
com as 24 fichas de prova. Nenhuma tela muda.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela, menos o seletor.

1. **Ficha inteira (`ficha/agente.ts`).** `calcularAgente` recebe as escolhas, o que o agente carrega, o que ele sofre
   e os ajustes na mão, e refaz todos os números. `resumirAgente` devolve o recorte das listas.
2. **Ataque da ficha (`ficha/ataque.ts`).** Teste, dano, crítico e condições de cada arma, do soco e dos explosivos.
3. **Conferência (`ficha/fichas-de-prova.spec.ts`).** Cada linha de `fichas-de-prova.json` comparada com o motor, nos
   dois sentidos: não pode faltar nem sobrar resultado.
4. **Comportamento (`ficha/ficha.spec.ts`).** Ordem sorteada, ajuste na mão, bônus de Defesa, pontas e tempo.
5. **Seletor (`motores/motor.ts`).** O resumo do agente 5.0.0 sai das contas novas. Criatura e NPC continuam avisando.

## Critérios de Aceite

1. Os 1.406 resultados das 24 fichas saem iguais, e também vagas, preço e peso de cada item.
2. As mesmas mudanças em qualquer ordem dão os mesmos números.
3. Bônus de Defesa de qualquer fonte sobe as três reações.
4. O ajuste na mão guarda a diferença e sobrevive a troca de classe, Nível, item e lesão.
5. A ficha mais pesada é calculada em até 1 ms.
6. Cada linha de `contas-da-5.0.0.md` tem teste.
7. Testes, lint e build do `shared`.

## Fora de Escopo

- Telas, criação e gravação de fichas 5.0.0 (M13), criaturas e NPCs (M17) e o Civil jogável.
- Usar as contas da 5.0.0 no combate, nas cenas e na validação de fichas da API (M13).
- Corrigir a 4.1.4 ou mudar uma regra da 5.0.0.

## Dependências

- m12-02 (as fichas de prova) e da [`m12-09`](m12-09-base-do-agente.spec.md) à
  [`m12-14`](m12-14-carreira.spec.md).
