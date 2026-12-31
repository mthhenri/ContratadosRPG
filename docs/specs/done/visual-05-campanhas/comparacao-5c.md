# Comparação visual: corte 5c (jogador, quem assiste e prévia)

Verificado em 2026-12-31. Análogos: a campanha do Mestre (corte 5b) e a cópia aprovada
(`docs/design/examples/site-v5/copia/`, rotas `linha`, `comojogador` e `assistir`).

## O que foi observado

- Vistas: jogador, espectador e "ver como o jogador"; o Mestre conferido depois da extração do
  cabeçalho.
- Viewports: 1920×1080, 1366×700 e 360×800. Sem rolagem horizontal e sem erro no console.
- Tema claro: jogador e espectador, em 1920×1080 e 360×800.
- Estados: partes Mesa, Esquadrão, Rolagens e Membros; ficha aberta na janela (editável para o
  jogador, só leitura na prévia); cena de combate no ar, ainda montando.

## Igual à cópia e ao 5b

Cabeçalho com a Missão ao lado, partes em pastas, três colunas, ficha própria em destaque, faixa
de quem assiste e de prévia, e Membros só para o jogador.

## Diferenças que ficaram

| Cópia | Site | Motivo |
|---|---|---|
| Ficha com Vida, Energia e reações editáveis na página | Cartão resumo e "Abrir ficha" | Decisão do autor |
| Parte Inventário e "Em missão" | Não há | Automação nova, como no 5b |
| "Em cena" com rodada e vez | "Agora" com o nome da cena e o botão | O combate é da parte 6 |
| Espectador com o cartão da cena na coluna | Combate acima das partes, como era | Parte 6 |
| Rolador embutido na coluna | Histórico de sempre | Sem automação nova |
| Fotos e itens da biblioteca | Retrato vazio e biblioteca vazia | Dados de teste sem imagem nem documento |

## Ajustes feitos durante a comparação

- "Abrir ficha" foi para o alto do cartão.
- A Biblioteca do jogador foi para o meio, abaixo do Esquadrão.
- A faixa passou a ter a largura do conteúdo.

## Limites

- A lista da biblioteca com documentos revelados e o histórico com rolagens não foram vistos com
  dados reais.
- Tema claro não visto na prévia nem em 1366×700.
- Capturas em `.artifacts/visual-05-campanhas/` (fora do Git).
