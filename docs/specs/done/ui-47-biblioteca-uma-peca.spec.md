# ui-47-biblioteca-uma-peca.spec.md

> Task solta de UI. Em 2026-11-29 o autor escolheu a direção **A · Uma peça só, em dois tamanhos**
> entre três mockups. Ela fecha o item "Biblioteca: decidir entre página e painel" da fila de
> mockups das telas do mestre.

## Objetivo

Fazer da página e do painel flutuante da Biblioteca **a mesma peça, com os mesmos recursos**. A
página é o painel encaixado na tela, e o painel é a página por cima da cena.

Hoje os dois já compartilham o corpo (`BibliotecaCorpo`), mas divergem:
- só a página tem **Remover**, as **setas de ordem** e **Lendo agora**;
- o item Biblioteca de "Ir para" abre o painel numa tela e a página em outra, e a pessoa não sabe o
  que vai encontrar em cada um;
- na página, metade da tela fica vazia até alguém abrir um documento, e cada cartão ocupa quatro
  linhas, com as setas de ordem sempre à mostra ao lado.

## Referência visual

Canvas privado do autor: <https://claude.ai/artifact/VC9nXDb7RW8HMSMDUupjT5>.
- As pranchas que valem são **A · Uma peça só, em dois tamanhos**, **A · Mobile 360 · lista** e
  **A · Mobile 360 · documento**.
- **Hoje** é o levantamento que motivou a tarefa, com a captura real da página.
- **B** e **C** ficaram de fora.
- **Onde o mockup e as decisões abaixo divergem, valem as decisões.** No mockup, "Novo documento" e
  "Nova pasta" aparecem em "Nesta tela"; o autor decidiu deixá-los no topo da lista.
- O mockup é fonte de forma e hierarquia. Os glifos dele são marcadores: os ícones reais vêm de
  `app-icone`.

## Decisões do autor (2026-11-29)

1. **Direção A.** Uma peça só, com os mesmos recursos na página e no painel.
2. **Ao entrar, abre o último documento lido.**
   - O último lido é lembrado por campanha, neste navegador.
   - Sem histórico, ou quando o documento lembrado não existe mais ou ficou oculto para quem lê,
     abre o primeiro documento da lista.
3. **"Novo documento" e "Nova pasta" ficam no topo da lista**, no mesmo lugar na página e no
   painel. A coluna da página fica só com "Ir para" e "Ferramentas".
4. **Vale para os três papéis.** Mestre, jogador e espectador usam a mesma peça; muda só o que cada
   um pode fazer (o jogador não revela; o espectador só lê e não organiza).

## Decisões tomadas na implementação

5. **`perigo` no `app-menu-acoes`** (decisão do autor, 2026-11-29): o primitivo ganhou o campo
   opcional `perigo` no item, para o Remover do ⋯. Nenhum outro menu muda.
6. **Título em duas linhas no celular** (do agente, achado na verificação): em 360px o chip de estado
   ocupa quase um terço da linha e cortava o nome no meio ("Relatório da equipe …"). No celular, o
   título do cartão compacto pode ocupar até duas linhas; continua um cartão por documento.
7. **Chip de presença curto no cartão compacto** (do agente, achado na verificação): "1 LENDO" ao lado
   de "REVELADO" deixava só "Relatório da e…" no painel. Na lista compacta o chip mostra o ícone e o
   número; a palavra e os nomes seguem no nome acessível e no tooltip.
8. **Entrada na vista única confirmada:** no celular e no painel abaixo de 800px a entrada continua na
   lista (entregável 5).

## Entregáveis

1. **Lista compacta** (`lista-documentos`, `documento-cartao`):
   - uma linha por documento: ícone do tipo, título em mono (com reticências) e, para o mestre, o
     chip de estado;
   - pastas em árvore, como hoje, com o recuo do nível;
   - as **setas de ordem fixas saem** da lista. A ordem passa a ser só pelo modo **Organizar**
     (subir/descer, arrastar) e pelo ⋯ do documento aberto;
   - o rótulo do tipo ("TEXTO", "IMAGEM") sai da linha; o ícone já diz o tipo e o nome acessível
     continua dizendo.
2. **Ações do documento aberto, iguais nos dois tamanhos** (`biblioteca-mestre`,
   `biblioteca-flutuante`):
   - mestre: **Revelar/Ocultar** e **Editar** como botões, e um **⋯** (`MenuAcoes`) com
     **Mover para pasta…**, **Subir na lista**, **Descer na lista** e, por último, **Remover**
     em perigo, com a mesma confirmação de hoje;
   - jogador: o ⋯ com o que ele já pode na própria organização (Mover para pasta…, Subir, Descer);
   - espectador: sem ações.
   - As ações do painel e da página saem de **um lugar só**, sem duas cópias do template.
3. **"Lendo agora" no painel** do mestre, como na página (a `BibliotecaLeituraStore` já recebe).
4. **Criar no topo da lista**: "Novo documento" (mestre) e "Nova pasta" (mestre e jogador) no
   cabeçalho da lista, nos dois tamanhos. Sai o "Novo documento" do cabeçalho da página.
