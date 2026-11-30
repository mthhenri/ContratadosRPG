# quadro-06 — verificação

## O que foi entregue

- Canal `quadro:presenca` no gateway: retransmite sem decodificar nem gravar, com identidade do
  servidor, limite de 20 por segundo por conexão e saída anunciada na queda, na saída da campanha e na
  troca de acesso.
- Mãos na tela, item na mão de outra pessoa (contorno, nome e aviso ao tentar arrastar), fio sendo
  puxado e a linha "No quadro".
- Ícones `mao-aberta` e `mao-fechada`.

## Decisões

Do autor (30/11/2026): criar os dois ícones de mão; reusar os quadrados de presença do Caderno, com
"você" contornado; corrigir junto a dica que não aparecia em tela cheia.

Da execução, além da spec:

- Com a mão num item "Só eu vejo", o conteúdo vai só ao mestre; para os demais a mão some e a pessoa
  continua na linha. A prévia do mestre como espectador se comporta como um espectador.
- Os eventos de gravação ganharam `acao` (autor e tipo). O que muda por privacidade, Biblioteca ou
  Caderno sai sem ela e não aparece na linha.
- A pessoa fica na linha enquanto se anuncia (a cada 10 s; sai após 75 s sem anúncio); a mão some com
  60 s parada.
- Outra aba da mesma conta não aparece como outra pessoa.

## Fora da spec, nesta entrega

- Tooltip em tela cheia: anexado ao elemento ampliado. Só muda quando há tela cheia, e só o quadro a
  usa.
- Editor de página com "Ligar este trecho": blocos com 28px no mínimo fora do celular, para os botões
  não se sobreporem (achado na conferência da `quadro-04`).

## Gates

- `shared`: 1.375 testes. `backend`: 1.473. `frontend`: 323 arquivos e 3.985 testes, com as 2 exceções
  do `P-144` e `NODE_OPTIONS=--no-experimental-webstorage` (`P-138`).
- Lint sem erros em `shared` e `backend`; no `frontend`, só o `P-149`, anterior. Builds passam, com o
  aviso de orçamento do bundle já conhecido; `repo:test` 14.

## Revisão independente

Corrigidos: a prévia de espectador do mestre narrava e animava o que era "Só eu vejo"; a saída podia
ser reenviada sem limite; num arrasto privado longo a pessoa sumia da linha e a mão ficava congelada
no ponto de onde o item saiu; aba em segundo plano saía e voltava da linha a cada minuto.

## Ao vivo

Frontend 4300 sobre o backend 3100, com mestre, dois jogadores e espectador. Análogos: o
`prototipo-cena.html` aprovado (mão, selo, linha) e o indicador de presença do Caderno. Capturas em
`.artifacts/quadro-06-presenca-ao-vivo/` (fora do Git).

Conferido: duas mãos, nos dois jogadores e no espectador, que não aparece como mão; arrasto seguido
na outra tela; contorno, nome e aviso, sem o item se mover para quem tentou; soltar sem salto; linha
com a ação, "Você" para quem fez; fio puxado visto pelo jogador e pelo espectador; arrasto de nota
privada sem mover nada para o outro jogador e visível ao mestre; mestre no próprio quadro sem mãos;
mão parada 62 s sumindo e voltando; fechar a aba tira a mão e a pessoa; `1920×1080`, `1366×768`,
`960×1080`, `360×800` (toque emulado) e tema claro, sem overflow; tela cheia com a dica.

## Não verificado e limites

- Aparelho físico (o toque foi emulado).
- No tema claro, os quadrados de presença têm pouco contraste (estilo que o Caderno já usa).
- No celular, afastado, o nome no alto do item fica ilegível; o nome junto da mão continua legível.
- O movimento por setas não é anunciado como "segurando".
- A última ação vale desde que a tela abriu; não é gravada. Categorias não entram nela.

## Antes da 1.14.0 (2026-11-30)

- **Queda e volta da conexão** (um proxy derrubado só para um jogador): a linha mostra "Sem conexão ao
  vivo" e as mãos somem dos dois lados; na volta o quadro é relido, com o que mudou, e as mãos voltam.
- **Toque emulado de quem emite** (`360×800`): arrastar um item e puxar um fio aparecem na outra tela;
  cancelar o gesto tira o fio e a mão.

