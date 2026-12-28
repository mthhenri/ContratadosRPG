# m15-campanhas.spec.md

> Milestone das campanhas 5.0.0, fase 4 do plano, passos 40 a 50. Índice geral:
> [INDEX-contratados-5](INDEX-contratados-5.md). Em aprovação aos pedaços: **m15-01 a m15-06 aprovadas em 28/12/2026**; o
> resto espera o autor. Cada tarefa ganha a spec dela logo antes de começar.

## Objetivo

Uma mesa inteira joga uma sessão do Contratados 5 no site novo: campanha, cenas, combate, Base, descanso e fim de missão. O site de hoje e as campanhas 4.1.4 não mudam.

## Decisões que já existem

| Tema | Decisão | Quando |
| --- | --- | --- |
| Quem cria | Até o lançamento, só testers e admins criam campanha 5.0.0 | 23/12 |
| O que cada site lista | O novo mostra só o que é 5.0.0, e o atual, só o que é 4.1.4 | 27/12 |
| Cenas novas | O site mostra as regras e faz as rolagens. O placar automático fica para o futuro | 23/12 |
| Inimigos | Entram como combatentes avulsos até a M17. O jogador só vê nome, foto e Nível de Ameaça | 27/12 |
| Livro | Segue editado na Oficina até o lançamento, com o texto copiado para o site | 23/12 |
| Tempo real | WebSocket, com avisos só do que mudou | 27/12 |

## Pedaço 1: a campanha

**[APROVADO em 28/12]**

- Toda campanha criada no site novo nasce 5.0.0. A versão não muda depois.
- Quem entra pelo convite também precisa ser tester ou admin até o lançamento. Quem não é vê um aviso, e o convite continua valendo.
- Uma ficha avulsa entra na campanha quando o dono escolhe, e só se as duas forem 5.0.0. A cópia de teste da M14 também pode entrar.
- Caderno, quadro, Biblioteca, calendário, espectador, prévia do jogador e histórico de rolagens voltam como são hoje. Eles não dependem de regra.
- As permissões também são as de hoje: o Mestre vê e edita tudo, e o jogador, a própria ficha e o que lhe foi liberado.
- No site novo, o link de uma campanha 4.1.4 mostra um aviso com o botão para o site atual. No site atual, o link de uma 5.0.0 diz que ela não foi encontrada, porque ele não ganha tela nova.

## Pedaço 2: o combate

**[APROVADO em 28/12]** a opção A: o combate fica como é no site de hoje, mais a rerolagem da Iniciativa e o começo do turno.

### A ordem

- O Mestre pede a Iniciativa, e cada jogador rola a sua. O site mostra os dados, e o jogador toca nos que quer rerolar, até o limite dos Sentidos.
- O site ordena e desempata pela Destreza. Empate entre jogadores fica para eles, e o Mestre arrasta.
- Quem tem Destreza 0 ou menos vai para o fim.

### O turno

- No começo do turno, o limite de gasto renova, e as condições que causam dano mostram o que tiram. Um toque aplica.
- A duração das condições desce sozinha, e o site avisa quando uma acaba.

### O dano

- Como hoje, quem recebe o dano digita o valor e o tipo na janela de dano. O site tira as resistências na ordem do livro e mostra a conta.
- Quem acertou, a reação e o alcance são falados na mesa. O site avisa e não proíbe.

### Para depois do playtest

- O resultado do ataque chegar ao Mestre com um botão para aplicar o dano.
- O site comparar o teste do inimigo com a reação escolhida.
- A cura ou o bônus entrar direto na ficha do aliado.

## O que ainda não está aprovado

- **[ABERTO]** Cenas, missão, descanso, Base e morte (m15-07 a m15-09), livro, calculadoras e transcrição (m15-10 a m15-13).
  O texto entra aqui quando o autor aprovar. Nenhuma dessas tarefas começa antes.
- **[ABERTO]** Os critérios de aceite abaixo esperam a palavra do autor e servem de guia de teste.

## Entregáveis

| Tarefa | Passos | Entrega | Depende de |
| --- | --- | --- | --- |
| m15-01 Campanha 5.0.0 | 40 | Criar, convidar, entrar e ligar uma ficha | m13-14 |
| m15-02 Link da outra versão | 41 | O aviso no site novo e a resposta segura no atual | m15-01 |
| m15-03 Ferramentas da mesa | 40 | Caderno, quadro, Biblioteca, calendário, espectador e prévia | m15-01 |
| m15-04 Painel da campanha | 40 | As telas do Mestre e do jogador, com os cartões da ficha nova | m15-01 |
| m15-05 Iniciativa e turno | 44 | Ordem, rerolagem, começo e fim do turno, condições | m15-04 |
| m15-06 Dano no combate | 44 | A janela de dano com as resistências novas, nos cartões do Mestre e do jogador | m15-05 |
| m15-07 Cenas novas | 45 | Regras e rolagens das quatro cenas | m15-04 |
| m15-08 Missão e morte | 46 | Dias pagos, encerramento e bônus de quem morreu | m15-04 |
| m15-09 Descanso e Base | 46 | Descanso em grupo e inventário do esquadrão | m15-08 |
| m15-10 Livro novo | 42 | Os dois livros abrindo, com pesquisa | m13-01 |
| m15-11 Textos do livro | 43 | Todos os tópicos copiados e na cópia de segurança | m15-10 |
| m15-12 Calculadoras | 47 | As calculadoras com a regra nova | m13-14 |
| m15-13 Transcrição | 48 | O aplicativo com os dois sites | m15-01 |
| m15-14 Celular e computador | 40 a 46 | Uma sessão completa jogada nos dois | m15-02 a m15-09 |
| m15-15 Publicar | 49 | Campanhas liberadas para testers | m13-15, m15-14 e autorização do autor |
| m15-16 Playtest | 50 | Problemas anotados e corrigidos | m15-15 |

## Critérios de aceite

1. Nada muda no site atual nem nas campanhas 4.1.4.
2. Um jogador comum não cria nem abre campanha 5.0.0, nem por link nem por convite.
3. Um combate de 4 agentes contra 2 inimigos vai do começo ao fim, com os números iguais aos do livro.
4. Dois golpes ao mesmo tempo no mesmo agente descontam os dois.
5. O jogador nunca recebe números do inimigo, nem escondidos no aviso.
6. Cada teste das quatro cenas pode ser rolado no site.
7. Uma missão começa, passa por um descanso e termina com salário e Prestígio certos.
8. Quem perde a internet no meio do combate volta para o ponto certo.
9. Uma sessão completa é jogada em 1920×1080 e em 360×800.

## Fora de escopo

- Fichas de criatura e de NPC (M17), virar a campanha inteira (M16) e o visual novo.
- Placar automático das cenas, mapa e posição.
- Mudar regra. Dúvida vira pergunta para o autor.
