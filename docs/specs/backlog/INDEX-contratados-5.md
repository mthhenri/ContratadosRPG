# INDEX: Contratados 5 no site

> Desenho geral e decisões do autor para a branch `contratados-5`. Estado em 28/12/2026: M12 pronta, menos a publicação (m12-08); M13 aprovada inteira ([m13](m13-site-v5-e-ficha.spec.md)) e m13-01 a m13-14 prontas; M14 aprovada inteira ([m14](m14-migracao-de-ficha.spec.md)) e m14-02 e m14-03 prontas; M15 aprovada inteira ([m15](m15-campanhas.spec.md)), com a m15-01 a m15-06 prontas e a [m15-07](m15-07-cenas.spec.md) guardada quase pronta; por decisão do autor, em 28/12, só o motor anda agora, e telas, API e gravação esperam o visual novo; M16 a M18 ainda não escritas.

[PROPOSTA] São sete specs, uma por fase do plano, mais um índice. Todas são escritas antes do código. A primeira, dos motores e contas, foi aprovada em 27/12: [m12-motores-e-contas](m12-motores-e-contas.spec.md).

## As specs, na ordem

| Ordem | Spec | O que cobre | Passos | Depende de |
| --- | --- | --- | --- | --- |
| 1 | m12-motores-e-contas | As contas da 4.1.4 separadas, a marca de versão em campanhas e fichas, e todas as contas da 5.0.0 | 1 a 22 | Nada |
| 2 | m13-site-v5-e-ficha | O site novo, a ficha 5.0.0, a loja, as rolagens, a criação de agente e a entrada para testadores | 23 a 35 | M12 |
| 3 | m14-migracao-de-ficha | O destino de cada item e habilidade, o conversor e a tela de portabilidade | 36 a 39 | M13 |
| 4 | [m15-campanhas](m15-campanhas.spec.md) | Campanhas 5.0.0, os dois livros novos (Sistema e Guia de Mestre), combate com agentes, cenas, esquadrão, calculadoras e transcrição | 40 a 50 | M13 |
| 5 | m16-virada-da-campanha | A troca de uma campanha inteira, com ensaio e caminho de volta | 51 e 52 | M14 e M15 |
| 6 | m17-ameacas-v5 | Criaturas, NPCs e Bandos na regra nova, o combate completo e o Nível em segredo para os jogadores | 53 a 56 | M13, e M15 só para o combate |
| 7 | m18-lancamento-v5 | A troca dos endereços, a virada da campanha em andamento e o fim da 4.1.4 | 57 a 63 | M16 e M17 |

Fora da ordem, [pesquisas-site-v5](pesquisas-site-v5.spec.md) lista as pesquisas do site atual que entram junto com cada tela.

Esta é a ordem de escrita. O Guia de Mestre do Contratados 5 fechou em 27/12, então a M17 não espera mais nada de fora e passou para antes do lançamento. O código dela pode andar junto com o da M15.

## Como elas entram no repositório

O site já tem um padrão de specs em docs/specs, e estas seguem o mesmo modelo.

- **Um milestone por fase.** Os milestones do site vão de M0 a M11, então os do Contratados 5 vão de M12 a M18.
- **Um índice.** INDEX-contratados-5.md guarda o desenho geral, as decisões do autor e a ordem das sete.
- **Tarefas depois.** Cada spec já traz a lista de tarefas numeradas. O arquivo detalhado de cada tarefa só é escrito logo antes de ela começar, como na Oficina das Regras (M11), porque o código muda no caminho.
- **Fora da branch até o autor aprovar.** Uma spec aprovada entra na contratados-5 como arquivo .spec.md.

## O que o código do site mudou no plano

Escrever a primeira spec obrigou a conferir o plano contra as regras do repositório. Seis pontos mudaram ou ficaram mais precisos.

| Ponto | Como estava no plano | Como fica na spec |
| --- | --- | --- |
| Site atual | Apontar os arquivos dele para a pasta nova | Um apelido na configuração resolve. Nenhuma tela é tocada |
| Marca de versão | Uma coluna com 4 ou 5 | Uma tabela tipo_motor e uma referência a ela, porque o repositório proíbe número solto |
| Troca do banco | Uma vez | Uma vez, como no plano. A coluna aceita vazio, porque a API antiga ainda cria fichas sem a marca enquanto a nova sobe. A segunda troca, que a tornaria obrigatória, saiu em 29/12 |
| Texto das regras | Entra no passo 43 | Uma cópia entra já na fase 1, porque toda conta do site é testada contra o livro |
| Listas e formato da ficha | Não citados | A 5.0.0 ganha os seus. Os de hoje têm classes, itens e campos da 4.1.4 |
| Versão trocada | Cada site informa a sua | Quem não informa nada é 4.1.4. Assim, o site atual não muda |

## O que mudou nas regras de 24/12 a 27/12

As duas Oficinas foram conferidas em 27/12. O código do site não mudou nesse período.

