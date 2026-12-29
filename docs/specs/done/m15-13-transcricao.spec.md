# m15-13-transcricao.spec.md

> Task 13 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md). Decisão do autor: remoção total do
> código em 28/12/2026 e, em 29/12/2026, também das tabelas, sem guardar o que houver nelas.

## Objetivo

Tirar da branch e do banco tudo o que sobrou da integração de transcrição, desligada desde 17/10/2026.

## Entregáveis

1. **Migration `0053`:** apaga as dez tabelas e as três funções da transcrição, com o conteúdo.
2. **API:** sai `modules/transcricao`, com as etiquetas e exceções dela na documentação OpenAPI.
3. **Site atual:** saem as páginas sem rota de `modules/transcricao`.
4. **`shared`:** saem os DTOs, os validadores, o enum de estado, os vetores e o gerador deles.
5. **Aplicativo Windows:** sai `desktop/transcriber`.

## Critérios de Aceite

- Banco com todas as migrations: 47 tabelas, sem nenhum objeto com "transcricao" no nome.
- A migration passa com dados dentro das tabelas e também se parte delas já tiver sido apagada à mão.
- Desfazer recria a mesma estrutura, vazia.
- Nada muda nas telas nem nas outras rotas da API.

## Decisões de implementação

- **As migrations `0037` a `0039` ficam.** Já rodaram no banco publicado, e o Knex acusa o arquivo que falta.
- **`.gitignore` mantém as pastas locais do aplicativo,** para que as sobras num PC não entrem num commit.
- **As specs `transcricoes*` ficam** como histórico.

## Fora de Escopo

- Publicar. As tabelas do banco no ar só saem quando a `contratados-5` for publicada, com a autorização do autor na hora.

## Dependências

Nenhuma. Evidências em [`verificacao.md`](m15-13-transcricao/verificacao.md).
