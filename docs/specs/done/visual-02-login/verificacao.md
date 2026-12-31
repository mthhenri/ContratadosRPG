# Verificação da visual-02-login

Conferido em 30/12/2026, com API, banco e site no ar.

## O que foi olhado

- Análogo: a cópia clicável em [`docs/design/examples/site-v5/`](../../../design/examples/site-v5/README.md), lado a
  lado, nos segundos 5, 12, 30, 40 e 44.5 da parede.
- Login e criar conta em `1920×1080`, `1366×700`, `360×800` e `360×700`, nos dois temas. Cabem sem rolar.
- O painel do Tema, Novidades, senha errada, erros do criar conta, menos movimento e aparelho sem placa de vídeo.
- Sair do login para de desenhar.

## O que só apareceu olhando

| Problema | Correção |
| --- | --- |
| Com Tema e Novidades, o formulário não cabia em 700 px de altura | A marca encolhe em tela baixa |
| Quadrado claro em volta do emblema pequeno | O brilho some antes da beira |
| Emblema branco sumia antes de o desenho aparecer | Ele só some depois |

## Depois de o autor olhar

Conferido em 30/12/2026, no navegador do app.

- A pedido do autor, a primeira calma passou a ser de 5 a 30 segundos, e a luz passou a sair das bordas do
  emblema e das letras. A luz deixou de bater com a cópia.
- Segundos 5, 30 e 40 em `1920×1080` e 5 em `360×800`, no tema escuro. Depois do último reforço da luz
  vermelha, só o 5 e o 30 no computador foram olhados de novo. O tema claro não foi repetido.
- 1813 testes do `frontend-v5` passam. No Node 26 é preciso
  `NODE_OPTIONS=--no-experimental-webstorage`; sem isso, 442 falham já antes da mudança.
- O autor viu a luz e a animação e aprovou ("ficou bom").
