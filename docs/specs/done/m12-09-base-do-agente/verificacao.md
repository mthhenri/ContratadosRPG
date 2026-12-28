# Verificação — m12-09, base do agente

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md).

## Provas

| Critério | Resultado |
| --- | --- |
| Exemplos do livro | 97 de Vida, 50 de Energia, limite 9, DT 23 e golpe que passa 3 |
| Tabelas comparadas com `sistema-v5.0.0.md` | 21 Níveis com pontos e melhorias, 12 penalidades, Energia das três classes |
| Bordas | Nível 0 e 20, atributo 0 e negativo em dados, Vida, Energia, DT, Iniciativa e Deslocamento |
| Bônus de Defesa | sobe as três reações vindo de escudo, fragmento, habilidade, condição e ajuste |
| Conta aberta | parcelas somam o total; a ordem dos bônus não muda nada |
| `shared` | 1.534 de 1.534 testes: os 1.443 de antes e 91 novos. Lint sem erro, build ok |

A pasta `_livro/` lê o livro só para os testes e fica fora do build.

## Leituras feitas aqui

- **Metade de um golpe de dois tipos:** metade do golpe inteiro, repartida sem perder ponto (5 + 5 vira 2 + 3).
- **[ABERTO] Resistência a dano num golpe de dois tipos:** desconta uma vez, do golpe inteiro. O livro só diz que
  cada parte enfrenta a resistência do seu tipo. A pergunta está com o autor.
- **Corte de Medo ou Trauma e Ofegante juntos:** o primeiro para em 2, o segundo em 1, como cada texto diz.

## Limites

Os bônus ainda entram à mão nos testes. Quem os produz são as tarefas m12-10 a m12-13, e a conferência com as 24
fichas de prova é da m12-15.
