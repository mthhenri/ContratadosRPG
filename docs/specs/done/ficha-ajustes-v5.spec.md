# ficha-ajustes-v5.spec.md

> Task solta. Ajustes pedidos pelo autor na ficha do site 5.0.0, aprovados em 2026-12-31
> ("Sim, tudo"). Análogo visual: a cópia clicável `docs/design/examples/site-v5/copia/`
> (`js/telas/ficha.js`) e `docs/design/site-v5/VISUAL.md`.

## Objetivo

Deixar a ficha do agente de usar em um toque e de volta ao desenho aprovado, sem mudar regra do
jogo.

## Entregáveis

1. **Atributos**: o quadro inteiro rola. O número só abre a conta e o ajuste no modo do lápis (e
   para quem só lê).
2. **Iniciativa e Percepção**: os três textos do pé dos Ataques alinhados, sem "+0". Tocar em
   Percepção explica a visão, a audição e o que Breu, Escuridão e Surdo fazem.
3. **Um toque já rola**, em atributos, teste de ataque e dano. O que estiver marcado nas
   habilidades entra e é cobrado, e o botão mostra o custo antes do toque. No resultado do teste de
   ataque, o dano é o passo seguinte.
   - **Ajustar** (antes de rolar): Furtivo, alvo Frágil, bônus do esquadrão, DT e dados a mais.
   - Explosivo continua pedindo confirmação, porque rolar gasta o item.
4. **Levei dano**: quanto veio (com +5, +10, +20), o tipo em cinco botões com a resistência do
   agente, o que entra na Vida e **Aplicar**. Reação, defesa extra, vários tipos e resistência
   ignorada em "Mais opções", fechado.
5. **Curar**, **Gastar** e **Ganhar**: uma janela de "quanto", com o antes e o depois.
6. **Novo turno**: substitui "Começar" e "Terminar meu turno". Termina o turno atual e começa o
   próximo num toque, ao lado de "N de M no turno", só quando há o que renovar. No combate quem
   manda é a ordem da mesa ("Passar a vez").
7. **Descansar** sai do cartão da Energia e vai para baixo do nome do agente.
8. **De volta ao desenho**: resumo curto em cada habilidade; ícones na Defesa e nas resistências;
   Mochila com peso, modificações, "Adicionar" e "Loja"; no celular, as abas logo abaixo do topo e
   os atributos dentro da aba Ficha.

## Não mexer

Ajustes do autor que continuam como estão, mesmo onde a cópia for diferente:

- a foto pontilhada na cor do agente, que mostra a foto real ao passar o mouse
  (`foto-reticula`);
- o seletor de habilidades em abas;
- os ícones escolhidos (o que entrar de novo usa os que já existem em `shared/icone`).

## Critérios de Aceite

- Testes e lint do `frontend-v5` verdes.
- Conferido na aplicação real em 1920×1080, 1366×700 e 360×800, claro e escuro, comparado com a
  cópia: a ficha cabe em 1920×890 sem rolar a página, e nada tem estouro lateral.
- Cada entregável exercitado na tela (um toque rola; Levei dano muda a Vida; Novo turno some quando
  não há o que renovar).

## Fora de Escopo

- Regras e fórmulas do jogo, `frontend/` (4.1.4), backend.
- Aba Rolagens (só muda o texto dos botões de turno e de dano, para bater com o topo).
- Criação de agente.

## Dependências

`docs/design/site-v5/VISUAL.md`, `docs/core/sistema-v5.0.0.md` (Percepção).
