# Contas da 5.0.0

[APROVADO em 27/12] Lista das contas do agente que o motor V5 precisa acertar, tiradas da Oficina do Sistema em 27/12. Cada linha vira pelo menos um teste. As contas de criaturas e NPCs entram na M17, e as das cenas, na M15.

## Regras gerais

- [APROVADO] Todo arredondamento é para baixo, salvo quando a própria regra diz outra coisa.
- [APROVADO] Na Vida e na Energia, o arredondamento acontece dentro do ganho por Nível, antes de multiplicar. Um Combatente de Nível 7 com Vigor 3 ganha 3 + 1 por Nível e tem 87 de Vida, não 90.
- As exceções escritas no livro são quatro: o Nível inicial do novo agente (0,5 sobe), a Conexão Bizarra, o peso no Sempre Preparado e o Observar da cena de Perseguição (os três para cima).
- Ordem de um teste: atributo já com lesões Mortais, conversão em dados, dados ganhos e perdidos, rolagem, valores fixos.
- Ordem de um item: toda modificação calcula sobre a base da loja. Só o Akimbo e os Fragmentos mudam a base.

## Três dúvidas, decididas em 27/12

| Dúvida | O que muda | Decisão |
| --- | --- | --- |
| [APROVADO em 27/12] Peso arredonda? O livro diz “sempre para baixo, em qualquer conta” | Com o Paiol, a granada de peso 1 pesaria 0,5 ou 0 | Para baixo, com mínimo de 0,5, no Paiol e nos Compartimentos Médico e Operacional |
| [APROVADO em 27/12] Redução fixa e metade do dano no mesmo golpe, como Couro Grosso com Reflexo | Golpe de 40 já sem resistências, redução de 7: metade por último dá 16, metade primeiro dá 13 | Decisão do autor: a metade vem primeiro, depois as resistências e as reduções fixas. Dá 13 |
| [APROVADO em 27/12] Atributo negativo dividido, como Vigor −1 ÷ 2 | Combatente de Nível 7 com Vigor −1: 61 de Vida se virar −1, ou 68 se virar 0 | Decisão do autor: sempre para baixo, salvo quando a descrição diz o contrário ou dá um mínimo. Dá 61 |

## Mais seis dúvidas, decididas em 27/12

[APROVADO em 27/12] Achadas na comparação com a 4.1.4 (`o-que-muda-da-4.1.4.md`).

| Ponto | Dúvida | Decisão |
| --- | --- | --- |
| A | O +1 do Tanque nas resistências vale para o escudo? | Vale. Armadura Pesada e Escudo Pesado: 7 + 4 = 11 |
| B | O Peso do Corpo soma também no próprio soco e no Acessório de Combate? | Soma. Com Pontuação Corporal 12, o soco causa 2D12 |
| C | As modificações de munição de um par Akimbo custam +50%? | Não. Os +50% são só da arma ou do escudo. A munição continua em D$ 100 por modificação |
| D | A Camuflada, com mínimo de 1 de peso, no Colete Leve de 0,5 | Fica em 0,5. O mínimo nunca aumenta o peso |
| E | Iniciativa de quem tem Destreza 0 ou negativa | Não rola dados de Destreza e age sempre por último. Os dados de outras fontes, como a Tática, só ordenam quem está assim. O livro ganhou a frase |
| F | No par Akimbo, o que dobra de peso? | Só a arma. O peso das modificações conta uma vez |

## Mais cinco dúvidas, decididas em 27/12 durante o código

[APROVADO em 27/12] O livro já traz os textos (página 1798489841-399e). A linha L é de 28/12.

