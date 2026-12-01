# Verificação — investigacao-mesa-lado-a-lado (2026-12-01)

## Gates

- Frontend: 330 arquivos, 4062 testes passando (com `NODE_OPTIONS=--no-experimental-webstorage`, P-138).
- Lint do frontend sem erros e `npm run repo:verificar` aprovado.

## Tela real

Playwright sobre os servidores já no ar, com a campanha de teste e rolagens registradas por API. Capturas locais
em `.artifacts/investigacao-mestre-menos-poluida/` (fora do Git).

| Viewport | Biblioteca aberta | Biblioteca fechada |
|---|---|---|
| 1920×1080 | empilhado, histórico 316px | lado a lado, histórico 777px, quadro 1068px |
| 1920×920 | empilhado, histórico 160px | lado a lado, histórico 617px, quadro 1068px |
| 1600×760 | empilhado, histórico 160px | lado a lado, histórico 457px, quadro 748px |
| 1500×800 | empilhado, histórico 160px | lado a lado, histórico 497px, quadro 648px |
| 1366×768 e 360×800 | sem mudança | sem mudança |

Em 1500 a 1920 também: só rolagens fechadas, só agentes fechados, as duas fechadas e a reabertura pela faixa.
A coluna não rolou e a página não teve rolagem horizontal em nenhum estado.

Corrigido na inspeção: em 1500 e 1600 o cartão do palco cobria botões do quadro; ele desce abaixo de 1700px.

## Limites

- Não observados na tela: foco só por teclado, outros navegadores, cena encerrada.
- Com a Biblioteca aberta, o histórico segue pequeno (160px em janela de até 920px).
