# m12-17-divergencias-e-efeitos.spec.md

> Task 17 do milestone [`m12-motores-e-contas.spec.md`](../backlog/m12-motores-e-contas.spec.md). Fecha o que a conferência
> do motor com o livro, em 28/12/2026, achou fora das cenas.

## Objetivo

Deixar o motor igual ao livro do Sistema onde ele divergia e trazer para ele os números que ainda não existiam ou estavam
escritos nas telas. Nenhuma tela, rota ou gravação muda.

## Entregáveis

1. **Acessório de Combate sem dado no Corpo:** Reforçada, habilidades, Flanqueando e Frágil não somam dado.
2. **Cura com Medicina ou Vigor negativo:** Competente, Primeiros Socorros, Curandeiro e Fluido Medicinal param em 0. O item
   continua somando o atributo negativo.
3. **Ponto bônus da criação:** o que passaria do limite pode ir para outro atributo.
4. **Iniciativa:** `rerolarIniciativa` recebe os dados que a pessoa escolheu.
5. **`motores/v5/efeitos`:** o número, a condição, a duração, a DT e o limite de uso do que só existe na mesa, em
   habilidades, Maestrias, itens e mecânicas.
6. **Contas miúdas nas áreas delas:** repetição e saída das penalidades de Energia, repetição do Amplificador, descontos e
   bônus das funções na Base, Brasas de Esperança, Suprimento e Refeitório.

## Critérios de Aceite

1. Os números dos efeitos são comparados com o texto do livro nos testes.
2. O motor não decide quando um efeito vale: quem usa informa a situação.
3. Efeito sem número fica com a mesa e não ganha conta.
4. As 24 fichas de prova continuam iguais.

## Fora de Escopo

- Trocar os números escritos nas telas por estes: fica para quando as telas voltarem.
- Criaturas, NPCs e Bandos.

## Dependências

- [`m12-16-contas-das-cenas`](m12-16-contas-das-cenas.spec.md).
