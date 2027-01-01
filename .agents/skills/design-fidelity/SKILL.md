---
name: design-fidelity
description: >
  Gate visual obrigatório dos dois sites: escolher a referência aprovada, construir com os
  primitivos de `shared/ui` e comparar a tela renderizada antes de apresentar. Use ao criar ou
  ajustar qualquer UI, tela, página, layout, componente visual, estilo, SCSS, token, tema,
  comportamento responsivo ou mobile, no `frontend/` ou no `frontend-v5/`, inclusive quando o pedido
  é só "criar a tela", "ajustar" ou "está diferente do desenho".
---

# Fidelidade visual — contra o que comparar

> A regra vive em `CLAUDE.md` ("Biblioteca de componentes é obrigatória" e "Processo obrigatório
> para qualquer UI ou estilo") e `SYSTEM.SPEC.md` §16, item 31. Esta skill diz o que abrir em cada
> site e onde se erra. Para levantar o stack e capturar, skill `verify`.

## 0. Qual site

Cada site tem o seu visual. Nunca leve cor, medida ou forma de um para o outro.

| | `frontend/` (4.1.4) | `frontend-v5/` (5.0.0) |
|---|---|---|
| Documento | `docs/design/DESIGN.md` + `docs/design/tema/` | `docs/design/site-v5/VISUAL.md` |
| Tokens (mude onde o app importa) | `frontend/src/styles/tema/_tokens.scss`, espelhado em `docs/design/tema/`: os dois | `frontend-v5/src/styles/tema/_tokens.scss` |
| Referência | `docs/design/examples/*.html`, capturas do app | `docs/design/examples/site-v5/copia/`, o desenho aprovado |
| Quem vence | o documento e o app; captura pode estar velha | a cópia, acima do `VISUAL.md` |
| Subir | `npm run frontend:dev` (4300) | `npm run frontend-v5:dev` (4301) |

No `frontend-v5/`, o `DESIGN.md` não vale. Lá há dois pontos de quebra: os controles passam à altura
de toque abaixo de 820 px (`bp.celular`), e a disposição de muitas telas, a ficha inclusive, só
troca entre 560 px (`bp.mobile`) e 640 px. Siga o que o arquivo faz, sem trocar o ponto por conta própria.

## 1. Antes de editar — registrar a referência

No `frontend-v5/`, confira duas coisas antes: **a tela já existe?** (muitas vieram copiadas com o
visual antigo, e "criar" é vestir) e **a parte dela pode começar?**
(`docs/specs/backlog/visual-site-v5.spec.md`: há parte que o autor quer conversar antes).

Depois escreva, na resposta ao autor ou no fecho da tarefa, qual tela vai copiar e o que dela: moldura,
densidade, hierarquia, espaçamento, controles, estados, ícones e comportamento no celular. "Vou usar
os tokens" não é escolher referência. Por onde começar:
[`references/analogos.md`](references/analogos.md).

**No `frontend-v5/`, abra a cópia e meça nela**:

```bash
npx --yes http-server docs/design/examples/site-v5/copia -p 4400
```

O item "Todas as telas" da barra lista tudo. É um rascunho em outra tecnologia: serve para ver e
medir, não para copiar o código. Ajuste que o autor fez no site depois vale mais que a cópia: **não
desfaça para "ficar igual ao desenho"**. Na dúvida entre os dois, pergunte.

## 2. Construir

- **Os componentes de `shared/ui/` do próprio site são obrigatórios**: botão, campo, seletor, chip, cartão, abas,
  segmentado, modal, estado vazio, esqueleto. Antes de escrever HTML, liste a pasta. Use com os inputs (`[variante]`,
  `[estilo]`, `[tamanho]`...). Os dois sites têm os mesmos nomes e implementações que divergiram.
- **Componente só no nome não conta.** Classe local que redefine fundo, borda ou letra de um componente é o controle
  feito à mão de novo. No componente, a classe local só posiciona: margem, `grid`, `flex`, largura.
- **Falta primitivo, variante ou tamanho: pare e pergunte ao autor**, com as opções. Nada de HTML
  nativo estilizado nem receita local.
- Só tokens: nenhum hex, fonte ou raio solto. BEM em português; Tailwind no layout.
- `[appTooltip]`, nunca `title` (menos em `iframe`).
- `docs/design/tema/_componentes.scss` é mapa histórico, não fonte de cópia.
- Primeiro um corte representativo, não um formulário genérico coberto de tokens.
- Mexeu em primitivo, token ou ícone: skill `gerenciamento-de-impacto` antes.

## 3. Verificar

Com a skill `verify`, na aplicação real, em `1920×1080` **e** `360×800`, mais o que a spec pedir.

| Também percorra | Onde erra |
|---|---|
| vazio, carregando, cheio, erro, desabilitado, foco, texto longo | só o estado inicial não valida |
| tema claro e escuro; na ficha, a cor dela | o claro tem valores próprios no `TemaService` |
| estados guardados no navegador | o Playwright nasce com `localStorage` vazio; o autor não |
| mestre e jogador, se a tela muda por papel | um deles fica sem ver |

Para os guardados, procure o `setItem` do componente e plante cada chave antes de abrir a página.

No `frontend-v5/`, a ficha, a campanha e o combate cabem **sem rolar a página** com área útil de
1920 por 890 px. Confira nesse tamanho também: em 1080 de altura sobra o que no monitor não sobra.

## 4. Comparar

Sim ou não, olhando a tela ao lado da referência. Um "não" volta ao passo 2.

1. Parece o mesmo produto, com a mesma densidade e hierarquia?
2. Todos os controles, ícones e estados são os canônicos, com tamanho e peso de controle do produto?
3. Sem cara de HTML genérico?
4. Sem rolagem horizontal nem corte, nos dois tamanhos?
5. Foco visível, contraste legível nos dois temas e alvo de toque de 44 px no celular?
6. Os valores mostrados estão certos? Template reescrito calcula certo e exibe errado, e teste não
   pega.

Corrija na mesma tarefa, antes de mostrar. Build, lint e teste não substituem a comparação.

Screenshot ou relato de subagente não fecha o gate: olhe você. Sem como rodar, a tarefa visual fica
**aberta**.

## Antes de entregar

- **Controle por controle**, nos `.html` e nos `template:` dos `.ts` da tarefa: cada um leva o componente (ou está dentro do `app-campo`), e o
  `.scss` não o redesenha. Liste com o comando abaixo; `checkbox`, `radio`, `file`, `color` e `range` não têm
  componente.

  ```bash
  grep -n -A4 -E "<(button|input|select|textarea)\b" <arquivos .html e .ts da tarefa>
  ```
- No `frontend-v5/`, o `npm run repo:verificar` conta por arquivo o controle sem componente e o componente redesenhado
  por classe local, e reprova se a conta mudar. Subiu: use o componente. Caiu: `npm run repo:componentes -- --gravar`.
  `-- --listar` mostra onde estão. A conta não substitui a lista acima: não vê `div` clicável nem seletor descendente.
- HTML e SCSS legíveis, sem bloco compactado numa linha. Formate **só o que você tocou**, de dentro
  da pasta do site: `npx prettier --write src/caminho/do/arquivo.scss`. O `format:html-scss` reescreve
  o site inteiro, inclusive o que outra sessão está editando.
- Capturas em `.artifacts/<tarefa>/`, nunca no repositório.
