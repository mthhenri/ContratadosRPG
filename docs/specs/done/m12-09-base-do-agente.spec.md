# m12-09-base-do-agente.spec.md

> Task 9/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passos 11
> a 13 do plano. Em 28/12/2026 o autor aprovou de uma vez as tarefas m12-09 a m12-15: escrever todas as contas
> da 5.0.0 e conferir com as 24 fichas de prova, sem publicar nada.

## Objetivo

Começar o motor da 5.0.0 pela base do agente: atributos, testes, Vida, Energia, Defesa, reações,
resistências e DTs. Nenhuma tela e nenhuma conta da 4.1.4 mudam.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela.

1. **Conta aberta (`comum/`).** Todo número sai como total e parcelas, cada parcela com a origem ("Vigor",
   "Tanque", "Ajustada"). Bônus vem sempre de fora, com dono, e a ordem de chegada não muda o total. O ajuste
   na mão é a última parcela e guarda só a diferença. Toda divisão vai para baixo, inclusive a negativa.
2. **Atributos (`atributos/`).** Conversão em dados, tetos e pontos da criação, pontos por Nível, tabela de
   melhorias dos Níveis 0 a 20 e as conferências da distribuição.
3. **Testes e DTs (`testes/`).** Rolagem do maior ou do pior, leitura de um teste já rolado (crítico, +2,
   valor fixo), DT de atributo, DT de personagem, DT de condição por empilhamento, Iniciativa com a ordem da
   rodada, Área de Percepção e Deslocamento.
4. **Saúde (`saude/`).** Vida máxima, Energia máxima, Machucado, limite de gasto, faixas de Energia negativa e a
   tabela das 12 penalidades.
5. **Defesa (`defesa/`).** Defesa, Esquivar, Bloquear, Resistir, resistência a cada tipo, resistência a dano,
   Fraqueza e o dano que passa de um golpe, com a metade antes das resistências.
6. **Base e Progressão das três classes e dos três Experimentos (`classes/`).** O resto das classes é da m12-11.

## Critérios de Aceite

1. Os cinco exemplos do livro desta tarefa: 97 de Vida, 50 de Energia, limite 9, DT 23 e golpe que passa 3.
2. As tabelas de Níveis, de penalidades e as bases das classes são comparadas com `sistema-v5.0.0.md`.
3. Bordas: Nível 0 e 20, atributo 0 e negativo.
4. Bônus de Defesa sobe as três reações, de qualquer origem; bônus de uma reação só não mexe na Defesa.
5. As parcelas de uma conta somam o total, em qualquer ordem de bônus.
6. Testes, lint e build do `shared`.

## Fora de Escopo

- Quem produz os bônus: equipamento (m12-10), habilidades e Maestrias (m12-11), fragmentos (m12-12),
  condições e lesões (m12-13).
- Ligar a V5 ao seletor `motor.ts`: m12-15, quando a ficha inteira sair calculada.
- Criaturas, NPCs e Civil jogável.

## Dependências

- [`m12-05-seletor`](../done/m12-05-seletor.spec.md).
- `docs/core/sistema-v5.0.0.md` e
  [`contas-da-5.0.0.md`](../backlog/m12-motores-e-contas/contas-da-5.0.0.md).
