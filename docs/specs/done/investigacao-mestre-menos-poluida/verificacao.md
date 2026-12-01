# Verificação — investigacao-mestre-menos-poluida (2026-12-01)

## Gates

- Frontend: 330 arquivos, 4059 testes, todos passando (com `NODE_OPTIONS=--no-experimental-webstorage`, P-138).
- Lint do frontend: 0 erros. Build: concluído, com o aviso de orçamento do bundle inicial.
- `npm run repo:verificar`: aprovado.

## Tela real

Playwright (Chromium) sobre os servidores já no ar, com campanha, quatro agentes (um sem imagem) e três
documentos criados no banco de desenvolvimento só para isto. Capturas locais em
`.artifacts/investigacao-mestre-menos-poluida/` (fora do Git).

| Viewport | Estados percorridos | Resultado |
|---|---|---|
| 1920×1080 | aberto, defesas, cada coluna recolhida, tudo recolhido, recarga, apresentar com palco minimizado, selo ocupado, reaberto | sem rolagem horizontal; quadro de 1192 a 1704px; preferências voltam na recarga; apresentar reabre o palco |
| 1366×768 e 960×1080 | aberto, selo do palco, gaveta de agentes | sem rolagem horizontal; sem botões de recolher coluna (há gavetas) |
| 360×800 | aberto, aba Mesa, defesas | retratos em duas colunas, sem rolagem horizontal; sem minimizar palco |

Análogos: cartão do espectador, `app-barra-recurso` compacto, `app-botao-icone` e os ícones de recolher da
coluna de ações.

Corrigido durante a inspeção: o cabeçalho da Biblioteca quebrava em duas linhas; em 1920 a segunda fileira de
agentes ficava cortada (a área agora tem a altura dos retratos, e a foto passou de 4:3 para 3:2).

## Correção após a entrega: duas barras de rolagem

O autor viu duas barras na coluna "Mesa". Causa: as rolagens podiam encolher até 280px com 323px de
conteúdo, e a sobra fazia a coluna inteira rolar, além da rolagem dos agentes. O mínimo passou a ser o do
conteúdo, e a área de agentes rola sem barra, esmaecendo a borda cortada (`appOverflowFade`). Medido em
1920×1080, 1920×960, 1920×860 e 1600×760, com e sem defesas: a coluna não rola em nenhum; os agentes
rolam sem barra quando não cabem. A barra do próprio histórico de rolagens permanece.

## Limites

- Não observados na tela: Vida ≤ 0 no retrato, cena encerrada, foco só por teclado e outros navegadores.
- Defesa/Esquiva/Bloqueio quebram em duas linhas na largura do retrato.
