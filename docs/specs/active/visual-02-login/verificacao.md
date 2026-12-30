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

## Aberto

- **A animação num computador e num celular de verdade.** Aqui não há placa de vídeo.
