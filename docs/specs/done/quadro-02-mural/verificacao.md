# quadro-02 — relatório de implementação e verificação (2026-11-29)

Tela do quadro em `frontend/src/app/modules/quadro/`. Rotas `/campanhas/:campanhaId/quadro`
(mestre e jogador) e `/campanhas/:id/espectador/quadro`. Nenhuma mudança em `backend/` ou `shared/`.

**Análogo visual:** `quadro-investigacao-campanha/prototipo-cena.html` para o mural e o que flutua
sobre ele; a casca das telas de campanha (`_casca-iniciativa`, como na Biblioteca) para a página.

## Desenho dos itens (entregável 14): DOM para os papéis, um SVG para os fios

Bancada isolada, 300 itens e 600 fios, Chromium com GPU, mediana / p95 por quadro:

| Gesto | DOM + SVG | DOM + SVG, camada promovida no gesto | DOM + canvas |
|---|---|---|---|
| pan (CPU 1×) | 44,7 / 60,7 ms | **6,1 / 9,1 ms** | 27,2 / 33,8 ms |
| zoom (1×) | 26,0 / 78,7 ms | **6,1 / 9,8 ms** | 22,3 / 54,8 ms |
| arrasto (1×) | 11,4 / 13,5 ms | **11,6 / 15,0 ms** | 26,8 / 33,4 ms |
| pan (4×) | 39,1 / 53,7 ms | **15,1 / 21,9 ms** | 27,3 / 32,0 ms |
| arrasto (4×) | 12,2 / 15,2 ms | **18,8 / 24,1 ms** | 26,7 / 34,3 ms |

Escolhido o DOM + SVG com `will-change` só durante o gesto: parado, o texto é redesenhado nítido, e
papéis em DOM dão foco, leitor de tela e texto nativos, que o canvas perderia.

Na aplicação real (build de desenvolvimento, 1920×1080, 300 notas e 600 fios gravados por REST),
por gestos de ponteiro:

| Gesto | CPU 1× | CPU 4× |
|---|---|---|
| pan | 5,6 / 31,7 ms | 7,1 / **150,3 ms** |
| zoom | 6,1 / 6,7 ms | 6,1 / 7,0 ms |
| arrasto | 6,2 / 15,9 ms | 10,1 / 32,0 ms |

Os 300 itens aparecem em 367 ms. **Limite conhecido:** com a CPU 4× mais lenta, o p95 do pan tem um
pico no início do gesto, quando a camada é promovida e rasterizada.

## Decisões tomadas na implementação

- **Fio por baixo do papel**, como no protótipo (o `design.md` dizia por cima; vale o protótipo).
  As etiquetas ficam por cima, para o rótulo continuar legível.
- **Zoom de 0,12 a 2:** o mínimo do `design.md`, para o "Ver tudo" caber em quadros grandes; o
  máximo do protótipo.
- **Nenhum primitivo novo nem ampliado.** "Todos veem / Só eu vejo" e "Firme / Em dúvida" (caixas de
  marcar no protótipo), a paleta e a legenda são `app-segmentado`; os painéis são `app-cartao`; a
  categoria é `app-seletor`. Papéis, pino e etiquetas de zona e de fio são o **objeto** do quadro,
  elementos próprios do mural (registrado no `DESIGN.md`).
- **Dois glifos novos**, `quadro` e `tela-cheia` (conceitos próprios, sem consumidor anterior).
- **Celular:** a barra rola para o lado (`design.md`), em vez de quebrar em três linhas.
- **Confirmação** só onde algo se perde: tirar um item com fios, cortar um fio com rótulo, excluir
  zona e categoria.
- **Selo do privado para o mestre** diz "Privado"; "Só você vê" fica para o autor.
- **Notas fora do quadro** moram no fim do Sumário.
- **"Nova"** conta pelo `createdDate` da nota (ou do lugar, no documento), contra a última marcação
  guardada neste navegador; sem marcação, tudo é novo.
- **"Prender no quadro"** é um item do ⋯ do documento aberto (página e painel) e leva ao quadro com
  `?prender=<id>`.
- **Ferramentas** (Calculadora e Caderno) na coluna, como nas outras telas da campanha.

## Pendências para o autor

1. **Documento e foto não mostram autor.** A spec pede autor em todos; o contrato da `quadro-01` não
   guarda quem prendeu (`quadro_lugar` não tem essa coluna). Exige migration e campo no DTO.

## Decisão do autor depois do fecho: o espectador ganha "Quadro" no "Ir para"

A tabela da `ui-46` e o entregável 1 só davam o item a mestre e jogador; o autor mandou pôr. Ordem:
Campanha · Cena atual · Quadro · Biblioteca. Na prévia de espectador o item funciona (a rota dele
tira os privados); na de jogador fica indisponível.

- **Impacto:** `CampanhaIrPara` tem 15 importadores; só as duas telas com `papel="ESPECTADOR"` (painel
  do espectador e quadro dele) mudam.
- **Verificação:** 3.913 testes verdes (com o `P-144`); 17 conferências ao vivo em `1920×1080`,
  `1366×768`, `960×1080` e `360×800`, como espectador e como mestre em prévia, mais a prévia de
  jogador; sem overflow nem erro de console. Capturas `24-*` e `25-*`. O `layout.component.spec`
  estourou 5 s numa rodada e passou na seguinte.

## Impacto

