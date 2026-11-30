# quadro-07 — verificação e impacto

> Anexo de [`quadro-07-cena-investigacao.spec.md`](../quadro-07-cena-investigacao.spec.md). Evidência local
> em `.artifacts/quadro-07-cena-investigacao/` (ignorada pelo Git); este texto não depende das imagens.

## Decisões tomadas com o autor

1. **Outras telas de cena:** só a Investigação foi implementada. As demais viraram uma proposta para o autor
   escolher ([`cenas-redesign-outras-telas`](../../backlog/cenas-redesign-outras-telas.spec.md)).
2. **Ficha do jogador na cena:** deixou de ser embutida no centro; é o primeiro cartão de Agentes e abre a
   ficha completa na janela flutuante.
3. **Prévia do mestre com os privados do alvo:** exigiu um endpoint novo (fora da lista da spec), mestre-only,
   só leitura: `GET campanha/:id/quadro-jogadores/previa/:usuarioAlvoId`.

## O que mudou

**Backend.** Migration `0045`: `cena_documento.no_palco` (índice único parcial por cena). `CenaDocumentoResumoDto`
ganhou `noPalco` e `imagemUrl`. O palco é separado do foco: `em_foco` continua sendo só navegação do mestre.

| Ação | Foco | Palco | Evento |
|---|---|---|---|
| `focar` | define | não mexe | não emite |
| `apresentar` | define | define | emite |
| `limparFoco` ("Tirar") | zera | zera | emite só se havia palco |
| ocultar o documento | — | zera | o `documento:alterado` já existente |
| trocar a cena para outro tipo | zera | zera | — |

Jogador e espectador nunca recebem `emFoco`; `noPalco` e `imagemUrl` só saem de documento revelado.

**Frontend.** `app-cena-investigacao` (casca: 3 colunas; gavetas em `<1500px`; abas no celular), `app-cena-palco`,
`app-cena-documentos-coluna`, `app-cena-investigacao-leitura` (espectador e prévia). `QuadroStore` ganhou o modo
prévia (`previaUsuarioAlvoId`: lê o endpoint novo e só refaz o GET em qualquer evento).

## Impacto (entregável 6)

**Substituído:** a coluna Documentos, o documento em foco no palco e a lista "Documentos apresentados" com modal
do painel de Investigação (m7-25); o painel de jogador com ficha embutida e segmentado Esquadrão/Rolagens, só
na Investigação; a ficha embutida e o segmentado da prévia; o componente `documentos-cena-espectador` (apagado,
sem outro uso).

**Reaproveitado:** coluna de ações, cabeçalho, modais "Anexar" e "Trocar tipo", rolador e histórico de rolagens,
cartões de agente, `QuadroTela`, `LeitorDocumento`, `CenaDocumentoLeituraService`, `EsquadraoCenaJogador`.

| Tela / consumidor | O que acontece |
|---|---|
| Investigação do mestre | nova casca |
| Investigação do jogador | nova casca; palco automático |
| Espectador (`espectador/iniciativa`) | nova casca, só leitura |
| Prévia do jogador (`previa/:id/investigacao`) | nova casca; quadro do alvo |
| Resistência (mestre e jogador) | **inalterada** (cartões de agente completos mantidos; `QuadroStore` só inicia na Investigação) |
| Roteiro da campanha | "em foco no palco" passou a ler `noPalco` |
| `campanha-mesa-mestre` | segue rotulando "Em foco" por `emFoco` (decisão pendente, abaixo) |
| `EncontroPainelDadosService` | `documentoNoPalco` novo; `documentoEmFoco` ficou sem consumidor de produção |

## Gates

| Gate | Resultado |
|---|---|
| `npm run repo:test` | 14 passam |
| `shared` | 82 arquivos, 1.375 testes |
| `backend` (`npm run test`) | 88 arquivos passam, 10 pulados; 1.491 testes, 101 pulados (inclui o Postgres de foco, que só roda com flag) |
| `backend` build e lint | build ok; lint 0 erros |
| `frontend` build de produção | ok; aviso de orçamento do bundle inicial é a `P-004` (a cena é lazy) |
| `frontend` testes | a suíte inteira estoura a memória deste ambiente (timeouts aleatórios de 5 s), então rodou **por pasta**, cobrindo todo o `src/app`: `cena` 180, `quadro` 137, `encontro` 289, `campanha` 314, `ficha` 1.307, `regras`+`simulacao` 478, demais módulos 476, `shared` 740, `core` 99, raiz 14, mais 89 das regras (`test:regras`); todos passam. `ficha` deu 60/61 em duas rodadas com o stack no ar e 61/61 com ele parado (instabilidade de memória, não de código) |
| `frontend` lint | 1 erro, preexistente (`P-149`); o resto são warnings de aspas |
| Migration | aplicada num Postgres 16 real (`45 migrations`) |

**Não rodado:** a suíte inteira do frontend num só processo (limite de memória); a migration 0045 em banco com
dados reais de produção.

## Gate visual (análogo: `prototipo-cena.html` e o `QuadroPagina`)

Capturas no stack real (backend, frontend e Postgres), com os dados do `db:seed:dev`.

