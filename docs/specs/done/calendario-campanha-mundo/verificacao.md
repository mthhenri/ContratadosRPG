# Verificação — calendário do mundo, fatia 2 (a página)

> Anexo de [`../calendario-campanha-mundo.spec.md`](../calendario-campanha-mundo.spec.md). Cobre a fatia 2:
> primitivos, visões Mês e Agenda, dia aberto, faixa de hoje, formulário, menus e a entrada em "Ir para".
> **Anexos (fatia 3) ainda não existem**: o modal "Atrelar", o clique que abre o alvo e o anexo bloqueado
> na tela ficam abertos. Capturas em `.artifacts/calendario-campanha-mundo/` (local, não versionada).

## Análogo aprovado e comparação

- **Análogo:** a página da Biblioteca (ui-47) — casca do hub de cenas (`casca-iniciativa`), coluna de ações
  à esquerda, cabeçalho com voltar, `//`, título, nome da campanha e régua; lista | painel do documento aberto,
  que aqui é grade | dia aberto.
- **Controles canônicos usados:** `app-botao`, `app-botao-icone`, `app-segmentado`, `app-chip`, `app-modal`,
  `app-campo`, `app-menu-acoes` (contextual, com `perigo`), `app-gaveta`, `app-estado-vazio`, `app-esqueleto`,
  `ConfirmacaoService` e os dois primitivos novos `app-seletor-cor` e `app-grade-calendario`.
- **Comparação feita olhando a tela renderizada:** mesma voz visual, densidade e hierarquia da Biblioteca;
  nenhum controle inventado; não parece HTML genérico; sem overflow horizontal em nenhum viewport; foco visível
  no `:focus-visible` de dia, faixa e "+N". Alvos de 44px no celular nos botões, no segmentado e nas linhas da agenda.

## Viewports e estados observados (aplicação real: Postgres 16 + Nest + Angular)

| Viewport | Papéis | Estados |
|---|---|---|
| 1920×1080 | mestre, jogador, espectador | Mês, dia aberto, menu no dia (botão direito), formulário, confirmação de remover |
| 1366×768 | mestre | Mês, dia aberto, Agenda |
| 960×1080 | mestre | Mês, dia aberto (empilhado abaixo da grade, com rolagem até ele) |
| 360×800 | mestre, espectador | Agenda (padrão), Mês, toque longo no dia (menu), gaveta do dia, formulário |

Dados de teste: faixas que cruzam semana e mês, acontecimento de um dia, três faixas sobrepostas com "+N",
título longo, cor clara (`#e5e7eb`), escura (`#1a1e24`) e de meio-tom (`#808080`), acontecimento oculto, registros
planejados (depois do "hoje").

## Tempo real com dois usuários (mestre e jogador, dois contextos do navegador)

Todos passaram, sem recarregar a página (sentinela `window.__sentinela` preservada):
jogador cria e o mestre vê; mestre oculta pelo botão direito e o jogador deixa de ver; mestre revela e o jogador
volta a ver; mestre muda o "hoje" e o jogador vê; jogador não ganha menu no acontecimento alheio; mestre edita
(um dia → vários) e remove com confirmação e o jogador vê a remoção; "+N" abre o dia.
O espectador não recebe o acontecimento oculto nem os botões de criar, mudar hoje ou editar.

## Defeitos encontrados na própria verificação e corrigidos

1. O título do mês saía "Março **De** 2026" (`text-transform: capitalize`) → só a inicial em caixa alta.
2. O proxy do dev server não encaminhava `/calendario/...`: editar, ocultar e remover davam 404 do Angular → entrada
   `^/calendario` em `frontend/proxy.conf.json`. (Só aparece no dev; a leitura e as criações passam por `/campanha`.)
3. Gaveta do celular: o título do dia quebrava letra por letra e a gaveta, ancorada ao corpo da página, abriria fora da
   tela em listas longas → moldura fixa do tamanho da área visível e painel do dia sem cartão próprio dentro da gaveta.
4. Registros planejados só em contorno perdiam a cor → tom suave da própria cor (`color-mix`) além do tracejado.
5. A ajuda do campo "Fim" mostrava "1 dia" em vez de "Sem fim, vale só o dia de início" (achado por teste).
6. Topo do celular ocupava mais de meia tela → navegação numa linha ("Hoje" encurtado) e "Novo acontecimento" ao lado
   do segmentado.
7. No tablet o dia aberto ficava abaixo da grade sem aviso → rola até ele.

## Testes