| Mudança | Onde entra |
| --- | --- |
| Guia de Mestre fechado: Ameaças, NPCs e Missões | M17, e o texto do livro na M15 |
| O Nível da criatura é segredo do Mestre, e o jogador só conhece o Nível de Ameaça | M17, e as telas de teste na M13 |
| Classificação de Campo, Enciclopédia Viva e extração de fragmento usam DT 15 + Nível da criatura | M12 nas contas, M13 nas telas |
| O Módulo do fragmento vem do Nível da criatura, e a extração melhora ou piora em um | M12 |
| A moeda se chama Dinheiro, com o símbolo D$ | M12 nos exemplos, M13 nas telas |
| A habilidade da Personalidade pode ser ajustada com o Mestre até o fim da primeira missão | M13 |
| Logos aprovadas para as fichas, os livros e o suplemento de Civil | M13, M15 e M17 |

## Decisões do autor de 27/12

### Ajuste na mão (M13)

[APROVADO] A ficha é calculada, e o Mestre e o jogador continuam podendo mudar os números na mão.

[APROVADO] Mexer num número calculado não troca o número da regra: guarda a diferença. Se a regra dá 100 de Vida máxima e alguém escreve 90, a ficha guarda um ajuste de −10. A regra é refeita sempre, e o ajuste entra por cima.

[PROPOSTA] Os detalhes:

- A tela mostra o total e, ao lado, a conta: “90 (100 − 10)”. Zerar o ajuste volta ao número da regra.
- Se a Vida da regra sobe para 112, o ajuste continua −10, e a ficha mostra 102.
- O resto da ficha usa o total ajustado. Um ajuste na Defesa muda também Esquivar, Bloquear e Resistir, e um na Vida máxima muda Machucado e lesões.
- O ajuste pode levar um motivo curto. A ficha mostra quem ajustou e quando.

### Ficha rápida e conta visível (M13)

[APROVADO] O site é rápido, e a conta aparece de forma mais visual.

[PROPOSTA] Como fica:

- Tocar em um número abre a conta dele: cada parte, de onde veio e o ajuste na mão.
- O navegador calcula na hora, sem esperar a internet. A API refaz a conta ao salvar e corrige se der diferente.
- Salvar envia só o que mudou. Hoje o site manda a ficha inteira, de 14 a 22 KB, a cada mudança.
- A tela redesenha só os números que mudaram.

### Tempo real, como parte própria (M13 e M15)

[DIAGNÓSTICO] Hoje o site salva por pedido comum, e o WebSocket (Socket.IO) só avisa os outros. Esse desenho é bom. O que pesa é o conteúdo dos avisos:

- A cada mudança, a ficha inteira vai para todos que estão com ela aberta.
- Em listas, inventário e calendário, o aviso só diz que algo mudou, e cada navegador busca tudo de novo.
- Depois de uma queda, o site refaz a busca inteira.

[APROVADO em 27/12] O WebSocket continua, e o que muda é o uso dele:

1. O aviso leva só o que mudou, como “Vida atual: 42”, e o navegador refaz a conta.
2. Cada mudança tem um número de ordem. Se faltar um, o site busca só o que perdeu.
3. O servidor guarda os avisos de até 2 minutos e os entrega a quem caiu e voltou. O Socket.IO já tem [esse recurso](https://socket.io/docs/v4/connection-state-recovery/).
4. No Google Cloud, o tempo máximo da conexão vai para 60 minutos, porque [o padrão é 5](https://docs.cloud.google.com/run/docs/triggering/websockets), e a API fica em um servidor só. O arquivo de publicação não define nenhum dos dois, então falta conferir o valor no painel.
5. O recorte por pessoa continua: nada escondido sai da API, nem em aviso.

Uma fila de mensagens separada, como o Redis, só é necessária com mais de um servidor da API ligado ao mesmo tempo. Aí os avisos de um precisam chegar a quem está no outro. Para uma mesa, ela só acrescentaria custo e uma peça a mais para falhar.

### O que o jogador vê de uma criatura (M17)

[APROVADO] O jogador nunca abre a ficha da criatura. Ele vê só um cartão com o nome, a foto e o Nível de Ameaça. O Mestre revela o cartão aos poucos, sempre para a mesa inteira.

| Parte | Enquanto está oculta | Depois de revelada | Estado |
| --- | --- | --- | --- |
| A criatura inteira | O cartão não aparece | O cartão aparece | [APROVADO] |
| Nível de Ameaça | Desconhecido, que é o padrão | O Nível de Ameaça da ficha | [APROVADO] |
| Foto | Uma silhueta | A foto | [PROPOSTA] |
| Nome | “???” | O nome | [PROPOSTA] |

O Nível de Ameaça é o risco para o mundo. O Nível da criatura é outro número, e o jogador nunca o vê, nem com o cartão todo revelado. Também não saem da API: Efetivo, VD, DTs, Vida, Defesa, resistências, atributos, condições, Cadência e valor da Iniciativa. Hoje o site já esconde quase tudo isso, mas mostra a Iniciativa e a Cadência, não mostra a foto e deixa o Mestre abrir a ficha da criatura para um jogador.

[PROPOSTA] No combate, o jogador vê só o lugar da criatura na ordem dos turnos, sem o número. Uma criatura escondida não aparece nem na ordem, como já acontece com um agente oculto.

[ABERTO] Se os NPCs seguem a mesma regra. Eles não têm Nível de Ameaça.
