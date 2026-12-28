# Verificação — m12-16, contas das cenas

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| Tabelas comparadas com `sistema-v5.0.0.md` | ações de investigação, Cooperação, modos, Manobras das duas cenas, ritmos e Progresso |
| Arredondamentos | perda 9 com Observar: 5 por acerto; com Prender o Fôlego: 4; com os dois: 2 |
| Pontas | Cooperação entre 0 e 10; Furtividade até 100; Ruído nunca negativo; passo nunca negativo; Destreza negativa sem reserva |
| `shared` | 25 testes novos e os 24 do seletor de motor. Lint da pasta sem aviso |

## Leituras feitas aqui

- Um crítico que não alcança a dificuldade é falha, como em Morrendo.
- Na Busca, cada D100 é comparado com a Furtividade de antes da Busca.
- Observar vale antes do Prender o Fôlego, porque dura até o fim da cena.
- Cada agente que passa no Atrapalhar tira 1 casa de quem persegue.
- Na Pressão, o grupo inclui quem fez outra ação.

## Em aberto

- Se o Segundo Fôlego vale ao falhar diante de uma casa de Medo. Por enquanto, não vale.

## Limites

Nada usa estas contas ainda. A `cenaTemIniciativa` já existia; ela só deixou de importar de fora do motor, que o lint
proíbe.