5. **Abrir ao entrar** (decisão 2):
   - vale na página e no painel, quando a lista e o leitor aparecem lado a lado;
   - **no celular e no painel estreito** (uma vista por vez), a entrada continua mostrando a lista;
     abrir sozinho esconderia a lista atrás do documento (decisão do agente, a confirmar no gate);
   - o documento lembrado é o último aberto pela pessoa, na página ou no painel;
   - abrir ao entrar não dispara a confirmação de rascunho nem tira o foco da lista.
6. **Página sem metade vazia**: com o último lido aberto, o leitor ocupa o resto da largura. Com a
   Biblioteca vazia, continua o estado vazio de hoje, sem painel.
7. **"Ir para" sem mudança de regra**: a Biblioteca segue abrindo o painel onde a tela o tem e a
   página onde não tem (`ui-46`). O que muda é que os dois agora mostram a mesma coisa.
8. **Documentação:** `docs/design/DESIGN.md` ("Biblioteca de documentos": a peça única, a lista
   compacta, o ⋯ e o abrir ao entrar), `HISTORY.md` e `CONTEXT.md` no fecho.

## Critérios de Aceite

- Mestre, na página e no painel, com o mesmo documento aberto: as mesmas ações, no mesmo lugar e na
  mesma ordem. Remover só existe no ⋯ e pede confirmação.
- Nenhuma seta de ordem fixa na lista; subir/descer funcionam pelo ⋯ e pelo modo Organizar, com os
  limites desabilitados como hoje.
- Em `1920×1080` cabem pelo menos o dobro de documentos visíveis na lista em relação à captura de
  hoje (4 cartões).
- Entrar na página abre o último lido; trocar de campanha não leva o documento de outra campanha;
  documento removido ou oculto cai no primeiro da lista. Em `360×800` a entrada mostra a lista.
- Jogador e espectador: mesma lista compacta e o mesmo abrir ao entrar; jogador sem Revelar,
  espectador sem Organizar, sem Nova pasta e sem ⋯.
- Testes de `lista-documentos`, `biblioteca-corpo`, `biblioteca-mestre`, `biblioteca-jogador`,
  `biblioteca-espectador` e `biblioteca-flutuante` atualizados; suíte do frontend verde
  (`NODE_OPTIONS=--no-experimental-webstorage`, `P-138`); lint sem erro novo; build sem erro novo.
- Gate visual (skills `design-fidelity` e `verify`) contra o canvas e o análogo (a própria
  Biblioteca e o hub de cenas), em `1920×1080`, `1366×768`, `960×1080` e `360×800`, página e painel,
  nos três papéis. Estados: vazia, carregando, com pastas abertas e fechadas, título longo,
  documento de imagem, edição aberta, modo Organizar, ⋯ aberto, último lido presente e ausente
  (chave em `localStorage` plantada, conforme a memória de estados persistidos).
- `npm run repo:verificar` limpo.

## Fora de Escopo

- Juntar página e painel num componente de rota só, ou tirar a rota `/documentos`. A página
  continua existindo (direção C ficou de fora).
- Tabela, filtro por estado, seleção em lote e "revelado em" (direção B ficou de fora; os dados de
  quando foi revelado e de quem já leu nem existem).
- Lembrar o último lido no servidor ou entre aparelhos.
- O quadro de investigação e o revelar no quadro (`quadro-08`).
- Mudar o que cada papel pode fazer: só a apresentação muda.

## Dependências

- `ui-46` em `done/` (três andares da coluna, `app-campanha-ir-para`).
- `biblioteca-pastas`, `m9-10`, `m9-11`, `m9-12` e `m9-13` em `done/`.
- Primitivos `app-menu-acoes`, `app-botao`, `app-botao-icone`, `app-chip`, `app-estado-vazio`. Se
  algum não cobrir a linha compacta ou o ⋯ do documento, **parar e perguntar ao autor**
  (CLAUDE.md, "Biblioteca de componentes").

## Riscos e Mitigação

- **Abrir sozinho mexe na presença.** Abrir ao entrar registra a pessoa como "lendo" naquele
  documento. Mitigação: é o comportamento certo (ela está com o documento aberto), mas o gate
  confere que o mestre vê a presença aparecer só depois de a tela carregar, sem piscar.
- **O cartão é compartilhado com o seletor do Caderno** (`ListaDocumentos` sem organização).
  Mitigação: mapa de impacto (`npm run impacto`) antes do primeiro edit, e captura do seletor do
  Caderno antes/depois no gate.
- **Tirar as setas esconde a ordem do mestre.** Mitigação: o ⋯ do documento aberto e o modo
  Organizar cobrem os dois caminhos; os testes de ordem migram para eles, sem perder casos.
- **Duas cópias das ações.** Mitigação: extrair as ações do documento num ponto único usado pela
  página e pelo painel, em vez de manter os dois templates em paralelo.