| Ponto | Dúvida | Decisão |
| --- | --- | --- |
| G | Em golpe de dois tipos, a resistência a dano desconta uma vez ou em cada parte? | Em cada parte. 10 Físico e 10 Balístico contra resistência a dano 5 e Físico 2: passam 3 + 5 = 8 |
| H | O Paiol vale para quais itens? | Para os da categoria Explosivos: granadas, Molotov e Sucata de Explosivos. O Míssil é munição e não entra |
| I | Quais modificações a Gasolina da Motosserra aceita? | Todas as de munição, inclusive a Instável |
| J | Quanto a prótese Pesada ocupa do inventário? | 1 na Leve, 2 na Grave e 3 na Mortal |
| K | Um crítico em Morrendo que não alcança a DT acorda o agente? | Não. Ele morre. O crítico só acorda quem alcançou a DT |
| L | Quanto custa um Forjado em par Akimbo? | Nada em dinheiro. O custo em Energia Máxima sobe 50%, para baixo: 3, 4, 7, 10, 15, 19, 27 e 37, do Módulo VII ao Zero. O Dom vale uma vez por ataque, as outras modificações custam D$ 1.500 cada, e o par só volta a ser um item em descanso longo |

## Atributos, testes e DTs

| Conta | Regra | Atenção |
| --- | --- | --- |
| Dados do atributo | 1 + Atributo ÷ 2 | Só vale de 1 para cima. Atributo 0 ou menos vira a mesma quantidade de dados: 0 ou −1 |
| Zero dados ou menos | Rola 2 − dados e fica com o pior | Só é crítico se o pior dado estiver na margem |
| Crítico em teste | +2 no resultado | Valor fixo, depois da rolagem |
| DT de atributo | 10 + Nível + Atributo × 2 | O 2º empilhamento da modificação de condição soma +2, e o 3º, +5 |
| DT de personagem | 10 + Nível × 1,5 | Nível 7 dá 20 |
| Iniciativa | Destreza em D6, mais os dados de outras fontes, como a Tática | Usa o valor do atributo, sem a conversão em dados. Com Destreza 0 ou negativa, age sempre por último |
| Rerolagem da Iniciativa [APROVADO em 28/12] | Até tantos dados quanto os Sentidos, uma vez cada | Vale o novo resultado, mesmo se for pior. Os dados da Tática também podem ser rerolados. Com Sentidos 0 ou negativos, nenhum |
| Dados de descanso | Usam o valor do atributo | Não passam pela conversão em dados |

## Vida, Energia e Defesa

| Conta | Regra | Atenção |
| --- | --- | --- |
| Vida máxima | Base + VIG × 3 + Nível × (Progressão + VIG ÷ 2) | Subir o Vigor vale para todos os Níveis. O Tanque soma 1 por Nível, em qualquer momento que for pego |
| Energia máxima | Base + DES × 2 + Nível × (Progressão + DES ÷ 3) | Depois saem os fragmentos, até o piso. O desconto da forma natural não vale para fragmento solto |
| Piso da Energia máxima | Nível ÷ 2 + 1 | Vale só para o que os fragmentos tiram |
| Limite de gasto | 2 + Nível, mais os bônus | Renova no início do turno |
| Faixa de Energia negativa | 2 + Nível | Uma penalidade por faixa completa |
| Defesa | 10 + Nível + bônus | Todo bônus de Defesa sobe também Esquivar, Bloquear e Resistir |
| Esquivar, Bloquear e Resistir | Defesa + DES, VIG ou VON | Bônus só de uma reação não mexe na Defesa |
| Machucado | Vida abaixo da metade da máxima | Na metade exata, ainda não está |
| Lesões | Golpe de 1×, 1,5× ou 2× a Vida máxima | Usa a máxima do momento do golpe |
| Lesão Mortal | −2 no atributo | Refaz tudo o que usa o atributo, e o valor atual não passa do novo máximo |

## Dano

| Conta | Regra | Atenção |
| --- | --- | --- |
| Resistência | Dano − (resistência ao tipo + resistência a dano) | Em um golpe com dois tipos, a conta inteira vale para cada parte. Contra Mental, só a resistência Mental |
| Perfurante e parecidos | Agem só na resistência ao tipo | Nunca na resistência a dano |
| Crítico em dano | Maximiza os dados | Os valores fixos não mudam |
| Explosivo em quem passou no teste | Metade antes das resistências | [APROVADO em 27/12] O Reflexo e o Resistente seguem a mesma ordem. Duas fontes de metade no mesmo golpe valem as duas: 20 vira 5 |
| Condição de dano por turno | A resistência desconta uma vez, do total do turno | Não uma vez por acúmulo |
| Troca de Tipo ■■ | Metade do dano, para baixo, no tipo novo | A outra parte fica com o resto, e o total não muda |

