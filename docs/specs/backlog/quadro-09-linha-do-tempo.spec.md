# quadro-09-linha-do-tempo.spec.md

> Task 9/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).
> Ainda sem mockup. O primeiro entregável é o desenho, aprovado pelo autor antes do código.

## Objetivo

Dar ao quadro uma zona de linha do tempo, onde os itens com hora se ordenam num eixo. Muita
investigação se resolve por horários que não batem.

## Entregáveis

1. **Mockup** no canvas da investigação, aprovado pelo autor antes de implementar. Ele mostra:
   - a zona vazia;
   - a zona com itens;
   - um conflito de horário;
   - o celular.

   Se o autor mudar o que está abaixo, a spec é ajustada antes do código.
2. **Hora no lugar:** campo opcional "Quando", gravado no lugar (não no item), porque a hora é a
   leitura daquele quadro. O formato é dia opcional e hora `HH:MM` no tempo do jogo (por exemplo,
   "Dia 2 · 03:17"), validado em `shared/`. Não usa data real.
3. **Zona `LINHA_DO_TEMPO`** (o tipo reservado pela `quadro-01`):
   - é uma faixa horizontal com eixo marcado e largura ajustável;
   - soltar sobre a faixa um item com "Quando" o encaixa na posição da hora;
   - soltar um item sem hora pede a hora no próprio lugar;
   - tirar o item da faixa mantém a hora.
4. **Ordem e conflito:**
   - itens com a mesma hora empilham;
   - fios entre itens da linha continuam valendo;
   - não há detecção automática de contradição, porque isso é leitura dos jogadores.
5. **Teclado:** com o item na linha, as setas movem para a hora anterior ou seguinte, e "Quando" é
   editável no inspetor.

## Critérios de Aceite

1. Itens com hora soltos na linha ficam em ordem. Mudar a hora de um item reposiciona o item para
   todos, sem recarregar.
2. A hora é do lugar: o mesmo item pode ter horas diferentes no quadro do mestre e no dos
   jogadores.
3. O gate visual segue o mockup aprovado, em `1920×1080` e `360×800`, com capturas em
   `.artifacts/quadro-09-linha-do-tempo/`.
4. `npm run repo:test`, lint e builds passam.

## Fora de Escopo

- Calendário do mundo (`calendario-campanha-mundo.spec.md`). Se aquela spec for implementada
  antes, avaliar ler o dia de lá, com decisão do autor.
- Detectar contradições.
- Várias linhas com escalas diferentes no mesmo quadro.

## Dependências

`quadro-02-mural` em `done/`.
