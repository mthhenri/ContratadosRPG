# Verificação — m13-02, endereços na API

> 2026-12-28, só na máquina local. Os endereços `https` abaixo foram só enviados como `Origin`, sem acessar nada
> no ar.

## Na API rodando, com `4300` e `4301` na lista

| Origem | Pedido | Socket.IO |
| --- | --- | --- |
| `http://localhost:4300` (4.1.4) | aceita | aceita |
| `http://localhost:4301` (5.0.0) | aceita | aceita |
| `http://localhost:4302` | recusada (500, como já era) | resposta sem o cabeçalho de CORS, e o navegador a descarta |

Os dois sites abertos ao mesmo tempo leram e gravaram pela mesma API.

## Na imagem Docker da API

| `APP_FRONTEND_ORIGEM` | Endereço atual | Endereço do site novo | Um de fora |
| --- | --- | --- | --- |
| só o atual, como em produção | aceita | recusa | recusa |
| os dois, separados por espaço | aceita | aceita | recusa |

As duas subiram e responderam `/health`. A imagem foi feita sem o `apt-get` do `Dockerfile`, porque a rede da
máquina de teste não o alcança; ele só instala compiladores de reserva.

## Suítes

A da API está na [m13-03](../m13-03-trava-de-tester/verificacao.md). Os testes da regra ficam em
`backend/src/core/origem/origem-permitida.spec.ts` e `config.service.spec.ts`.
