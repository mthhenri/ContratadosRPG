# Verificação — m12-06, marca de versão no banco

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Só banco local.

## A migration

Banco com 3 campanhas e 18 fichas, uma de cada excluída, e seis fichas com datas recuadas. Ids, datas e o
conteúdo de cada registro foram comparados antes e depois de cada passo.

| Passo | Resultado |
| --- | --- |
| `db:migrate` | todos `V4`, inclusive os excluídos; datas e conteúdo idênticos |
| `db:rollback` | tabela e colunas saem; datas e conteúdo idênticos |
| `db:migrate` de novo | idêntico |
| Gatilho de `updated_date` | ligado de novo, e uma edição volta a mudar a data |

## A API

| Critério | Resultado |
| --- | --- |
| API anterior (commit da m12-04) sobre o banco novo | cria campanha, cria ficha e salva a ficha (201, 201, 200); a coluna fica vazia |
| API nova lendo esses registros | `V4` em lista de campanhas, campanha, lista da campanha, acervo e ficha |
| API nova criando | campanha, ficha e cópia gravam `V4` e devolvem `motor` |
| Repositórios no PostgreSQL | `motor-postgres.spec.ts`, 4 testes: as duas marcas em dez leituras, vazio lido como `V4` e marca inexistente recusada pela chave |
| Importar | arquivo sem marca entra como `V4`; `V5` e código inventado são recusados |
| Seed | roda, e nenhum registro fica sem marca |

`TESTAR_POSTGRES_MOTOR=1` liga os testes com banco. A conferência com o site aberto está na
[m12-07](../m12-07-api-com-dois-motores/verificacao.md), junto das três suítes.
