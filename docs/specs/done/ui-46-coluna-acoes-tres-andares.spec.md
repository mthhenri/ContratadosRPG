# ui-46-coluna-acoes-tres-andares.spec.md

> Task solta de UI. Em 2026-11-28 o autor escolheu a direção **A · Três andares fixos** entre dois
> mockups. Ela vale para toda tela que usa `app-coluna-acoes`.

## Objetivo

Fazer a coluna de ações se organizar do mesmo jeito em todas as telas, em três andares:
- **Ir para:** os lugares da campanha, sempre iguais.
- **Nesta tela:** o que se faz na tela atual.
- **Ferramentas:** presas embaixo.

Isso resolve três problemas que existem hoje:
- a Biblioteca muda de grupo conforme a tela;
- na ficha, as ferramentas aparecem dentro de "Ficha";
- da cena, do hub e da Biblioteca não há caminho pela coluna para o resto da campanha, e o
  "Excluir" fica colado na navegação.

## Referência visual

Canvas privado do autor: <https://claude.ai/artifact/CtMVFtwZMMT7siEr2s7w1y>.
- As pranchas que valem são **A · Três andares fixos** e **A · Mobile 360**.
- **Hoje** é o levantamento que motivou a tarefa.
- A **B** ficou de fora.
- O mockup é fonte de forma e hierarquia. Os glifos dele são marcadores: os ícones reais vêm de
  `app-icone`.

## Entregáveis

1. **Primitivo** (`shared/ui/coluna-acoes/`, skill `gerenciamento-de-impacto`):
   - a coluna ganha três regiões nomeadas: Ir para, Nesta tela e Ferramentas;
   - a região de Ferramentas fica presa ao pé da coluna;
   - recolhida (56px), a coluna mostra só os ícones, com um traço entre as regiões;
   - expandida, mostra os rótulos das regiões.

   A forma da API (slots por região, inputs ou componentes de região) é decidida na tarefa e
   registrada no relatório. Ampliar o primitivo é uma decisão que o autor já aprovou ao escolher
   esta direção.
2. **"Ir para"** é um componente único, usado por todas as telas da campanha. Mostra o item atual
   com o destaque de rota e `aria-current="page"`. Os itens são:

   | Papel | Itens |
   |---|---|
   | Mestre | Campanha · Cena ao vivo · Cenas · Quadro · Biblioteca |
   | Jogador | Campanha · Cena ao vivo · Quadro · Biblioteca |
   | Espectador | Campanha (tela do espectador) · Cena atual (a Iniciativa do espectador, sempre presente, como hoje) · Biblioteca (documentos do espectador) |

   - **Cena ao vivo:** mostra o tipo da cena com o ícone e o rótulo de hoje
     (`iconeTipoCena`/`rotuloNavegacaoCena`), mais a marca "ao vivo". Sem cena aberta, o item não
     aparece. O caminho para "Cenas" continua no item Cenas, para o mestre.
   - **Quadro:** só aparece quando a rota do quadro existir (`quadro-02`). Até lá, fica fora.
   - **Biblioteca:** decisão do autor: o item não tira ninguém da tela ao vivo.
     - Onde a tela tem o painel flutuante, o item abre o painel, como hoje, marcado enquanto
       aberto (`[pressionado]`). O painel já existe na campanha, no hub, nas cenas, na
       Iniciativa e na ficha do agente.
     - Onde a tela não tem painel, o item vai para a página da Biblioteca.
     - Na própria página da Biblioteca, o item é o atual.
     - Ajuste de 2026-11-28: o levantamento mostrou que o painel existe em quase todas as telas, e
       não só na cena e na Iniciativa.
   - **Prévia do mestre** (como jogador ou como espectador): o andar "Ir para" leva o rótulo
     "Prévia · <nome>" e começa por "Sair da prévia". Os itens apontam para as rotas da prévia, e
     a Biblioteca continua indisponível, como hoje.
   - **Ficha aberta fora de uma campanha** (o acervo pessoal): não há "Ir para".
