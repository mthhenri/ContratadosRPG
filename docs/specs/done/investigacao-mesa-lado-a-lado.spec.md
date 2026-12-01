# Investigação do mestre: agentes ao lado das rolagens

## Por quê

Com a coluna "Mesa" empilhada, a lista de rolagens fica com cerca de 160px e o autor não consegue lê-las.
Ele costuma trabalhar com a Biblioteca da cena fechada, então sobra largura.

Escolhido pelo autor em 2026-12-01, sobre capturas da tela real com três arranjos.

## Requisitos

1. No modo largo, com a Biblioteca recolhida e agentes e rolagens abertos, a coluna da direita passa a
   680px: agentes (320px, grade de dois retratos) à esquerda e rolagens (rolador e histórico) à direita, na
   altura toda.
2. Agentes e rolagens fecham cada um pelo próprio botão (pedido do autor durante a implementação),
   no lugar do botão único da coluna. Uma parte fechada vira uma barra com o título e o botão de reabrir, e a
   outra ocupa a altura, numa coluna de 320px. Com as duas fechadas a coluna vira a faixa fina, que reabre
   ambas. O conteúdo fechado continua montado e a escolha é lembrada.
3. Abaixo de 1700px, com o lado a lado, o cartão do palco desce para não cobrir a barra do quadro.
4. Com a Biblioteca aberta a coluna segue empilhada; em gavetas, no celular e para quem não é mestre, nada
   muda.

## Abordagens consideradas

- **Lado a lado** (escolhida): rolagens de 160 para cerca de 600px de altura; o quadro cede 360px.
- Três retratos por linha: com quatro agentes quebra em duas fileiras e quase não ganha altura (165px).
- Quatro retratos por linha: 375px, mas os retratos encolhem e o rótulo "Energia" colide com o número.

## Verificação

Teste focado da casca e da página, suíte e lint do frontend, e a tela real com a Biblioteca aberta e
fechada em 1920×1080, 1920×920 e 1600×760, além de 1366×768 e 360×800 sem mudança.
