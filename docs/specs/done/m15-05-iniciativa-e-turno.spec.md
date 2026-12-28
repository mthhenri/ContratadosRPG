# m15-05-iniciativa-e-turno.spec.md

> Task 5 do milestone [`m15-campanhas.spec.md`](../backlog/m15-campanhas.spec.md).

## Objetivo

O combate volta na campanha 5.0.0 como é no site atual, mais o que as regras novas pedem: a rerolagem da Iniciativa e o
começo e o fim do turno.

## Entregáveis

1. **Montar:** o Mestre começa um combate, põe agentes da campanha e inimigos sem ficha (nome, imagem, cor, Vida, Destreza,
   Sentidos e Nível de Ameaça).
2. **Iniciativa:** o Mestre pede, e cada jogador rola a sua, tocando nos dados que quer rolar de novo, até o limite dos
   Sentidos. O Mestre pode rolar por quem falta ou dizer o número.
3. **Ordem:** maior Iniciativa, depois a Destreza. Entre jogadores empatados, eles combinam e o Mestre arrasta. Destreza 0
   ou menos vai para o fim.
4. **Turno:** o Mestre passa e volta; o jogador passa a própria vez. O começo do turno renova o limite de gasto do agente
   e mostra o dano de cada condição, que um toque rola. O fim faz a duração das condições descer, e o site avisa quando
   uma acaba.
5. **Condições do inimigo:** as do livro, com dado, acúmulos e turnos.
6. **Quem assiste e a prévia do Mestre** veem a ordem e a vez, sem botões.

## Critérios de Aceite

1. Nada muda no site atual nem nos combates 4.1.4.
2. O jogador nunca recebe a Vida, os atributos ou as condições de um inimigo, nem escondidos no aviso.
3. Dois toques ao mesmo tempo passam um turno só.
4. Quem perde a internet no meio volta para o ponto certo.
5. As telas funcionam nos quatro tamanhos, sem rolagem para o lado.

## Fora de Escopo

- A janela de dano com as resistências (m15-06).
- Resultado do ataque chegando ao Mestre, comparação com a reação e efeito entrando na ficha do aliado: esperam a mesa.
- Fichas de criatura e NPC (M17). Até lá, os inimigos são avulsos.

## Decisões de implementação

- **O código da 5.0.0 fica à parte** (`EncontroV5Service`). O da 4.1.4 só ganhou o desvio para ele.
- **O turno vive na ficha do agente.** Passar a vez começa e termina o turno nela, na mesma transação, e por isso o botão de
  turno da ficha some durante o combate.
- **O pedido de passar diz de qual turno ele parte.** Se a mesa já saiu dele, nada muda.
- **Voltar um turno não devolve** a duração gasta nem o dano já sofrido, como no site atual.
- **Rolar pelos outros** rola de novo os piores dados abaixo de 4, até o limite de cada um. É só um atalho do Mestre.
- **O avulso age uma vez por rodada:** agir mais é de criatura, que chega na M17.
- **A fórmula própria de Iniciativa da 4.1.4 não veio:** o Mestre diz o número.

## Dependências

- [`m15-04`](m15-04-telas-do-mestre-e-do-jogador.spec.md).