3. **"Nesta tela"** em cada consumidor. Os itens de hoje saem de "Campanha", "Cena", "Combate",
   "Ficha" e "Gestão" e entram nesta região. Ficam só os que não são navegação nem ferramenta.
   - **Campanha (mestre):** Membros, Convidar e Editar campanha.
   - **Campanha (jogador):** os itens da ficha exibida (Agente, Vincular, Acessos) e Sair.
   - **Hub de cenas:** Nova cena.
   - **Cena sem iniciativa (mestre):** Iniciar ou Encerrar cena, Trocar tipo e Documentos.
   - **Iniciativa (mestre):** os itens do combate de hoje, mais Trocar tipo.
   - **Biblioteca (mestre):** as ações que a página já tem no cabeçalho só migram se o relatório
     mostrar que não duplicam o cabeçalho. Por padrão, a região fica vazia.
   - **Ficha:** Anotações, Acessos, Ocultar, Rolagens ocultas (criatura) e Desvincular.

   O rótulo do grupo antigo ("Prévia · …", por exemplo) continua como subtítulo da região quando
   ele carrega informação.
4. **Ferramentas:** Calculadora e Caderno, como alternâncias (`[pressionado]`), iguais em toda
   tela que já tem as duas. A ficha passa a usar esta região, e não "Ficha".
5. **Excluir no fim de "Nesta tela", separado** (decisão do autor em 2026-11-28):
   - o item fica por último em "Nesta tela", depois de um traço, na cor de perigo, longe da
     navegação;
   - vale para Excluir campanha e Excluir ficha;
   - a confirmação de hoje não muda.

   O mockup levava o Excluir para dentro de "Editar". Isso não serve para as fichas, que não têm
   outro lugar no desktop.
6. **Mobile** (`bp.mobile`):
   - a barra de baixo mostra os itens de "Ir para" mais "Mais";
   - "Mais" abre uma folha com "Nesta tela" e as Ferramentas;
   - os alvos têm 44px.

   **Exceção** (decisão do autor em 2026-11-28, depois do achado `P-143`): algumas telas mostram a
   ficha embutida, com a barra de abas dela (`.ficha-nav`) fixa no rodapé do celular:
   - a campanha do jogador;
   - a ficha do agente;
   - a cena e a Iniciativa do jogador.

   Nessas telas, a coluna não vira barra no celular, e as ações continuam no menu ⋯ do
   cabeçalho, como hoje. Antes disso, a decisão anterior era levar essas telas também para a
   barra, mas as duas barras disputariam a mesma faixa.
7. **Preferência de expandir e retrair:** continua única para o site (`contratados-rpg:coluna-acoes`,
   `ui-43`).
8. **`docs/design/DESIGN.md`:** seção da coluna reescrita com os três andares e a regra de onde
   cada tipo de item vai.

## Critérios de Aceite

1. Em toda tela da campanha, "Ir para" tem os mesmos itens, na mesma ordem, para o mesmo papel. O
   item da tela atual vem marcado.
2. A Biblioteca nunca aparece em dois lugares da mesma coluna. Na cena e na Iniciativa, ela abre o
   painel sem sair da tela.
3. Em todo consumidor, "Excluir" é o último item de "Nesta tela", separado e na cor de perigo, e
   continua com a mesma confirmação. No celular, só as telas com ficha embutida (exceção do
   entregável 6) usam o menu ⋯. As demais usam a barra "Ir para" + "Mais".
4. O mapa de impacto lista os 12 consumidores de `app-coluna-acoes`, cada um verificado.
5. Gate visual (`design-fidelity` e `verify`), com o canvas como análogo e capturas em
   `.artifacts/ui-46-coluna-acoes-tres-andares/`:
   - **Viewports:** `1920×1080`, `1366×768` e `360×800`.
   - **Estados:** coluna expandida e recolhida; mestre, jogador e espectador; campanha, hub, cena,
     Iniciativa, Biblioteca e ficha; sem cena aberta; folha "Mais" no mobile.
6. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- A rota do quadro (`quadro-02`).
- Mudar o que cada ação faz.
- Mudar a barra superior do app.
- Navegação fora das telas de campanha (acervo de fichas, regras, simulação).

## Dependências

- `docs/design/DESIGN.md`, seção da coluna de ações.
- `docs/specs/done/ui-43-mestre-defeitos-navegacao.spec.md`, pela preferência única de
  expandir e retrair.
- Skills `design-fidelity`, `verify` e `gerenciamento-de-impacto`.

## Riscos e Mitigação

- **Doze consumidores ao mesmo tempo.** Migre o primitivo primeiro, mantendo o modo antigo.
  Depois migre tela por tela e retire o modo antigo só no fim, verificando cada tela.
- **Ícone sozinho na coluna recolhida.** Os itens de "Ir para" precisam de `appTooltip` e nome
  acessível. Ícone com nome de conceito não é emprestado para outro conceito
  (`gerenciamento-de-impacto`).
