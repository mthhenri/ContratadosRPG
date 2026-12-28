# m13-02-enderecos-na-api.spec.md

> Task 2 do milestone [`m13-site-v5-e-ficha.spec.md`](../backlog/m13-site-v5-e-ficha.spec.md), passo 24 do plano.

## Objetivo

A mesma API atende o site da 4.1.4 e o da 5.0.0, cada um no seu endereço, nos pedidos e no tempo real.

## Entregáveis

1. **`APP_FRONTEND_ORIGEM` aceita uma lista**, com os endereços separados por espaço. Vírgula não serve como
   separador na publicação: o `gcloud run deploy --set-env-vars` já a usa entre uma variável e outra. Um
   endereço só, como está hoje em produção, continua valendo sem mudar nada.
2. **Uma regra só para os dois caminhos.** O CORS dos pedidos (`main.ts`) e o do Socket.IO (`WsIoAdapter`)
   passam a usar a mesma função, em vez de cópias. Cada endereço `https` da lista libera também as prévias do
   próprio projeto no Cloudflare Pages, como hoje.
3. `.env.example` já traz os dois endereços locais, `4300` e `4301`. `README.md`, `docs/DEPLOY.md` e
   `docs/SYSTEM.SPEC.md` explicam a lista.

## Critérios de Aceite

1. Testes da regra: endereço da lista, prévia de cada projeto, pedido sem origem, endereço de fora, endereço
   parecido (`https://contratados-rpg.pages.dev.exemplo.com`) e lista de um item só.
2. Com a API real e os dois sites abertos ao mesmo tempo: login, leitura, gravação e tempo real funcionam nos
   dois, e um terceiro endereço é recusado nos dois caminhos.
3. A imagem Docker da API sobe com um endereço só, como em produção, e com a lista.
4. Testes, lint e build da API.

## Fora de Escopo

- Mudar a variável em produção e criar o projeto na Cloudflare. Ficam para a publicação do site novo.
- O erro 500 que uma origem recusada recebe hoje.

## Dependências

- [`m13-01-site-novo`](m13-01-site-novo.spec.md).
