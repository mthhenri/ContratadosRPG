# VISUAL.md — o visual do site da 5.0.0

Vale só para `frontend-v5/`. O `frontend/` (4.1.4) continua com `docs/design/DESIGN.md` e
`docs/design/tema/`, sem nenhuma mudança.

A referência aprovada pelo autor em 30/12/2026 é uma cópia clicável do site inteiro, guardada em
[`docs/design/examples/site-v5/`](../examples/site-v5/README.md). Quando este documento e a cópia discordarem, vale a
cópia, e o documento é corrigido na mesma tarefa.

## A ideia

- **Contenção**, no site todo: parede de concreto, placas de canto cortado, etiqueta clara presa no
  alto da placa, faixa de perigo no topo do que se abre como pasta.
- **Custódia**, só onde a tela é sobre uma pessoa (ficha de agente, criatura e NPC, perfil, quem age
  no combate): a foto impressa em pontos na cor da ficha, com tarja preta no nome.
- Sóbrio e moderno, com cara de ficha de personagem. Não é papel, não é painel de videogame, não é
  jogo de celular.
- Nada de barra de Vida ou de Energia em pé, na lateral.
- Nada pisca rápido.

## Cores

| Token | Escuro | Claro | Uso |
| --- | --- | --- | --- |
| `--bg` | `#101112` | `#cfd1d3` | Atrás do concreto |
| `--surface` | `#17191b` | `#f4f5f5` | Placa |
| `--surface-2` | `#232527` | `#e8e9ea` | Campo e degrau dentro da placa |
| `--border` | branco a 10% | `rgba(22, 28, 36, .15)` | Linha da placa |
| `--border-strong` | branco a 18% | `rgba(22, 28, 36, .24)` | Linha que precisa aparecer |
| `--text` | `#f1f2f3` | `#14181d` | Título e valor |
| `--text-dim` | `#c3c8cf` | `#38404a` | Texto corrido |
| `--text-mute` | `#9aa1a9` | `#59616b` | Rótulo e nota |
| `--neutro` | texto a 9% | igual | Fundo do botão neutro |
| `--neutro-forte` | texto a 16% | igual | Botão neutro com o mouse em cima |
| `--vida-texto` | `#f0716a` | Vida a 80% com o texto (`#ae2b2c`) | Texto de perigo, legível sobre a placa |
| `--positive-texto` | `--positive` | `--positive` a 55% com o texto | Verde em letra, como o "Salvo" |
| `--etiqueta` | `#f1f2f3` | `#15181b` | Fundo da etiqueta |
| `--etiqueta-texto` | `#0c0d0e` | `#ffffff` | Texto da etiqueta |
| `--textura-fundo` | `concreto.jpg` | `concreto-claro.jpg` | Fundo das páginas, a 768 px |
| `--parede` | `#0b0c0d` | igual | Fundo do login, sempre escuro |
| `--parede-luz` | `#f3f4f5` | igual | Emblema e nome no login |

- Os valores do claro moram no `TemaService`, em `TOKENS_CLARO`. `SUPERFICIE_BASE` repete
  `--surface` dos dois temas, para a conta de contraste. Mudou um, muda o outro e o teste.
- `--accent` continua sendo a cor do site, trocável, vermelha por padrão. Fora da ficha vale a cor do
  site. Dentro da ficha vale a cor dela.
- Vida é `#d53030`. Energia é `#4c8dd0`, e `#2f74bb` no claro.

## Letras

| Token | Fonte | Uso |
| --- | --- | --- |
| `--font-sans` | Geist | Tudo que se lê |
| `--font-titulo` | Big Shoulders Stencil 900 | Título de página e número grande |
| `--font-nome` | Contratados Nome | Só a palavra CONTRATADOS, junto do emblema |
| `--font-mao` | Caveat 600 | O que foi preenchido à mão na credencial do Registro |
| `--font-mono` | aponta para `--font-sans` | Provisório, para as telas antigas. Sai com a última delas |

- Corpo 16 px, altura de linha 1,4. Rótulo e nota 15 px. Nada abaixo de 14 px.
- Texto comum em caixa normal. Maiúsculas só no título de página, que é em estêncil.
- Título de página: 56 px, altura de linha 0,95; no celular, 42 px. Está pronto em
  `styles/tema/_titulo.scss`. Só o de uma cena (28 px no celular) e o das Novidades (36 px) são menores. A frase abaixo dele: 16 px,
  `--text-mute`.

## Medidas

| Peça | Computador | Celular |
| --- | --- | --- |
| Botão | 40 px de altura, 16 px peso 600, 16 px de lado | 44 px de altura |
| Botão pequeno | 36 px, letra de 15 px, 12 px de lado | 44 px |
| Botão neutro | fundo `--neutro`, peso 500 | igual |
| Botão de perigo | sem fundo, linha e texto em `--vida-texto` | igual |
| Botão só de ícone | 40 por 40 px; o `compacto`, 36 por 36 px | 44 por 44 px |
| Campo | 40 px de altura, 16 px, 12 px de lado, fundo `--surface-2` | 44 px |
| Campo em foco | linha de 2 px na cor do site | igual |
| Canto de botão e campo | 2 px | igual |
| Canto redondo (`--radius-peca`) | 8 px: quadros da Defesa, − e + da Vida e da Energia, tipo de habilidade, cartão de habilidade | igual |
| Canto de janela (`--radius-janela`) | 16 px; o que se abre como pasta segue reto | 16 px no alto |
| Canto da placa | corte de 16 px no alto à direita e embaixo à esquerda | igual |
| Etiqueta da placa | 34 px de altura, 15 px peso 600, ponta inclinada em 15 px | igual |
| Faixa de perigo | 14 px de altura, no topo da pasta | igual |
| Página simples | até 1320 px, 30 por 32 px de respiro | 14 por 12 px |

O celular começa abaixo de 820 px de largura: aí os controles passam à altura de toque. A disposição de muitas telas, a
ficha inclusive, só troca mais embaixo, entre 560 e 640 px.

## Tamanho de tela

- A ficha, a campanha e o combate cabem inteiros, sem rolar a página, num monitor de 23 polegadas
  Full HD (área útil de 1920 por 890 px). O que sobra rola dentro da própria placa.
- No celular, tudo que se faz no computador também se faz, em 360 por 800 px.
