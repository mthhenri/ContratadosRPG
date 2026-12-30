# Verificação da visual-01-base

Conferido em 30/12/2026, com API, banco e site no ar e uma campanha de teste com nomes inventados.

## O que foi olhado

- Análogo: a cópia clicável em [`docs/design/examples/site-v5/`](../../../design/examples/site-v5/README.md).
- Ficha, Fichas, Campanha, Investigação, Combate, Novidades, Cenas, Calendário, Biblioteca, Quadro,
  Perfil e Novo agente, em `1920×1080` e `360×800`. As seis primeiras nos dois temas.
- Ficha, Campanha e Investigação também em `1366×768` e `960×1080`.
- Janelas (Descanso, Membros, Convites, Editar campanha, Novo documento, Excluir ficha), o seletor de
  Patente, o menu de ações, as abas da ficha e o aviso de erro.

## O que só apareceu olhando

| Problema | Correção |
| --- | --- |
| O título em estêncil estava no `VISUAL.md` e nenhuma tela usava | `styles/tema/_titulo.scss`, nas páginas que têm título |
| "Cena planejada" e "Salvo" sumiam no concreto claro | Etiqueta com fundo opaco e letra nas cores `-texto` |
| Aba aberta cortada no celular ("AG…") | A aba cresce com o texto |
| Botões colados no topo da placa | Respiro no cabeçalho do `app-cartao` |

## Peças mudadas e onde são usadas

Nome, entradas e comportamento iguais. Usos no `frontend-v5`: botão 180, botão de ícone 68, modal 62,
cartão 50, campo 45, chip 27, stepper 18, segmentado 15, seletor 12, menu de ações 9, abas 7, barra de
recurso 4, notificação 4, confirmação 2.

## O que continua antigo

- Rótulos pequenos em maiúsculas dentro das páginas: cada uma perde os seus quando for vestida.
- No celular, o botão de tela cheia do Quadro fica por cima dos outros, como já ficava.
- A letra na cor do site a 14 px passa dos 3:1 que o `TemaService` exige, e não dos 4,5:1.
