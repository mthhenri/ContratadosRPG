# Verificação — m13-05, formato e gravação

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## No banco real (`TESTAR_POSTGRES_FICHA=1`)

| Situação | Resultado |
| --- | --- |
| Dois golpes ao mesmo tempo, de 12 e 7 | 60 de Vida vira 41, em duas revisões |
| Vinte mudanças ao mesmo tempo, em duas partes | ficam todas |
| O mesmo envio, três vezes juntas e uma depois | vale uma vez, e todas as respostas são iguais |
| Voltar a um ponto, e desfazer a volta | a ficha fica idêntica à daquele ponto, nas duas |
| Mudar a Vida | menos de 1 KB, na ida e na volta |
| Quem só visualiza | não recebe o privado na ficha nem na revisão, não muda e não lê o histórico |
| Jogador comum com concessão | recusado |

A migration `0050` subiu, desceu e subiu de novo.

## Nos testes sem banco

- As 24 fichas de prova, guardadas e lidas, dão os 1.406 números.
- 40 sequências sorteadas de mudanças: voltar a cada revisão devolve a ficha daquele ponto.
- Recusados, com o endereço do problema: campo a mais, total guardado, código fora das listas, número fora do intervalo
  e envio com mais de 100 mudanças.

## Na API compilada

Criar, mudar, listar, voltar, ver no acervo e excluir funcionam pelas rotas. As rotas da 4.1.4 recusam a ficha 5.0.0
com aviso. Uma ficha da 4.1.4 abre, muda a Vida e é salva inteira como antes.

| Suíte | Resultado |
| --- | --- |
| Contas (`shared`) | 2.039 de 2.039 |
| API | 1.701 de 1.701, com 122 que pedem banco |
| Lint | 0 erros |

## Limites

- Ainda não há tela. O tempo real e a fila sem conexão são da m13-06.
- As fichas 5.0.0 não se duplicam nem se importam ainda.
- As suítes dos dois sites não rodaram: nenhum arquivo deles mudou.
