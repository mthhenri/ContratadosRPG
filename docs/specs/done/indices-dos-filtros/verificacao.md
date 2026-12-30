# Verificação — índices dos filtros

> 2026-12-29, PostgreSQL 16 local, dados inventados. O banco do site no ar não foi consultado.

## Como foi medido

Cada método dos repositórios rodou contra uma conexão falsa que guarda o SQL: 299 consultas, 271 diferentes. Todas,
menos uma contagem que depende do nome da tabela, passaram pelo `EXPLAIN` com a leitura de tabela inteira desligada, para
mostrar as que não têm índice nenhum. Depois, 242 rodaram com `EXPLAIN ANALYZE`; as outras são gravações que os dados
inventados não aceitam. O tempo é a mediana de três rodadas.

Para repetir: [`backend/tools/indices`](../../../../backend/tools/indices/README.md).

O banco tinha 400 mil rolagens (60 mil numa campanha só), 200 mil eventos de combate, 200 mil mudanças de ficha, 40 mil
lugares e 30 mil fios de quadro, 30 mil páginas, 20 mil documentos, 6 mil fichas e 300 campanhas.

## Antes e depois

| Consulta | Antes | Depois |
| --- | --- | --- |
| Rolagens da campanha, 50 mais novas | 42,5 ms | 0,3 ms |
| Histórico público da campanha, uma página | 32,4 ms | 0,3 ms |
| Total do histórico público | 20,1 ms | 11,9 ms |
| Histórico da ficha, uma página | 10,2 ms | 0,1 ms |
| Total do histórico da ficha | 3,7 ms | 1,0 ms |
| Tirar do quadro os fios de um item apagado | 6,9 a 11,8 ms | 0,2 ms |
| Apagar faixa de data do quadro | 3,3 ms | menos de 0,1 ms |
| Apagar categoria do quadro | 2,5 ms | menos de 0,1 ms |
| Onde uma página está anexada no calendário | 0,9 ms | menos de 0,1 ms |
| Tirar da cena um documento escondido | 0,5 ms | menos de 0,1 ms |

Depois da migration, só duas consultas não têm índice que sirva: a lista de usuários da gestão e a importação do livro,
que lê uma tabela de duas linhas. Das medidas, só o total do histórico público passa de 4 ms, porque conta 60 mil linhas.

**30/12, com os scripts já no repositório:** mesmas 271 consultas, e o total do histórico público entre 10 e 12 ms. Os dados
inventados passaram a respeitar os checks do banco, e com isso a importação do livro também foi medida: até 111 ms, só ao
publicar regras. Outras cinco ficam perto do limite, até 7,5 ms, e nem todas passam em toda rodada.

## Testes

- `quadro-postgres.spec.ts`: some o fio que chega ao item e o que sai dele, e fica o que liga outros dois lugares. Passou
  antes e depois da troca da consulta.
- Migration: ida, volta e ida de novo. O esquema final é idêntico, e a volta recria os dois índices antigos.

## Limites

- São tempos do banco, sem rede nem servidor.
- O tamanho real das tabelas do site no ar não é conhecido. Com poucas rolagens, a diferença não se percebe.
