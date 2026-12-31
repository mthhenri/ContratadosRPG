# Vários navegadores e barras de rolagem

Bug de CSS que depende do navegador (barra de rolagem, `contain`, `@supports`) pede os três do autor:
Chrome, Edge e Firefox.

- **Chrome:** o `chromium` do Playwright, com
  `chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })`. Em headless o Playwright
  **esconde as barras**: sem esse argumento a espessura medida é 0 e o defeito não aparece.
- **Edge:** `chromium.launch({ channel: 'msedge', ignoreDefaultArgs: ['--hide-scrollbars'] })`, usa
  o Edge instalado.
- **Firefox:** `npx playwright install firefox` (uma vez; é um download, peça o ok do autor) e
  `firefox.launch({ headless: false })`. O headless reporta `scrollbar-width: none`. As barras do
  Firefox no Windows são sobrepostas (espessura 0): meça
  `getComputedStyle(el).scrollbarWidth/Color` e capture depois de um `mouse.wheel`.
- **Medir a barra:** injete um `div` com `overflow: auto` na página real e leia
  `offsetWidth - clientWidth` (10 = a do tema; 15 = a nativa). Não confie só no CSS declarado: no
  Chromium, `scrollbar-color`/`scrollbar-width` diferentes de `auto` **desligam** o
  `::-webkit-scrollbar` (`docs/design/DESIGN.md`, "Scrollbar", vale para a 4.1.4).
