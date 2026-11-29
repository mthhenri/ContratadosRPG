# Relatório — ui-46 (coluna de ações em três andares)

> Estado: **concluída**. A pendência do celular (`P-143`) foi fechada por decisão do autor, que manteve
> o menu ⋯ como exceção nas telas com a ficha embutida (spec, entregável 6, e `DESIGN.md`).

## O que foi entregue

| Entregável | Onde |
|---|---|
| 1. Primitivo com três andares | `shared/ui/coluna-acoes/coluna-acoes-regiao.component.ts/.scss` (novo); `coluna-acoes.component.html/.ts/.scss` (projeção por `tipo`, botão e folha "Mais", coluna `sticky`) |
| 2. "Ir para" único | `modules/campanha/componentes/campanha-ir-para/` (componente novo e `CampanhaCenaAtivaService`) |
| 3. "Nesta tela" nas 12 telas | campanha do mestre, do jogador e do espectador, hub, cena do mestre e do jogador, Iniciativa do mestre e do jogador, Biblioteca do mestre, ficha do agente, criatura e NPC |
| 4. Ferramentas presas embaixo | andar `ferramentas`, `margin-top: auto` + `sticky` no pé |
| 5. Excluir por último, separado | `ColunaAcoesItem [perigo]`; Excluir campanha, ficha e NPC |
| 6. Mobile: barra "Ir para" + "Mais" | `coluna-acoes.component.scss` (`.coluna-acoes__resto` vira folha) e `coluna-acoes-item.component.scss` (rótulo volta na folha) |
| 8. DESIGN.md | seção da coluna de ações, parágrafo "Três andares (`ui-46`)" |

## Decisões tomadas no caminho

- **Biblioteca** (decisão do autor, ajustada pelo levantamento): o item abre o painel flutuante onde a
  tela o tem, e isso é quase toda tela (campanha, hub, cenas, Iniciativa, ficha do agente). Ele vai
  para a página onde não há painel (criatura, NPC) e fica marcado na própria Biblioteca.
- **Excluir** (decisão do autor): o mockup o levava para dentro de "Editar". As fichas não têm esse
  lugar no desktop, então ele ficou por último em "Nesta tela", separado e na cor `--erro`, em todas as
  telas.
- **Espectador:** "Cena atual" continua sempre presente, como antes. A spec dizia "quando há encontro",
  mas isso mudaria um comportamento que os testes e a tela do espectador (que explica a ausência de
  combate) já assumem. A spec foi corrigida.
- **Rótulo da cena ao vivo:** mostra o tipo ("Investigação", "Combate"). O tooltip diz
  "Investigação · ao vivo". O `rotuloNavegacaoCena` ("Cenas — Investigação em andamento") continua
  servindo a outros consumidores.
- **"Cenas" no mobile do mestre:** fica na barra, sem ir para a folha "Mais". A spec previa
  "Todas as cenas" na folha, mas cinco itens cabem em 360px com alvo de 44px.
- **Coluna `sticky` na altura da janela.** Isso é uma correção achada ao vivo, ver abaixo.

## Impacto (skill `gerenciamento-de-impacto`)

O pedido cobre explicitamente toda tela com `app-coluna-acoes` (Critério 4). A busca levantou 12
consumidores de página, mais o esqueleto de carregamento de 4 delas (que continua projetando no andar do
meio, sem efeito visível) e o `painel-encontro.testing.ts`.

| Consumidor | Classe | Decisão |
|---|---|---|
| `campanha/paginas/detalhe-mestre` | pedido | três andares; Excluir campanha em perigo |
| `campanha/paginas/detalhe-jogador` | pedido | três andares no desktop; mobile segue com o ⋯ (exceção decidida) |
| `campanha/paginas/espectador` (e prévia do mestre) | pedido | "Ir para" do espectador; Rolagens em "Nesta tela" |
| `cena/paginas/hub` | pedido | "Nova cena" em "Nesta tela" |
| `cena/paginas/painel-sem-iniciativa-mestre` | pedido | Abrir/Encerrar, Trocar tipo, Anexar em "Nesta tela" |
| `cena/paginas/painel-sem-iniciativa-jogador` | pedido | só "Ir para" + Ferramentas; mobile segue com ferramentas no cabeçalho (exceção decidida) |
| `encontro/paginas/painel-mestre` | pedido | rótulo do andar = tipo (Combate, Perseguição…) |
| `encontro/paginas/painel-jogador` | pedido | só "Ir para" + Ferramentas |
| `documento/paginas/biblioteca-mestre` | pedido | "Ir para" com Biblioteca atual; "Nesta tela" vazio (não aparece) |
| `ficha/paginas/visualizar` | pedido | Excluir ficha em perigo; mobile mantém o ⋯ (exceção decidida) |
| `ficha/paginas/visualizar-criatura` | pedido | idem, Biblioteca navega |
| `ficha/paginas/visualizar-npc` | pedido | Excluir NPC em perigo |
| Coluna `sticky` (comportamento do primitivo) | acompanha | toda coluna passa a ficar presa na altura da janela; verificado nas 12 telas |

