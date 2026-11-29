# quadro-08-revelar-no-quadro.spec.md

> Task 8/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).

## Objetivo

Dar ao mestre um jeito de pôr um documento direto no quadro dos jogadores. Ele usa o palco para o
momento dramático e o quadro para o registro.

## Entregáveis

1. **Ação "Revelar no quadro"** em cada documento da cena do mestre (`quadro-07`) e na Biblioteca do
   mestre. Ela faz, numa operação só na service:
   - revela o documento se estiver oculto;
   - cria o lugar dele no quadro dos jogadores.

   O lugar vai para uma área livre visível ou, se não houver, para a zona "Do mestre", criada na
   primeira vez.
2. **Autoria:** o lugar é dos jogadores (eles movem e tiram). O selo "Do mestre" mostra quem
   prendeu.
3. **Chegada:** para os jogadores, o item chega com o destaque "Chegou agora", que some na
   primeira interação ou em 30 s, e a linha "No quadro" registra "Mestre prendeu …". Com
   `prefers-reduced-motion`, o destaque não anima.
4. **Já está no quadro:** se o documento já está no quadro dos jogadores, a ação vira "Mostrar no
   quadro dos jogadores", que leva o mestre até o lugar no modo só leitura.
5. **Exceção à regra:** esta é a única escrita do mestre no quadro dos jogadores. Ela entra na
   tabela de regras da guarda-chuva e de `SYSTEM.SPEC.md` §14, com teste.

## Critérios de Aceite

1. Com o documento oculto, "Revelar no quadro" revela e prende numa operação só. Os jogadores o
   veem chegar sem recarregar.
2. Fora desta ação, o mestre continua recebendo 403 ao escrever no quadro dos jogadores.
3. Gate visual em `1920×1080` e `360×800`, com capturas em `.artifacts/quadro-08-revelar-no-quadro/`:
   - ação no mestre;
   - chegada no jogador;
   - "Mostrar no quadro dos jogadores".
4. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Mandar notas ou páginas do quadro do mestre para o dos jogadores.
- Prender em zona escolhida pelo mestre.

## Dependências

`quadro-07-cena-investigacao` em `done/`.
