# m12-16-contas-das-cenas.spec.md

> Task 16 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md). Nasceu da conferência
> do motor com o livro, em 28/12/2026, quando o autor pediu o motor inteiro antes das telas.

## Objetivo

Escrever as contas das cinco cenas do Sistema. Nenhuma tela, rota ou gravação muda, e nada usa estas contas ainda.

## Entregáveis

Tudo em `shared/src/motores/v5/cena`, em funções puras. Elas recebem a situação e o que foi rolado: o motor não guarda a
cena nem decide quando um efeito vale.

1. **Investigação (`investigacao.ts`).** O que cada ação gasta, os dados e o valor que mudam, dentro e fora do combate.
2. **Interação Social (`social.ts`).** Cooperação, faixa, quem ainda pode tentar e Boa Impressão.
3. **Cena Furtiva (`furtiva.ts`).** Furtividade inicial, reserva, modos, Ruído, Busca, perda, Encontrado e Manobras.
4. **Perseguição (`perseguicao.ts`).** Casas por ritmo, casa de Medo, quem persegue, a presa na Caça e esconderijo.
5. **Resistência (`resistencia.ts`).** Progresso, Pressão, Prazo, Objetivo e Forçar.

## Critérios de Aceite

1. Tabelas iguais às do livro, por teste que lê o livro.
2. A perda por acerto do Observar arredonda para cima, e a do Prender o Fôlego, para baixo.
3. Testes e lint do motor.

## Fora de Escopo

- Telas, API, migrations e o formato em que a cena será guardada.
- Os números do Mestre: perda por acerto, passo de quem persegue, Objetivo, Prazo e dificuldades entram informados.

## Dependências

- [`m12-15-conferencia-geral`](m12-15-conferencia-geral.spec.md).