| Estado | 1920 | 1366 | 960 | 360 |
|---|---|---|---|---|
| Mestre com algo no palco | sim | sim | sim | sim (aba Palco) |
| Mestre sem nada no palco | sim | — | — | — |
| Jogador recebendo algo apresentado | sim | sim | sim | sim |
| Espectador | sim | sim | sim | sim |
| Prévia do jogador | sim | sim | sim | sim |
| Cena encerrada (mestre) | sim | — | — | — |
| Cena sem documentos (mestre e jogador) | sim | — | — | — |
| Abas do celular (Quadro, Documentos, Mesa) | — | — | — | mestre |

Comparação com o análogo: três colunas 280 | quadro | 320 como no protótipo; chips Oculto/Revelado/No palco e
as ações Apresentar, Revelar e apresentar, Tirar do palco e Quadro; palco "● No palco" no canto do quadro, com
"Tirar" (mestre) ou "Mestre apresentou"; mesa à direita sempre à vista.

**Corrigido durante a inspeção:** título do documento quebrando letra a letra (o gatilho do menu ocupava a
linha → virou ícone ⋯); cartões de agente grandes empurrando as rolagens para fora da vista (agentes rolam no
próprio recorte; `width` de 450 px herdado da casca da Iniciativa); `hidden` das abas do celular vencido por
`display:flex`; aviso do palco por cima do botão "Tirar" no celular; esquadrão repetindo a própria ficha com a
frase "Sua ficha está no painel principal"; e, **só vista ao reabrir o 360 do jogador**, uma corrida que deixava o palco preso no esqueleto (o efeito que fechava a leitura ao chegar a cena rodava depois do que abria o palco). Era intermitente, 3 de 3 estáveis depois de remover o efeito antigo. Sem teste de regressão para essa ordem de chegada.

**Não observado:** os demais recortes da tabela foram capturados, mas **não inspecionados um a um** (vistos pessoalmente: todos os de 1920, mestre 1366 e 360, jogador 960 e 360, espectador 960, prévia 360); tema claro; toque real (só viewport); a ficha flutuante aberta pelo cartão do jogador; as
gavetas com o conteúdo rolando; leitor de tela. A aba Palco do celular foi vista só com algo apresentado.

## Tempo real e permissão (ao vivo, três navegadores + REST)

- Mestre "Apresentar" → palco aparece para jogador e espectador **sem recarregar**; "Tirar do palco" limpa para os
  três; o mestre fica com "○ Palco livre".
- Jogador "Quadro" num documento revelado → o mestre vê "Quadro dos jogadores · 1 nova" e a linha "Jogador Stub 1
  prendeu…".
- REST: depois de `focar` o documento, jogador e espectador recebem `emFoco=false` e `noPalco=false`; documentos
  ocultos não aparecem na lista e a leitura direta responde 404; jogador não consegue apresentar nem tirar (403);
  a prévia responde 200 ao mestre, 403 a jogador e espectador, 404 quando o alvo é o mestre.

## Revisão independente

Sem achado bloqueante. Importantes, corrigidos: o palco voltava sozinho ao revelar de novo um documento
ocultado; Resistência do mestre perdia a "última rolagem" nos cartões; botão do cartão do alvo, na prévia, sem
efeito. Menores corrigidos: palco do espectador não relia em edição/reconexão; `QuadroStore` iniciava fora da
Investigação; roteiro usava `emFoco`; nomes acessíveis dos botões da coluna; estado vazio da aba Palco; SCSS
morto. **Aceito:** as abas do celular não têm `aria-controls`/`tabpanel` (o painel central é compartilhado com
o desktop).

## Ajustes de usabilidade no celular (depois do fecho, a pedido do autor)

Medidas em 360×800, aba Quadro, no stack real (mestre, jogador, prévia).

| Mudança | Efeito |
|---|---|
| Aviso do palco vira uma faixa de uma linha acima do quadro ("● No palco · título · Ver ✕"), no fluxo | antes o cartão cobria cerca de 60% do quadro; agora custa 58 px e não cobre nada |
| Seletor de quadro e ações numa linha só que rola; tela cheia presa à direita; "Quadro dos jogadores" vira "Jogadores" | quadro sem o aviso: mestre 395 → 445 px, jogador 430 → 445 px, prévia 387 → 411 px |
| Cartão do palco desce para dentro da cortiça em 1366/960 | não cobre mais "Ver tudo" e a tela cheia quando a barra quebra em duas linhas (já acontecia) |
| Atalho do espectador para `/espectador/quadro` e "Quadro" no menu ⋯ do jogador | acessos que faltavam |

Impacto: `QuadroTela` é compartilhado, então a barra de uma linha vale também nas telas do quadro (mestre,
jogador e espectador); no desktop nada mudou (regras só em `bp.mobile`). Alvos de toque conferidos: nenhum
abaixo de 44 px na faixa e na barra. **Não feito:** juntar o aviso da prévia ao cabeçalho, e compactar o
cabeçalho da página (título ainda corta). Ganho medido é menor que o estimado de início (540 px).

## Pendências para o autor

1. O quadro continua **editável** em cena encerrada (é da campanha, não da cena). A spec pede "somente leitura"
   para a cena; os documentos estão assim, o quadro não. Quer o quadro travado também?
2. `campanha-mesa-mestre` ainda diz "Em foco" por `emFoco`, que agora é só navegação e é definido também por
   `apresentar`. Trocar para `noPalco`?
3. `P-149` (lint) segue aberto.
