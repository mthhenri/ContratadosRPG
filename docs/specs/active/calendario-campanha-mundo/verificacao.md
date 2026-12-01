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
- O modal "Atrelar", os anexos no dia e no acontecimento e o clique que abre o alvo são da fatia 3.
- Sem teste de componente da página em si (`calendario.page`): ela foi exercitada ao vivo e pelo store/specs dos filhos.
