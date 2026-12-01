# quadro-09-linha-do-tempo.spec.md

> Task 9/9 de [`quadro-investigacao-campanha.spec.md`](quadro-investigacao-campanha.spec.md).
> [Mockup](quadro-09-linha-do-tempo/mockup.html) aprovado pelo autor em 2026-11-30, com as decisões
> abaixo.

## Decisões do autor (2026-11-30)

1. **Eixo em colunas** (opção A do mockup): uma coluna por horário distinto, com o intervalo escrito
   entre elas. A distância no eixo não representa tempo.
2. **Item sem dia** vai para um trecho "Sem dia", antes do Dia 1.
3. **Setas:** trocam o "Quando" do item para o horário vizinho que já existe na linha.
4. **Celular:** além da faixa, há "Ver em lista", com os itens agrupados por "Quando".
5. **Data em vez de dia** (revisão antes do commit): o primeiro campo do "Quando" é uma **data do mundo
   do jogo** (ano, mês e dia), opcional, no lugar do "Dia N". Calendário gregoriano com ano livre e
   `AAAA-MM-DD`, como em `calendario-campanha-mundo`. O trecho "Sem dia" passa a "Sem data". Substitui a
   decisão 2 e o formato do entregável 2.
6. **Autoformatação:** os campos acrescentam os separadores ao digitar (`1200` vira `12:00`,
   `06022026` vira `06/02/2026`) e completam o que falta ao sair (`9` vira `09:00`).
7. **Partes opcionais:** a data pode vir sem ano (`06/02`) e a hora pode faltar ("foi nesse dia");
   basta uma das duas. Datas sem ano vêm antes das com ano; sem hora abre o dia ("sem hora"); não se
   escreve intervalo que dependa do que falta.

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
