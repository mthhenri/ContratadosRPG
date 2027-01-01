# Juntar `BaseRepository` e `GenericRepository`: análise

> Pedida pelo autor em 01/01/2027 ("em tese eles deveriam ser a mesma coisa"). Só análise; nenhum código mudou.

## Como está

- `BaseRepository`: quatro ajudas para SQL escrito à mão (consulta, comando, exclusão lógica e lista paginada).
- `GenericRepository`: operações prontas a partir de uma entidade declarada. Não tem as ajudas de SQL.
- Usam a genérica 3 repositórios: `usuario`, `ficha-acesso` e `calendario-evento`.
- Usam a base 19, com cerca de 7 mil linhas, 155 consultas e 73 comandos à mão.
- Os dois já entram na mesma transação, então juntar não muda o que é gravado junto.

## O que impede de só apagar a base

A genérica exige uma entidade, e a entidade exige os campos da tabela e as DTOs de listar e recuperar. Vários
repositórios cuidam de mais de uma tabela (`quadro`, `encontro`, `campanha`, `documento-pasta`), e parte do SQL não
cabe na genérica (árvores de pasta e de peça, importação de livros). Falta ainda, para a ficha: ligação que pode
faltar, dono e campanha juntos e travar o registro.

## Caminhos

| | O que faz | Risco |
|---|---|---|
| A (recomendado) | Uma classe só: a genérica ganha as ajudas de SQL e a entidade passa a ser opcional. Os 19 trocam a classe de que herdam; o SQL fica igual. Cada feature ganha entidade depois, quando for mexida. | Baixo: nenhuma consulta muda |
| B | Declarar as entidades dos 19 agora e só então juntar. | Médio: muitas DTOs novas antes de qualquer ganho |
| C | Reescrever o SQL nas operações da genérica. | Alto: muda consulta de permissão e de tempo real, e ainda sobra SQL à mão |

Em A, o tipo tem de impedir que um repositório sem entidade chame `listar`, `criar` e as outras.
