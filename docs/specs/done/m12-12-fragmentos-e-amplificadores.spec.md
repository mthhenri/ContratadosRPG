# m12-12-fragmentos-e-amplificadores.spec.md

> Task 12/15 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md), passo 17 do
> plano. Aprovada pelo autor em 28/12/2026, junto com as outras até a m12-15.

## Objetivo

Escrever as contas dos fragmentos e dos amplificadores da 5.0.0. Nenhuma tela muda, e nada usa estas contas ainda.

## Entregáveis

Tudo em `shared/src/motores/v5`, sem importar nada de fora dela.

1. **Módulos (`fragmentos/modulos.ts`).** Módulo pelo Nível da criatura, extração, custo com forma natural e
   Anomalia, piso, quando a Anomalia Biológica pode ser ativada, conferência dos usos, compra e venda.
2. **Dons (`fragmentos/doms.ts`).** Os dez moldes, Adormecido e Desperto: bônus na ficha, dano no ataque e os
   números que a ficha mostra.
3. **Amplificadores (`amplificadores/`).** Lista, limite, conferência, repetição na cena e preço.

## Critérios de Aceite

1. Tabelas de custo, moldes, mercado e amplificadores iguais às do livro, por teste que lê o livro.
2. Exemplo da extração da criatura de Nível 7.
3. Um fragmento de Defesa sobe Esquivar, Bloquear e Resistir.
4. Dons iguais não se somam, com a exceção do par Akimbo.
5. Testes, lint e build do `shared`.

## Fora de Escopo

- Fome, Exigência e o que o Dom faz na narrativa.
- Metamorfose e o fragmento de quem morre ou se aposenta (m12-14).

## Dependências

- [`m12-11-classes-e-habilidades`](../done/m12-11-classes-e-habilidades.spec.md).
