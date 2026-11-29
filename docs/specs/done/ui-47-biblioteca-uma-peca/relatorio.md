# Relatório — ui-47 (Biblioteca: página e painel como uma peça só)

> Estado: **concluída**, com um limite de verificação registrado abaixo: o seletor de documento do
> Caderno não foi visto ao vivo, porque o banco local não tem nenhuma página de Caderno para abri-lo.

## O que foi entregue

| Entregável | Onde |
|---|---|
| 1. Lista compacta, sem setas fixas | `documento-cartao` (input `compacto`), `lista-documentos` (setas removidas; Subir/Descer no menu do modo Organizar) |
| 2. Ações iguais nos dois tamanhos | `componentes/documento-acoes/` (novo), desenhado pelo `biblioteca-corpo`; página e painel só recebem os eventos |
| 3. "Lendo agora" no painel | `biblioteca-flutuante` provê a `BibliotecaLeitoresStore` para o mestre |
| 4. Criar no topo da lista | "Novo documento" no slot `[bibliotecaAcaoLista]` também na página (o `[bibliotecaAcao]` do cabeçalho saiu) |
| 5. Abrir ao entrar | `documento-ultimo-lido.ts` (novo) e `biblioteca-corpo` (decide uma vez por montagem) |
| 6. Página sem metade vazia | consequência do 5 |
| Remover e ordem no painel | `BibliotecaLeituraStore.remover` e `reordenarRaiz` (forma mestre), com o eco `REMOVIDO` próprio ignorado |
| Ordem compartilhada | `documento-arvore.ts`: `posicaoDoDocumento` e `movimentoDoDocumento`, usados pela lista e pelo ⋯ |
| Primitivo | `app-menu-acoes`: item `perigo` (decisão do autor) |
| 8. Documentação | `DESIGN.md` ("Uma peça só (`ui-47`)", lista, estrutura comum, pastas e a linha do `.menu-acoes`) |

## Decisões tomadas no caminho

- **`perigo` no menu** (autor): campo opcional; nenhum menu existente muda.
- **Título em duas linhas no celular** (agente, achado na verificação): em 360px o chip cortava o
  nome no meio. Continua um cartão por documento.
- **Chip de presença curto na lista** (agente, achado na verificação): só o ícone e o número; a
  palavra "lendo" e os nomes ficam no nome acessível e no tooltip.
- **Entrada na vista única fica na lista** (agente, previsto na spec e confirmado): no celular e no
  painel abaixo de 800px.
- **A página do mestre continua com o estado próprio.** Ela e a `BibliotecaLeituraStore` repetem
  parte da lógica (lista, tempo real, remover, ordem). Juntar as duas seria um refactor maior que a
  tarefa; a duplicação foi reduzida onde a tarefa tocava (as ações agora são um componente só).

## Impacto (skill `gerenciamento-de-impacto`)

`npm run impacto` no cartão (5 consumidores) e na lista (4); o primitivo `app-menu-acoes` foi conferido
à mão.

| Consumidor | Classe | Decisão |
|---|---|---|
| `lista-documentos` (página e painel, três papéis) | pedido | cartão compacto, sem setas |
| `caderno-vinculo-biblioteca` (seletor do Caderno, lista sem organização) | acompanha | ganha a lista compacta; teste verde, **sem captura ao vivo** (ver limites) |
| `busca-documentos` | não muda | segue com o cartão inteiro (o trecho do resultado fica embaixo) |
| `documentos-cena-espectador`, `painel-sem-iniciativa-mestre/jogador` | não muda | cartão inteiro (o `compacto` é opcional, padrão `false`) |
| `app-menu-acoes` (todos os menus) | não muda | `perigo` é opcional; nenhum consumidor existente o passa |
| `biblioteca-flutuante` nas 9 telas que o hospedam | pedido | mesmas ações da página; testes das telas hospedeiras verdes |

## Verificação

**Testes.** `NODE_OPTIONS=--no-experimental-webstorage npx ng test --watch=false` (frontend inteiro):
306 arquivos, 3834 testes, todos verdes. Novos: `perigo` no menu, posição e movimento na árvore,
ordem pelo modo Organizar, ⋯ do painel (Remover e Subir), abrir ao entrar (lembrado, primeiro da
lista, lembrança gravada, celular fica na lista) e o ⋯ do jogador. Os testes das páginas fingem um
celular (`biblioteca-viewport.testing.ts`) quando não são sobre o abrir ao entrar.

**Lint e build.** `npm run lint --workspace=frontend`: 0 erros. `ng build --configuration
development`: ok. Prettier: nenhum arquivo passou de limpo a sujo; três já estavam fora do padrão
antes da tarefa e não foram reformatados.

**Ao vivo** (skills `design-fidelity` e `verify`, servidores do autor, campanha do Codex, contas
locais). Capturas e `medidas.json` em `.artifacts/ui-47-biblioteca-uma-peca/`.

- Análogo: a própria Biblioteca antes da tarefa (captura da `ui-46`) e o hub de cenas.
- Viewports: 1920×1080, 1366×768, 960×1080 e 360×800; página do mestre, do jogador e do espectador;
  painel do mestre e do jogador.
- Estados: entrada sem lembrança (abre o primeiro), com lembrança plantada (abre o Manifesto), ⋯
  aberto (Subir desabilitado no topo, Remover em vermelho separado), modo Organizar, documento aberto
  no celular com o ⋯, edição aberta no painel (as ações somem e voltam ao cancelar), "Lendo agora" no
  painel com um jogador lendo (chip "1" no cartão).
- Nenhum overflow horizontal em nenhuma captura; nenhum erro de página.
- O cartão compacto tem 43px no desktop (antes, cerca de 75px com o tipo embaixo); no celular, 44px
  com uma linha e 56px com duas.
- Painel em 960×1080: a janela fica abaixo de 800px e a entrada fica na lista, como decidido.

**Limites.**

- **Seletor de documento do Caderno não visto ao vivo.** Ele só abre de dentro de uma página do
  Caderno, e o banco local não tem nenhuma. Coberto pelo teste do componente; não criei dados no
  banco do autor.
- **Painel do jogador em 360 não capturado.** Nessa largura a tela do jogador é a da ficha embutida,
  com o menu ⋯ (exceção da `ui-46`), e o script não chegou ao item. O painel é o mesmo componente,
  conferido para o jogador em 1920, 1366 e 960 e para o mestre em 360.
- **Pastas e títulos longos:** cobertos depois, com a Biblioteca de teste que o seed passou a criar
  (`documentos-dev.ts`). Capturas `seed-mestre-1920`, `seed-jogador-1920` e `seed-mestre-360`: subpasta
  com recuo, título de 113 caracteres com reticência, documento de imagem aberto e a pasta da mesa do
  jogador, sem overflow.
