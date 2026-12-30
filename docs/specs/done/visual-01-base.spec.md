# visual-01-base.spec.md

> Parte 1 de [visual-site-v5](../backlog/visual-site-v5.spec.md). Conferência em
> [verificacao.md](visual-01-base/verificacao.md).

## Objetivo

Trocar as cores, as letras, o fundo e as peças comuns do `frontend-v5` pelas do visual novo.

## Entregáveis

1. **Cores e letras.** `_tokens.scss`, `_base.scss`, `index.html`, `styles.scss` e `TemaService`, com o
   teste. Está pronto na amostra (`01-base.patch`).
2. **Placa e campo.** `app-cartao` vira a placa de canto cortado com etiqueta, e o rótulo do `app-campo`
   passa a 15 px em caixa normal. Também na amostra.
3. **As outras peças**, com as medidas do `VISUAL.md`, sem mudar o nome, as entradas nem o que elas fazem:
   - `app-botao` e `app-botao-icone`: sem caixa alta. O `pequeno` tem 36 px, o `medio` e o `grande` têm
     40 px, e no celular todos têm 44 px.
   - `app-chip`, `app-segmentado`, `app-abas`, `app-seletor` e `app-step-input`: letra de 14 ou 15 px, sem
     caixa alta e sem espaço entre letras.
   - `app-modal`, `app-menu-acoes`, `app-confirmacao` e `app-notificacoes`: fundo de placa e título em
     22 px peso 700, sem caixa alta.
   - `app-barra-recurso`: deitada, com o valor à direita ("61 de 87").
4. **Regra escrita.** `CLAUDE.md` e `AGENTS.md`, iguais, dizem que o `frontend-v5` segue
   `docs/design/site-v5/VISUAL.md`, e o `frontend/`, o `DESIGN.md`.

## Critérios de Aceite

- `npx ng build` passa, e os testes do `frontend-v5` passam. O teste do `TemaService` já espera a cor
  nova.
- A trava de contraste da cor do site continua valendo nos dois temas.
- Fichas, uma campanha, uma cena e Novidades abrem em `1920×1080` e `360×800`, nos dois temas, sem texto
  cortado, sobreposto ou ilegível.
- Nenhum arquivo de `frontend/` muda.

## Fora de Escopo

- Mudar a disposição de qualquer tela. A barra é a parte 3.
- Tirar caixa alta e `--font-mono` de dentro das páginas. Cada uma perde os seus quando for vestida.

## Dependências

[`docs/design/site-v5/VISUAL.md`](../../design/site-v5/VISUAL.md) e
[`01-base.patch`](../backlog/visual-site-v5/amostra/01-base.patch), feito sobre o commit `8355943`.

## Riscos e Mitigação

- **A letra das peças cresce de 10 ou 11 px para 15 px**, e algum texto pode não caber nas telas antigas.
  Conferir as quatro telas do aceite e arrumar só o que ficar ilegível. O resto se resolve quando a tela
  for vestida.