| Item alterado | Consumidores | Efeito |
|---|---|---|
| `TempoRealService`: seis fluxos `quadro:*` novos | só o `QuadroStore` | aditivo |
| `CampanhaIrPara`: item "Quadro" | todas as telas da campanha, para mestre e jogador | pedido pela spec e pela `ui-46`; 5 specs de coluna atualizados |
| `DocumentoAcoes`: "Prender no quadro" | Biblioteca em página e em painel | 1 spec do ⋯ atualizado |
| `app.routes.ts`: guarda de rascunho importada na raiz | rota do quadro | guarda pequena, já usada pelas rotas de campanha |
| Glifos `quadro` e `tela-cheia` | nenhum anterior | novos |

## Revisão independente

Subagente `revisor`, sobre a primeira versão completa. Corrigidos, com teste:

1. O que o mestre criava podia aparecer no quadro dos jogadores, se ele trocasse de quadro antes da
   resposta: criar agora aplica no quadro do papel.
2. Trocar a cor logo depois de renomear (ou arrastar a zona) regravava o nome antigo: alterar é
   otimista, e só a resposta do pedido mais novo é aplicada.
3. Categoria excluída por outra pessoa deixava o mural apagado sem como desfazer o destaque.
4. Com o título apagado, "Só eu vejo" parecia ligado sem ter sido gravado: a escolha fica
   desabilitada, e sair sem título preserva o texto.
5. Gravação pendente se perdia na destruição do inspetor e do mural (`NG0953`): `ngOnDestroy`.
6. Sair da página antes da lista de campanhas deixava o socket preso à sala.

O sétimo achado (espectador sem entrada de navegação) é decisão do autor, abaixo.

## Verificação

- `frontend`: 316 arquivos, 3.912 testes verdes; a execução sai com erro pelas duas exceções não
  tratadas já registradas (`P-144`). No Node 26 é preciso `--no-experimental-webstorage` (`P-138`).
- Lint sem erros; nos arquivos novos só os avisos de aspas que o projeto inteiro tem. Build de
  produção com o aviso de orçamento conhecido (`P-004`). `repo:test` 14/14.
- **Ao vivo**, backend e Postgres de desenvolvimento, `ng serve` próprio na porta 4301, quatro
  sessões (mestre, duas jogadoras e espectador):
  - critérios 1 a 4 da spec, sem recarregar nenhuma tela;
  - arrasto grava uma vez, ao soltar; setas movem 10 e 40 e gravam uma vez;
  - pino cria fio; Ligar por teclado; "em dúvida"; notas soltas; sugestão, categorias e zonas;
  - ocultar, revelar e editar documento na Biblioteca atualizam o quadro;
  - "Prender no quadro" pelo painel e pela página, sem duplicar;
  - reconexão (websocket derrubado, escrita feita enquanto desligado, `GET` refeito);
  - prévia do mestre sem privados; espectador redirecionado à rota dele; só leitura inerte;
  - tela cheia, vista e legenda lembradas, armazenamento corrompido;
  - toque por emulação em `360×800`: pinça, limiar, arrasto, pino de 44px de tela e controles de 44px.
- **Gate visual** em `1920×1080`, `1366×768`, `960×1080` e `360×800`: vazio com sugestão, cheio,
  item privado, inspetor, foco de teclado, categorias, sumário, legenda com destaque, modo Ligar,
  arrastando e fio sendo puxado (esses dois nos três viewports de mesa), quadro do mestre com "Dos
  jogadores", só
  leitura do mestre, espectador. Sem overflow de página e sem erros de console. Capturas em
  `.artifacts/quadro-02-mural/` (locais). Firefox conferido em 1366 (desenho e roda).
- **Corrigido durante o gate:** fios invisíveis (preflight no `<svg>`), caixa de índice vazia nos
  painéis, categoria sem rótulo visível, "Tirar do quadro" em duas linhas, contagem ilegível na
  legenda ativa, barra de três linhas e seletor vazando em 360, último papel atrás da legenda.
- **Achado só ao dirigir o app, com testes verdes:** duas setas em sequência perdiam a primeira; com
  o quadro afastado, o alvo de toque do pino e do fio sem rótulo cobria o papel, e tocar a nota
  puxava um fio. O pino tem 44px de tela do zoom 0,5 para cima e, abaixo disso, 88 unidades do quadro
  (16px no "Ver tudo" de 360).
- Roteiros ao vivo repetidos com o código final: 52 e 37 conferências, sem falha.

## Decisão do autor depois do commit: a cortiça segue o tema

No claro, a cortiça do protótipo; no escuro, a noturna (`#2f251c`, fio `#e23b3b`). Tabela no
`DESIGN.md`, "Quadro de investigação".

- 16 conferências ao vivo (cor da cortiça e do fio, sem overflow) nos dois temas e nos quatro
  viewports, sem erro de console. Capturas `28-*`, `29-*` (item privado) e `30-*` (painéis no claro).
- Achado no tema claro, antes não olhado: amostras creme invisíveis na interface; ganharam filete.
- As capturas `01-*` a `25-*` são anteriores e mostram outra cor de fundo no tema escuro ou a mesma
  cortiça fixa. A medição de desempenho é anterior; só mudaram cores.

## Limites da verificação

- Toque só por emulação do Chromium, sem aparelho.
- **O alvo de 44px do pino não vale com o quadro muito afastado** (zoom abaixo de 0,5), pelo motivo
  acima. Ali se liga pelo modo "Ligar" ou aproximando.
- Os cenários deixaram usuários `qm_*` e campanhas "Quadro vazio", "Estação 03:17" e "Carga do
  quadro" no banco de desenvolvimento.
