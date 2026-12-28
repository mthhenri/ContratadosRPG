# Verificação — m15-03, Caderno, quadro, Biblioteca, calendário, espectador e prévia

> 2026-12-28, no ambiente da [m12-03](../m12-03-ambiente-de-teste/verificacao.md), com Mestre, jogadora e espectador
> abertos ao mesmo tempo. Análogo: as mesmas telas do site da 4.1.4.

| Critério | Resultado |
| --- | --- |
| 1. Site atual | nenhum arquivo dele mudou |
| 2. Só o que pode ver | resposta do espectador e da prévia sem a ficha inteira e sem o agente oculto; o jogador não consegue pedir prévia; documento oculto e acontecimento oculto não aparecem para jogador nem espectador |
| 3. Rolagens | feita na ficha pelo celular, aparece na hora para o Mestre e o espectador; a privada, só para o Mestre |
| 4. Caderno do Esquadrão | Mestre no computador e jogadora no celular digitando juntos: os dois textos ficaram nos dois lados |
| 5. Tamanhos | quadro, Biblioteca, calendário, espectador e as duas prévias em 1920×1080, 1366×768, 960×1080 e 360×800, sem rolagem para o lado |

Também conferidos: Caderno, Biblioteca e histórico abertos por cima da campanha; Caderno e histórico em janela própria;
entrar e sair da prévia por Membros; o espectador que abre o link comum da campanha é levado ao painel dele.

## Testes

- API: 1.740. Site novo: as pastas tocadas (campanha, quadro, calendário, Biblioteca, Caderno, ficha, rotas e peças
  compartilhadas), todas verdes. `ngc`, `tsc` e `eslint` limpos. A suíte da 4.1.4 não rodou, porque nada dela mudou.

## Corrigido durante a conferência

- **A API mandava ao espectador e à prévia a ficha 5.0.0 inteira**, dentro da lista de membros.
- A coluna de rolagens do espectador passava da altura da página.

## Limites

- "Carregar mais" foi provado só nos testes: a campanha de prova tem poucas rolagens.
- Quando o espectador abre o link comum da campanha, o navegador registra três recusas da API antes de ir para o painel.
  Nada aparece na tela.
