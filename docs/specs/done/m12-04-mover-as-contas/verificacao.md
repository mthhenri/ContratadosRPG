# Verificação — m12-04, mover as contas

> 2026-12-27, no mesmo ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md). Logs, JSON dos
> testes, capturas e a compilação anterior ficam em `.artifacts/m12-04-mover-as-contas/`, só na máquina
> em que rodou.

## O que mudou

- 166 arquivos de `shared/src/regras` foram para `shared/src/motores/v4`. Neles só mudaram linhas de
  importação e, em três testes, o caminho de um arquivo lido.
- Seis arquivos de `shared/src/dtos` importam as contas e ganharam o caminho novo.
- O apelido `@contratados-rpg/shared/regras/*` está no `exports` do `shared/package.json` e em uma
  linha do `frontend/tsconfig.json`, o único arquivo alterado no site. Na API, só um comentário.
- Trava de lint `local/motores-separados`, em `shared/tools/eslint/`, com 24 testes.
- Documentos, skills e uma spec do backlog com o caminho novo.

### Impacto — `shared/src/regras` (caminho)

Pontos cegos conferidos: leitura de arquivo por caminho relativo, `import()`, `require()`, scripts,
Dockerfile, publicação e `scripts/impacto.mjs`, que acha consumidores pelo nome exportado.

| Consumidor | Classe | Decisão |
| --- | --- | --- |
| Pastas das contas e 6 DTOs do `shared` | pedido | caminho novo |
| API, ferramentas da API e site | acompanha, sem efeito | nenhuma edição, pelo apelido |
| 3 testes que leem arquivos | quebra | caminho novo |

## Nenhuma conta mudou

| Prova | Resultado |
| --- | --- |
| JavaScript e tipos compilados das contas, antes e depois | 202 arquivos, idênticos fora o caminho de importação |
| Nomes dos testes, antes e depois | nenhum sumiu nem mudou de resultado no `shared` e na API; no site, a lista de nomes é idêntica |
| Valores esperados nos testes | nenhum alterado |

| Suíte | m12-03 | m12-04 |
| --- | --- | --- |
| `shared` | 1.403 de 1.403 | 1.427 de 1.427: os mesmos 1.403 e os 24 da trava |
| API | 1.547, com 102 sem banco | 1.547, com 102 sem banco |
| API com banco (14 dos 102) | passaram | passaram |
| Site | 4.141 de 4.144 | 4.144 de 4.144 |

As três falhas da `P-151` não apareceram, sem que nada as tenha corrigido: a rodada foi mais rápida
(3 min 15 s contra 9 min 34 s), o que combina com falha por lentidão. O item continua aberto.

Lint sem erro nos três pacotes, e os três compilam. O `shared` foi compilado depois de apagar a pasta
`dist`, para a cópia antiga não esconder erro.

## A trava

Além dos testes, um arquivo provisório em `motores/v5` que importava as listas da 4.1.4 e outro em
`motores/v4` que importava a V5 foram recusados pelo lint do pacote. Os dois foram apagados.

## O site em uso

Mesmo roteiro da m12-03, com jogador e mestre na mesma ficha: a Vida foi de 40 para 39, foi salva,
continuou depois de recarregar e apareceu para o mestre sem recarregar. Nenhum erro no navegador.

As 27 capturas foram comparadas ponto a ponto com as da m12-03, em `1920×1080` e `360×800`. Entrar, as
sete telas de Simulação e as Regras são idênticas. Campanha e ficha só diferem na área do número da Vida,
que o próprio teste mudou.

## Limites

- Um comentário em `criar-criatura.page.spec.ts`, no site, ainda cita o caminho antigo. A spec do
  milestone proíbe editar teste do site.
- Impedir que o site importe o seletor fica para a m12-05, quando ele existir.
- Quem já tem o projeto instalado precisa rodar `npm run build --workspace=shared` depois de atualizar.
- Só Chrome. Nada foi publicado.
