# 4b, a ficha do agente: comparação com a cópia

Análogo: a ficha da cópia aprovada (`docs/design/examples/site-v5/copia/js/telas/ficha.js`).
Capturas em `.artifacts/visual-04-fichas/` (fora do Git).

## Visto

- Aba Ficha em 1920×1080, 1920×890, 1366×700, 960×1080 (escuro) e 360×800 (dois temas);
  1920×890 também no claro. Em 1920×890 não rola sem avisos na Energia; com o de limite do turno
  passado, rola 37 px.
- As outras seis abas em 1366×700 e 360×800 (dois temas) e no PC (escuro; Mochila, Lesões e
  Anotações também no claro). Sem rolagem lateral em nenhuma.
- Nem toda captura foi olhada uma a uma: a medida de rolagem e os erros de console cobrem todas.
- Uso ao vivo: marcar e gastar, o tipo, o texto da habilidade, o Dano solto, o Histórico pela
  gaveta, a gaveta "Esta ficha" no "Mais", a ficha na campanha e na janela flutuante.

## Igual à cópia

Abas em pasta; topo com foto em pontos, tarja, patente e dinheiro, fundo de pontos, Vida,
Energia e os dez atributos; três colunas na aba Ficha; Teste e Dano em botões separados; pé com a
última rolagem, Iniciativa, Deslocamento e Percepção; habilidades com marca, tipo e custo;
"Gastar N"; gaveta "Esta ficha".

## Diferente da cópia

- Vida e Energia não têm "Curar", "Gastar" e "Ganhar": o site não tem essas janelas. O ajuste
  segue no menos e mais e no número digitável.
- Ataques sem o custo sobre o Dano nem a linha de efeitos.
- Defesa mantém os quadros do primitivo (rótulo pequeno em cima, sem os ícones da cópia).
- Mochila curta mostra só nome e quantidade, sem peso nem modificações por item, e o botão é
  "Abrir" (adicionar e loja ficam na aba Mochila).
- Na aba Habilidades o custo segue como "2 E" no canto do cartão.
- Mochila, Quem é, Lesões e Anotações ganharam o lugar novo, mas os cartões por dentro são os de
  antes. "Quem é" repete a foto e o nome no cartão de Identidade, que é onde se editam.
- No celular a foto fica mais alta que a da cópia.

## Para olhar

- Na janela flutuante da campanha o alto da ficha ocupa a janela inteira: trocar de aba só
  aparece rolando.
- "Ficha da 4.1.4" (ficha copiada) só foi coberta por teste: não há cópia nos dados locais.

## Gates

1838 testes (217 arquivos) passam; lint sem erros; build com o aviso de orçamento que já existia;
`repo:verificar` aprovado. `HISTORY.md` e `CONTEXT.md` entram junto do commit.