## Corpo, equipamento e recuperação

| Conta | Regra | Atenção |
| --- | --- | --- |
| Inventário | FOR × 5 | Força 0 dá 3, e negativa dá 0. Passar por 0,1 já sobrecarrega |
| Dano do soco | Tabela de FOR + VIG | De 13 em diante, 1D12 + 3 |
| Deslocamento | 8, 9 ou 10 m pela Destreza | Lento corta pela metade |
| Modificações | Empilhamentos e vagas pela patente | Arma e munição têm vagas separadas |
| Descanso, Energia | 2 + Nível, × 2, 4 ou 8 | Força Interior sobe o limite de gasto e não mexe aqui |
| Descanso, Vida | VIG × 3 + Nível, × 0, 1 ou 3 | O multiplicador não fica abaixo de 0 |
| Amplificadores | VON ÷ 2 + 1 | Se a Vontade cair, o jogador escolhe quais desligam |
| Anomalia Biológica | Fragmentos tirando metade ou mais da Energia máxima | Compara com a máxima antes de descontar os fragmentos |

## Carreira

| Conta | Regra | Atenção |
| --- | --- | --- |
| Nível do novo agente | Média do esquadrão, arredondada ao mais próximo, − 1 | Nunca abaixo de 0 |
| Prestígio do novo agente | Média − média ÷ 7, 10, 5 ou 3, conforme o caso | Não cai abaixo da patente da média, salvo com Experimentos |
| Bônus monetário | Prestígio × 500 × multiplicador da patente | O multiplicador vai de 1 a 4,5, de meio em meio |
| Venda à Fundação | Metade do preço | Fragmentos e Amplificadores têm preço próprio. Munição já começada vale como cheia |

## As 17 dúvidas do código, respondidas em 28/12

A coluna "Muda" compara com o que o motor fazia antes da resposta.

| Ponto | Resposta | Muda |
| --- | --- | --- |
| Dons iguais de Teste ou Vitalidade | Um Desperto vence o Adormecido do Módulo seguinte. De dois Módulos para cima, vence o Módulo | sim |
| Dons de Dano com subtipos diferentes | Corte e Impacto são opções diferentes e se somam | não |
| Dom de Dano na carne | Não vale em Explosivos nem no Míssil | não |
| Forjado em par com a Anomalia | O par arredonda antes de dobrar: no Módulo V, 7 e depois 14 | não |
| Torreta | O teste usa o atributo Pontaria e a Proficiência do dono, sem nenhum outro bônus. Braços Pesados não afeta o dano dela | sim |
| Refeição Proteica no descanso curto | 1× de Vida, salvo se for insalubre ou interrompido | sim |
| Conexão Bizarra | Só a resistência a dano reduz a metade. Se o dano for Mental, vale a resistência Mental no lugar dela | sim |
| Prótese de Reparo | O efeito desce um grau, mas a lesão continua do mesmo grau. Uma Leve não se junta a uma Grave reparada; outra Grave se junta, vira Mortal, e a prótese se perde | conferir |
| Bônus de habilidade com atributo negativo | Para em 0 | não |
| Queima-Roupa | Não vale em arma arremessada | sim |
| Ignorar resistência em golpe de dois tipos | Vale inteiro em cada parte | não |
| Escudo Combativo com Veloz, arremessado | Testa Destreza | não |
| Acessório de Combate sem dado no Corpo | O dano é Acessório + Corpo, e um dado a mais não soma nada | não |
| Blindada e Revestida | Só sobre a resistência da base. Toda modificação calcula sobre a base, e só o Akimbo a muda | não |
| −1 dado em DES da armadura e do escudo | Não vale na Iniciativa, que usa o atributo | não |
| Fones de Ruído Branco | Fora do limite de um equipamento com resistência | não |
| Prestígio com média negativa | Novo agente com 0, e o Experimento com −1 | sim |
