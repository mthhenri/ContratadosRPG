# Verificação — m12-13, estado e recuperação

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| Tabelas comparadas com `sistema-v5.0.0.md` | grupos e testes das condições, pesos de cena, magnitudes, próteses, Morrendo, descanso, descanso na Base, Energéticos e itens de cura |
| Exemplos do livro | lesão de 170 contra 110; Morrendo 15, 20 e 25; Medo com DT 25; descanso médio insalubre 27 e 0; Alojamento 50 e 38; Enfermaria 45 e 57 |
| Lesão Mortal | Vigor 4 vai a 2 e a Vida do Nível 7 vai de 97 a 84 |
| Condições na Defesa | Exposto e Vulnerável somam −7; Exposto por três motivos continua −2 |
| `shared` | 1779 de 1779 testes. Lint da pasta sem aviso, build ok |

## Decisões do autor (28/12/2026)

- **Prótese Pesada** ocupa 1, 2 ou 3 de inventário, pelo grau da lesão: Leve, Grave ou Mortal.
- **Crítico em Morrendo** só acorda quem também alcança a DT. Abaixo dela, o agente morre mesmo com um 20.

O texto do livro ainda não diz as duas coisas.

## Leituras feitas aqui

- Breu, Escuridão e Cego juntos contam uma vez, pela pior: não enxergar por dois motivos não piora a conta.
- A Grave com Reparo passa a contar como Leve, também na hora de juntar com outra Leve.
- A Fobia da Cicatriz conta como um gatilho, sem corte. O dado extra do Experimento só vem de Medo ou Trauma.
- O limite de Traumas não fica negativo: um Experimento de Vontade 0 não se aposenta sem nenhum Trauma.
- Na cura, a falha desce o degrau antes de as habilidades subirem.
- Supressor Cognitivo e Solução Energizante usam o atributo de quem recebe, sem ficar abaixo de 0.
- A unidade de Vida do descanso não fica abaixo de 0.

## Limites

Nada usa estas contas ainda. A conferência com as 24 fichas de prova é da m12-15.
