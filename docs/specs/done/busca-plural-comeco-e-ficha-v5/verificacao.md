# Verificação

29/12/2026, em PostgreSQL 16 local com as migrations até a `0053`. O banco publicado não foi lido nem alterado.

## No banco (`TESTAR_POSTGRES_BUSCA=1`)

`busca-postgres.spec.ts` cria campanha, páginas, documentos e fichas numa transação e desfaz tudo. Os casos de plural, começo de
palavra e ficha 5.0.0 falhavam antes da correção e passam agora. O mesmo arquivo confere a ordem, a sintaxe exata, as permissões
e 15 textos estranhos, como `'`, `(((` e `x:*`, sem erro.

## Palavra pela metade

370 palavras do livro da 5.0.0, cortadas em todos os tamanhos a partir de três letras (2.044 começos): a busca achava a palavra em
45% dos casos e passa a achar em 98%. O que falta são quase todas as cortadas a uma ou duas letras do fim, e as que, cortadas, viram uma palavra
ignorada pelo banco, como "com" e "por".

## Tempo

- 500 páginas de caderno com 3.000 letras cada: até 16 ms.
- 60 fichas com 4.000 letras de anotações cada: cerca de 0,13 s, e 0,16 s para "dan".

## Suítes

API: build, lint sem erro, 1.674 testes passando e 78 pulados por pedirem banco (os 33 da busca foram rodados à parte). `shared`,
`frontend` e `frontend-v5` não mudaram. A busca não foi conferida com o site aberto.
