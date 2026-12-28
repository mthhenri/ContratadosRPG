# Verificação — m12-10, dano e equipamento

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| Loja comparada com `sistema-v5.0.0.md` | itens, modificações, bloqueios, armas, munições, explosivos, escudos, proteções, mochilas e patentes iguais |
| Exemplos do livro | 2D8 + 2D6 + 24 (40), 4D8 + 2D6 + 30 (55), 1D8 + 2D6 + 12 (23,5), 14 e 11 de resistência |
| Corpo | as faixas da tabela, nas duas pontas |
| Peso | par, alívio até 1, metade com mínimo de 0,5, mochila vestida e Pochete |
| `shared` | 1.623 de 1.623 testes, 180 deles da 5.0.0. Lint sem erro, build ok |
| Pacote compilado | as mesmas fórmulas saem do `dist`; `_livro/` fica fora |

## Leituras feitas aqui

- Blindada e Pesada pesam 0,5 por empilhamento **no lugar** de 0,2. Ordem do peso: par, metade, alívio, outras
  modificações.
- Modificação que já começa com 2 empilhamentos paga uma compra.
- O golpe do escudo só vira ataque com a base inteira e Força quando ele tem Combativo; o arremesso aceita
  Combativo ou Arremesso.
- Tática conta uma vez na Iniciativa, mesmo guardada.

## Perguntas em aberto para o autor

O código segue a primeira leitura de cada uma, marcada com `[ABERTO]`.

1. **Paiol:** todos os explosivos, menos o Míssil, ou só os chamados "Granada"?
2. **Gasolina:** Incendiária, Perfurante, Selante, Supressora e Tóxica, ou outra lista?
3. **Forjado com Akimbo:** o Akimbo é pago pelo dobro, como as outras modificações, ou sai de graça?
4. **Acessório com Veloz ou Pesada:** o degrau muda no dado do Corpo.
5. **Bazuca:** o livro não informa o alcance, que fica vazio.

## Limites

Nada usa estas contas ainda. Habilidades, fragmentos e cura entram nas tarefas seguintes, e a conferência com as
24 fichas de prova é da m12-15.
