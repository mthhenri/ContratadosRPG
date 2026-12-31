# Ensaio da publicação

Confere, só no computador, se a versão nova da API e as migrations novas entram sem quebrar o site que está no ar. Os
scripts recusam API e banco que não sejam locais.

| Comando (`npm run … --workspace=backend --`) | O que faz |
| --- | --- |
| `ensaio:usar-api <api> [marca]` | faz as ações de uma mesa (criar, salvar, mudar a Vida, rolar, combater) e conta as falhas |
| `ensaio:carregar-api <api> <segundos>` | lê e grava sem parar, para rodar junto com as migrations |
| `ensaio:fotografar-banco <arquivo> [foto anterior]` | guarda um resumo de cada linha do banco e, com a foto anterior, mostra o que mudou |
| `ensaio:comparar-apis <antiga> <nova>` | faz as mesmas leituras nas duas, com cada usuário, e agrupa as diferenças |
| `ensaio:comparar-tempo-real <antiga> <nova>` | conta os avisos que cada pessoa recebe nas duas |

## Preparo

- PostgreSQL 16 **só para o ensaio**, com um banco vazio chamado `contratados_rpg`, o único nome que o seed aceita. Os
  scripts gravam nele.
- As variáveis de banco do `.env` apontando para ele, com `APP_AMBIENTE=development` e `ARMAZENAMENTO_PROVEDOR=local`.
- As imagens da `master` e da branch, feitas com o `Dockerfile` de cada uma: a das migrations (`--target migrator`) e a
  final. As duas APIs usam o mesmo banco, em portas diferentes (`APP_PORTA`). Aqui, 3100 é a antiga e 3200, a nova.

## Ordem

1. Com a versão antiga: `db:migrate`, `db:seed:dev` e a API na 3100.
2. `ensaio:usar-api -- http://localhost:3100 antes` e `ensaio:fotografar-banco -- antes.json`.
3. `ensaio:carregar-api -- http://localhost:3100 15` e, enquanto ele roda, o `db:migrate` da versão nova.
4. `ensaio:fotografar-banco -- depois.json antes.json`. Só podem aparecer a ficha que a carga mexeu, as rolagens que ela
   criou e as tabelas que a versão nova tira ou põe.
5. A API nova na 3200. `ensaio:usar-api` nas duas: a antiga precisa funcionar no banco novo, porque é ela que volta se
   algo der errado.
6. `ensaio:comparar-apis` e `ensaio:comparar-tempo-real`. Cada diferença precisa de uma explicação.
7. A volta: `db:rollback` da versão nova, outra foto, e `ensaio:usar-api` na antiga.

**Repita o passo 3 algumas vezes, com bancos iguais.** Um pedido e a migration podem esperar um pelo outro, e o banco
cancela um dos dois. Isso é raro e não aparece em toda rodada
([verificação](../../../docs/specs/active/m12-08-publicar-a-separacao/verificacao.md)).
