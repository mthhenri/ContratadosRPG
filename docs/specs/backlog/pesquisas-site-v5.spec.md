# pesquisas-site-v5.spec.md

> As pesquisas do site atual que o site novo ainda não tem, levantadas em 29/12/2026 a pedido do autor. Cada uma entra junto
> com a tela dela, não numa task só.

## Objetivo

O site da 5.0.0 pesquisa tudo o que o site atual pesquisa.

## Entregáveis

| Pesquisa | No site atual | Entra com |
| --- | --- | --- |
| Item no inventário da ficha | "Pesquisar no inventário…" | A tela do inventário |
| Habilidade que o agente já tem | "Buscar nas suas habilidades…" | A tela das habilidades |
| Tipo de ficha no acervo: agente, criatura e NPC | Filtro do acervo | O acervo, quando houver criatura e NPC na 5.0.0 |
| Texto e seção do livro | Pesquisa do leitor e "Ir para" (Ctrl K) | m15-10 |
| Item no inventário do esquadrão | "Pesquisar item…" | A tela do inventário do esquadrão |
| Item na calculadora de compras | "Pesquisar item…" | A tela de compras |

Caderno, Biblioteca, calendário, usuários, loja e catálogo de habilidades já existem no site novo.

## Critérios de Aceite

- Cada pesquisa faz o que a do site atual faz, no computador e no celular.
- Todas ignoram acento e maiúscula: "municao" acha "Munição". Isso inclui duas que já existem no site novo e ainda pedem o
  acento: a escolha de documento no calendário e a lista de usuários.

## Decisões de implementação

- Filtram o que a tela já carregou: nenhuma pede tabela, índice nem rota.
- Uma função só para ignorar acento. Hoje há cópias em `modules/ficha/normalizar-texto.ts`, `shared/ui/paleta` e
  `shared/ui/seletor` do `frontend-v5`.

## Fora de Escopo

- Mudar o site atual.
- Pesquisa nova, que o site atual não tem.

## Dependências

As telas do site novo.
