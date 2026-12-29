# Verificação — m15-13, saída da transcrição

> 2026-12-29, sobre `b723396b`. Banco: PostgreSQL 16 local e descartável, com todas as migrations. O banco publicado não
> foi tocado nem lido.

## Migration `0053`

| Situação | Resultado |
| --- | --- |
| Antes | 57 tabelas |
| Depois, com uma sessão, uma faixa, uma execução e um segmento gravados | 47 tabelas, nenhuma função nem objeto com "transcri" no nome |
| Com duas das dez tabelas já apagadas à mão | passa, sem erro |
| Desfazer | a estrutura exportada volta idêntica à de antes, com os cinco estados e sem dados |
| Aplicar de novo | passa |

## Código

| Conferência | Resultado |
| --- | --- |
| `shared` | compila, lint sem erro, 3.286 testes passam |
| API | compila, lint sem erro, 1.645 testes passam e 45 pedem banco e não rodaram |
| `frontend` e `frontend-v5` | compilam |
| Contratos OpenAPI | gerados de novo: só saíram os da transcrição |

Os testes que deixaram de existir são os da própria transcrição.

## Limites

- As suítes do `frontend` e do `frontend-v5` não rodaram, nem o lint deles. Do `frontend` saíram só páginas sem rota, e
  o `frontend-v5` não mudou.
- O site não foi aberto: nenhuma tela muda.
- A migration ainda não rodou no banco publicado. Isso acontece na publicação da `contratados-5`.