- `shared`: calendario.spec.ts, 26 testes (datas, fusos extremos, grade, recorte de faixa, cor e contraste).
- `frontend`: specs do módulo (store 8, formulário 6, faixa de hoje 4, auxiliares 10, service 4), dos primitivos
  (`grade-calendario` 14, `seletor-cor` 4), do tempo real (+1), do ícone (+1) e de "Ir para" (+1 e os 7 specs de página
  que enumeram o andar "Ir para", agora com "Calendário"). Lint do frontend sem erros.

## Limites

- **Suíte completa do frontend instável neste ambiente:** o container mata workers por falta de memória, e em três
  rodadas completas falharam testes diferentes e alheios ao calendário (`biblioteca-mestre`, `painel-espectador`,
  `painel-jogador`, `oficina-classes`, `biblioteca-jogador`), todos verdes quando rodados isoladamente (96/96 e 16/16).
  A única rodada com falhas reproduzíveis foi a dos 7 specs de página que enumeram "Ir para", já corrigidos.
  Os 337 arquivos de teste passaram em conjunto menos esses sorteados pela memória; vale uma rodada completa na CI.
- Toque longo exercitado com eventos de ponteiro `touch` sintéticos e viewport de celular (não há dispositivo real).
- Só Chromium (Playwright); Firefox e Edge não foram usados.
- (Resolvido depois, ver "Aviso de página que muda".) Mudar a privacidade de uma página do Caderno não tinha invalidador.

# Fatia 3 — anexos (Atrelar)

Análogo: o vínculo à Biblioteca do Caderno (`caderno-vinculo-biblioteca`) para o modal e o `documento-cartao`
compacto da Biblioteca (ui-47) para as linhas. Decisão do autor: o clique **hospeda as janelas flutuantes** da
Biblioteca e do Caderno na página, como o hub de cenas (Biblioteca para todos; Caderno só para quem não é espectador).

## O que foi feito

- `app-calendario-anexos` (lista de anexos; bloqueado sem título e sem ação de abrir, tracejado) e
  `app-calendario-atrelar-dialog` (abas Documento/Página, árvore de pastas, busca, "Já atrelado", selo
  Oculto/Revelado só para o mestre, "Caderno do esquadrão"/"Meu caderno", seleção múltipla).
- Dia aberto mostra os anexos de cada acontecimento e "Preso ao dia"; menus ganharam "Atrelar documento…" e
  "Atrelar página do caderno…" no dia e no acontecimento (só para quem pode criar).
- Clique no anexo: `BibliotecaFlutuante.abrirDocumentoPorId` e `CadernoFlutuante.abrirPaginaDoEsquadrao`/`abrirPagina`
  (métodos públicos novos, aditivos). O store passa a escutar `documento:alterado` e `caderno-esquadrao:pagina-excluida`
  para refazer o GET (revelar/ocultar desbloqueia o anexo sem recarregar).
- Correção achada na verificação: em `CadernoFlutuanteStore`, a resposta tardia da lista do próprio caderno
  sobrescrevia a lista do esquadrão (corrida preexistente, exposta ao abrir uma página do esquadrão logo após abrir a
  janela). Guarda por geração + teste.

## Verificado ao vivo (Playwright, mestre e jogador, sem recarregar)

- Mestre atrela dois documentos ao dia pelo botão direito → 2 anexos em "Preso ao dia".
- Jogador vê o documento oculto **bloqueado e sem título** e o revelado com título; revelar o oculto desbloqueia o
  anexo no jogador sem recarga.
- Clique no documento abre a janela da Biblioteca no documento; clique na página do esquadrão abre o Caderno nela.
- Jogador atrela uma página do esquadrão e a sua página privada a um acontecimento; o mestre vê o anexo em tempo real,
  a página privada alheia como "Página pessoal de <nome>" e o título dela não vaza.
- 360×800 (toque): gaveta com anexos e bloqueado, menu do dia → "Atrelar página do caderno…", modal sem overflow,
  alvo de toque ≥ 44px; "Atrelar" desabilitado sem seleção.
- Capturas em `.artifacts/calendario-campanha-mundo/anexos-*.png` (1920×1080 e 360×800).

## Testes

- `frontend`: `calendario-anexos` (3), `calendario-atrelar-dialog` (4), store do calendário (+1: invalidadores da
  Biblioteca/Caderno), store do Caderno (+1: corrida da lista). Build de desenvolvimento e lint sem erros.

## Limites

- "Atrelar" por página inteira de um andar do quadro continua fora (o Quadro vira um terceiro tipo depois).
- Anexo de página privada cujo autor muda a privacidade só reflete na próxima leitura (sem invalidador no servidor).
- O modal lista os documentos pela organização do cargo de quem atrela; o espectador não atrela.

# Ajustes pós-fecho (mobile e teste da página)

- Faixa "Hoje no jogo" no celular: rótulo, data e dia da semana numa só linha com "Mudar hoje" só como ícone
  (nome acessível mantido); o acontecimento em andamento desce. A grade do Mês começa ~95px mais acima.