## Verificação

**Testes.** `NODE_OPTIONS=--no-experimental-webstorage npm run test --workspace=frontend` dá 306 arquivos e
3.822 testes verdes (os 3.809 de antes, mais 13 novos).
- 21 testes antigos foram atualizados para os andares novos, sem perder o que conferiam.
- Novos testes:
  - `coluna-acoes-regiao.component.spec.ts`: ordem dos andares, nome acessível, perigo, folha "Mais"
    abre e fecha, Esc devolve o foco, sem "Mais" quando só há "Ir para";
  - `campanha-ir-para.component.spec.ts`: rotas por papel, cena ao vivo, Biblioteca por painel ou rota,
    prévia, leitura da cena só quando o consumidor não a fornece.
- Testes de página que montam a coluna recebem um substituto de `CampanhaCenaAtivaService` (uma linha
  nos providers ou no `painel-encontro.testing.ts`).

**Build e lint.** `ng build --configuration development` passa. `eslint` termina com 0 erros: os avisos são
os do repositório, e os dois erros de acessibilidade do primeiro rascunho (`(click)` numa `div`) foram
corrigidos, com a folha agora fechada pelo ouvinte do documento. Prettier passou nos arquivos tocados que
já estavam formatados antes. Três páginas já estavam fora do Prettier antes desta tarefa e não foram
reformatadas, para não misturar diffs: `detalhe-mestre.page.html`,
`painel-sem-iniciativa-mestre.page.html` e `visualizar.page.html`.

**Ao vivo.** Aplicação real, servidores do autor (3100/4300), contas locais de desenvolvimento.
- **Cobertura:** 13 telas em `1920×1080` (expandida e recolhida), `1366×768` e `360×800`, com a folha
  "Mais" aberta em cada tela de celular que tem a barra.
  - Mestre: campanha, hub, cena de Investigação, Iniciativa (cena planejada), Biblioteca, ficha do agente,
    criatura, NPC, prévia de jogador e prévia de espectador.
  - Jogador: campanha e cena.
  - Espectador: campanha.
- **Saídas** em `.artifacts/ui-46-coluna-acoes-tres-andares/`: as capturas e `medidas.json`.
- **Medidas:** em nenhuma tela há overflow horizontal. Em todas, "Ir para" tem os mesmos itens para o
  mesmo papel, com o atual marcado, e Excluir é o último item, marcado como perigo.
  - Desktop: as Ferramentas ficam dentro da janela.
  - Mobile: a folha abre entre a barra e o meio da tela.
- **Comparação visual com o canvas (direção A):**
  - Mesma voz do produto: mesmos itens, rótulos de andar em caixa alta mono, traço entre andares.
  - Recolhida, os três andares viram ícones separados por traço.
  - A folha "Mais" segue a régua dos painéis (superfície, borda forte, raio de cartão).
- **Achados só ao vivo, corrigidos:**
  1. Em `1366×768`, na Iniciativa e nas fichas, a coluna esticava até o fim da página longa, e as
     Ferramentas presas ao pé sumiam de vista. Correção: a coluna é `sticky` na altura da janela, a pilha
     do meio rola por dentro e as Ferramentas grudam no pé.
  2. O NPC envolvia todos os andares num `@if`. A projeção não reconhece andar num bloco com vários nós
     (aviso NG8011 no build), então as Ferramentas cairiam no meio. Correção: a condição foi para dentro
     de cada andar.
- **Limite:** o jogador foi visto na campanha e na cena com a conta `jogador.stub.1`. A Iniciativa do
  jogador não foi aberta ao vivo, porque não havia cena com encontro aberta. Ela está coberta pelos
  testes do `painel-jogador`.

## Decisão final do autor (P-143)

Algumas telas têm a barra de abas da própria ficha (`.ficha-nav`) fixa na mesma faixa do rodapé do
celular:
- a campanha do jogador;
- a ficha do agente;
- a cena e a Iniciativa do jogador.

Nelas, o autor escolheu **manter o menu ⋯ como exceção**. As outras duas opções eram empilhar as duas barras
ou juntar as abas da ficha ao "Mais".

O código já se comportava assim, então a decisão não pediu mudança. A exceção foi registrada:
- na spec, no entregável 6 e no critério 3;
- no `DESIGN.md`, para valer em telas novas com a ficha embutida.

A `P-143` saiu de `PROBLEMS.md`.
