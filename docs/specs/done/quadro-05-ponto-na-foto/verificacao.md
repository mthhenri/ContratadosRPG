# quadro-05 — verificação

## O que foi entregue

- "Marcar ponto" na foto, com janela da imagem grande (clique ou teclado), e o fio saindo do ponto.
- Rótulo do ponto e "Remarcar ponto" no inspetor do fio.
- Foto inteira na polaroide e no inspetor; `P-146` corrigido.

## Decisões

As do autor e o desenho da execução estão na spec. Escolhas além dela: imagem pequena continua
preenchendo a largura da polaroide; renomear e remarcar gravam a âncora inteira.

## Gates

- `shared`: 1.372 testes. `backend`: 1.459 (mais o de PostgreSQL com `TESTAR_POSTGRES_QUADRO=1`).
  `frontend`: 320 arquivos e 3.964 testes, com as 2 exceções do `P-144` e
  `NODE_OPTIONS=--no-experimental-webstorage` (`P-138`).
- Lint sem erros; builds passam; aviso de orçamento do bundle já conhecido; `repo:test` 14.
- Impacto de `app-quadro-papel`: o mural e a prévia do inspetor; em ambos a foto deixa o corte 3:2.
- Revisão independente: sem defeito de permissão ou vazamento. Corrigidos: prévia achatada no
  inspetor, rótulo com meio emoji dando 500 e alteração do fio gravada em duas etapas.

## Ao vivo

Frontend próprio na 4301 sobre o backend 3100; mestre, dois jogadores e espectador. `1920×1080` e
`360×800`. Análogos: o mural da `quadro-04` e o modal do editor de página. Capturas locais em
`.artifacts/quadro-05-ponto-na-foto/` (fora do Git).

Conferido: foto larga, muito alta e pequena; marcar por clique e por teclado; fio alinhado ao círculo
(0,0 a 0,1px) com a foto girada, em duas larguras de tela; rótulo ao passar o mouse; remarcar; o
outro jogador vê os pontos; ponto do quadro do mestre ausente do jogador e do espectador; inspetor no
celular com o cabeçalho à vista; sem overflow.

## Não verificado e limites

- Tema claro, tela cheia (o `appTooltip` pode não aparecer nela, em qualquer ponto da tela),
  `960×1080` e `1366×768`; toque real num aparelho.
- Mover a foto e dar zoom com o ponto marcado: cobertos pelo teste puro, não repetidos na tela.
- Dois jogadores renomeando e remarcando o mesmo ponto: a última gravação vence e pode desfazer a
  outra, como já acontece com o rótulo do fio.
- Dois fios com o mesmo ponto desenham um círculo sobre o outro; remarcar não verifica repetição.
- Antes de a imagem carregar, a polaroide não reserva a altura: há um salto, e o "Ver tudo" da
  primeira visita pode calcular com fotos baixas.
- No celular, "Marcar ponto" fica logo abaixo da dobra da folha do inspetor.

## Conferência posterior (2026-11-30)

Tema claro (`1920×1080` e `360×800`), `960×1080` e `1366×768`: quadro, inspetores, editor e janela do ponto, sem overflow. Capturas em `.artifacts/quadro-pendencias-visuais/` (fora do Git).

- Mover a foto e dar zoom: o fio continua no círculo (0,0 a 0,1px).
- Toque emulado em `360×800`: o círculo abre a ligação e tocar a imagem marca o ponto. Afastado pelo
  "Ver tudo", o círculo fica com poucos pixels, como todo o mural.
- Tela cheia: a janela do ponto abre por cima; a dica não aparecia e foi corrigida com a `quadro-06`.
- Continua sem verificação: aparelho físico.