- "Novo acontecimento" vira "+ Novo" no celular (`aria-label` completo), sem quebrar em duas linhas na Agenda.
- Título da gaveta do dia: "qui, 12 mar" (ano só quando difere do ano do "hoje" do jogo); o nome acessível segue completo.
- Spec de componente da página (`calendario.page.spec.ts`, 6 testes: menus por papel, espectador sem escrita, abrir
  anexo na janela certa, bloqueado sem ação, atrelar fecha e relê) e spec de `rotuloDataResumida` (3).
- Capturas refeitas em `.artifacts/calendario-campanha-mundo/mobile-v2/` (360×800, 15 telas).

# Campo de data dd/mm/aaaa

- Decisão do autor: primitivo novo `app-campo-data` (`shared/ui/campo-data`, registrado no `DESIGN.md`), porque o
  `<input type="date">` mostra o formato do idioma do navegador (`mm/dd/yyyy` no Chromium em inglês).
- Texto numérico com máscara (`12032026` → `12/03/2026`), validação por `lerCalendarioData` (29/02 em ano comum e
  31/04 dão "Data inválida."), valor do formulário continua `AAAA-MM-DD`. Usado no formulário do acontecimento
  (Início e Fim) e em "Mudar hoje". Os outros `<input type="date">` não existem no projeto.
- Ao vivo, com o navegador em `en-US`: digitar `15032026` e `18032026` mostra `15/03/2026` e `18/03/2026` e grava
  `2026-03-15`/`2026-03-18` (1920×1080 e 360×800). Captura: `mobile-v2/16-formulario-data-*.png`.
- Perde-se o calendário nativo de escolher o dia; digita-se só números no teclado numérico. "Mudar hoje" também
  perdeu o foco automático no campo (o `appAutoFocus` vai no `<input>`, que agora é interno ao primitivo).
- Testes: `campo-data` (6), form do acontecimento adaptado.

# Atrelar: selecionar pasta e motivo do bloqueio

- "Selecionar todos desta pasta" (botão ✓ na linha da pasta, no modal Atrelar): marca ou desmarca os documentos da
  pasta e das subpastas, sem os que já estão atrelados. O caderno usado por último (esquadrão ou meu) é lembrado neste
  aparelho (`localStorage`, com tolerância a falha); a aba Documento/Página segue sendo a do item de menu escolhido.
- Anexo bloqueado diz o motivo pelo tipo, que já vem no DTO e não vaza conteúdo: "Documento não revelado", "Página
  pessoal de <nome>" e "Página só dos membros" (esquadrão visto pelo espectador); o texto quebra em vez de cortar.
- Ao vivo (360×800): pasta "Vagão de arquivo" marca 2 documentos ("Atrelar (2)"); o jogador vê os dois anexos
  como "Documento não revelado" sem o título. Capturas `mobile-v2/17-*` e `18-*`.
- Testes: pasta inteira, escopo lembrado e rótulos de bloqueio (specs do modal e dos anexos).

# Aviso de página que muda (item 8)

- Problema: mudar a privacidade de uma página do Caderno (`PRIVADA`↔`ESQUADRAO`) ou excluir uma página privada não
  avisava o calendário; o anexo ficava desatualizado até a próxima leitura.
- Solução no servidor, no mesmo padrão dos invalidadores sem dados: `PaginaCadernoService` (privacidade e exclusão
  da página privada) chama `CalendarioService.anunciarMudancaDePagina`. Ele pergunta ao repositório onde há anexo ativo
  da página e **só avisa se houver**: anexo de dia ou de acontecimento visível → mesa inteira; só de acontecimento
  oculto → só `campanha:<id>:mestre` (nunca vaza que o oculto existe). A exclusão de página do esquadrão já era
  coberta por `caderno-esquadrao:pagina-excluida`. O evento continua `calendario:alterado`, sem dados; o cliente não mudou.
- Dependência de módulo: `PaginaCadernoModule` importa `CalendarioModule` (e não o contrário).
- Ao vivo (mestre vendo o dia, jogador mexendo), sem recarregar: o anexo da página privada aparece como "Página pessoal
  de <nome>"; compartilhar a página revela o título; privar volta a bloquear; excluir tira o anexo.
- Defeito meu achado nessa verificação e corrigido: no item 7 o rótulo da página pessoal dependia de `paginaTipo`, que o
  servidor deliberadamente não manda no anexo bloqueado (só `autorNome`, na pessoal alheia); a página bloqueada sem
  `autorNome` agora é "Página só dos membros".
- Testes: service do calendário (+3), Caderno (+3 asserções), repositório no Postgres (3 casos de visibilidade).
