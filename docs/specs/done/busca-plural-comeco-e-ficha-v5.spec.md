# busca-plural-comeco-e-ficha-v5.spec.md

> Dois defeitos achados em 29/12/2026, na revisão dos índices e das pesquisas do banco.

## Objetivo

A busca do Caderno e a da Biblioteca acham o que a pessoa procura também no plural e pela metade, e a do Caderno volta a
achar as anotações das fichas 5.0.0.

## Problema

- **Ficha 5.0.0:** a busca lia só `dados.anotacoes`, da 4.1.4. A 5.0.0 grava em `dados.textos.anotacoes`.
- **Plural:** a configuração `contratados_portugues` tira o acento antes de achar o radical, e várias palavras ficam com um
  radical no singular e outro no plural: "missão" e "missões", "arma" e "armas", "homem" e "homens", "fuzil" e "fuzis".
- **Palavra pela metade:** "quaren" não achava "quarentena".

## Entregáveis

1. `backend/src/core/busca`: separa o termo em palavras e monta a consulta das duas buscas.
2. `PaginaCadernoRepository` e `DocumentoRepository` usam essa consulta; o Caderno lê as anotações das duas versões.

## Critérios de Aceite

- Singular acha plural e plural acha singular, com ou sem acento.
- O começo de uma palavra, a partir de três letras, acha a palavra.
- O que tem a palavra como foi escrita vem antes das outras formas.
- Aspas, `-palavra` e `or` continuam como a busca exata de antes.
- Nenhum texto digitado dá erro.
- As permissões não mudam: cada um acha só o que já podia ler, e o total não conta os ocultos.

## Decisões de implementação

- **Só na consulta:** nenhuma migration. Mudar a configuração do banco pediria refazer todos os vetores.
- **O começo é comparado com a palavra sem acento,** e não com o radical: assim "casa" não acha "castelo".
- **`ix_ficha_anotacoes_busca` deixa de ser usado,** porque a expressão dele só lê o formato da 4.1.4. A busca filtra antes
  pela campanha, e 60 fichas com anotações longas levaram cerca de 0,13 s.
- **Vale para os dois sites,** que usam a mesma API.

## Fora de Escopo

- As pesquisas que faltam no site novo (inventário, habilidades, livro, itens do esquadrão e acervo).
- Publicar.

## Dependências

Nenhuma. Evidências em [`verificacao.md`](busca-plural-comeco-e-ficha-v5/verificacao.md).
