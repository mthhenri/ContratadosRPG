# quadro-04 — verificação

## O que foi entregue

- Fio que sai de um trecho de página: pino na margem da folha (arrastar, Enter) e "Ligar este
  trecho" no editor, com a contagem no rodapé.
- Citação no inspetor do fio e "Trecho apagado".
- Âncora `{tipo, citacao, indiceBloco}` gravada na origem; resolução pura em `shared/`.

## Decisões

As do autor e o desenho da execução estão na spec. Durante a verificação, mais uma: **pino coberto
por outro papel some** (o fio que sai dele termina sobre o papel de cima).

Escolhas além da spec: a biblioteca não tem ícone de pino e o editor usa `vincular`; um fio de página
inteira e um de trecho podem ligar o mesmo par; o inspetor mostra a citação guardada, não o texto
atual do bloco corrigido; a margem interna da folha cresceu para o pino não cobrir o texto; em
`360px` o editor mostra só o botão do bloco onde está o cursor.

## Gates

- `shared`: 1.368 testes. `backend`: 1.456 (mais o de PostgreSQL com `TESTAR_POSTGRES_QUADRO=1`).
  `frontend`: 319 arquivos e 3.949 testes, com as 2 exceções do `P-144` e
  `NODE_OPTIONS=--no-experimental-webstorage` (`P-138`).
- Lint sem erros nos três; builds passam; aviso de orçamento do bundle já conhecido; `repo:test` 14.
- Impacto: `editor-markdown` tem 14 consumidores; sem `rotuloTrecho` o plugin não é registrado.
- Revisão independente do backend: sem vazamento por REST ou socket. Corrigidos: limpeza de citação
  antes de validar o compartilhamento, corte em 500 partindo emoji, nome de DTO, citação limpa sem
  reemitir ao quadro do mestre e citação inventada ou antiga aceita na criação.

## Ao vivo

Frontend próprio na 4301 sobre o backend 3100; dois jogadores, mestre e espectador em `1920×1080`,
jogador em `360×800`. Análogos: o mural da `quadro-02` e o protótipo `prototipo-cena.html`. Capturas
locais em `.artifacts/quadro-04-ligacao-por-trecho/` (fora do Git).

Conferido: pinos ao passar o mouse; arrastar do pino cria o fio; o fio segue o trecho depois de
parágrafos inseridos acima (privada); apagar o texto leva o fio ao pino da página, com "Trecho
apagado"; "Ligar este trecho" no editor e no celular; dois trechos na mesma nota; compartilhar
entrega ao outro jogador e ao espectador a citação vazia do texto apagado; mestre sem pinos ativos no
quadro dos jogadores; papéis sobrepostos; sem overflow no celular.

Achados na tela e corrigidos: botões de 44px empilhados no editor do celular; alfinetes de papel
coberto aparecendo por cima.

## Não verificado e limites

- Tema claro, tela cheia, `960×1080`/`1366×768` e o editor de página do esquadrão com duas pessoas
  usando a ação ao mesmo tempo.
- Remoção de parágrafos acima e página do esquadrão ao vivo: cobertos só pelo teste puro.
- Um bloco corrigido **e** deslocado mais de 3 posições desde que o fio foi criado vira "Trecho
  apagado" (a âncora não é regravada).
- Toque no quadro do celular: o pino de trecho tem 24px; o caminho de 44px é o botão do editor.
- A faixa clicável do fio agora passa sobre os papéis: um toque nela pega o fio.
- Cada bloco de cada página é uma parada de Tab para quem edita.
- Erro de console `editorState` ao fechar o editor: `P-147`, anterior.

## Conferência posterior (2026-11-30)

Tema claro (`1920×1080` e `360×800`), `960×1080` e `1366×768`: quadro, inspetores, editor e janela do ponto, sem overflow. Capturas em `.artifacts/quadro-pendencias-visuais/` (fora do Git).

- **Corrigido:** no desktop, os botões "Ligar este trecho" de blocos vizinhos de uma linha se
  sobrepunham (26px de botão, 24px de linha). Os blocos passaram a ter 28px no mínimo quando a ação
  existe.
- Parágrafos acima apagados: o pino segue o trecho citado.
- Duas pessoas na mesma página do esquadrão, usando a ação juntas: cada uma recebe o próprio trecho.
  O erro de console ao fechar é o `P-147`.
- Página do esquadrão ao vivo (antes da 1.14.0): escrever acima do trecho citado move o pino na tela de
  outra pessoa.
- Medido: cada pausa na escrita reenvia a folha inteira (18,6 KB numa página de 18 mil caracteres; o
  teto da página é 100 mil).

