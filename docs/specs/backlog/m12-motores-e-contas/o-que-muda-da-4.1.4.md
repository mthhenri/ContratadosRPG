# O que muda da 4.1.4 para a 5.0.0

[PROPOSTA] Lista da tarefa m12-01, feita em 27/12 pela leitura dos dois livros, tópico por tópico. Fontes: Sistema 4.1.4 e Oficina do Contratados 5 (página 1798469330-1de1). Ela serve para saber o que o motor V5 pode aproveitar e o que precisa ser escrito de novo. O texto da regra está em `docs/core/sistema-v5.0.0.md`, e em caso de diferença ele vence esta lista.

## Como ler

- **Igual:** a conta da 4.1.4 serve sem mudança. O texto pode ter sido reescrito.
- **Muda número:** a conta tem a mesma forma, com valores, preços ou listas novas.
- **Regra nova:** a conta é outra. Nada da 4.1.4 serve de base.
- **Sai:** existe na 4.1.4 e não existe na 5.0.0.

São 64 tópicos no livro novo: 5 iguais, 10 com números novos e 49 com regra nova. O motor V5 copia para a pasta dele o que é igual, e não lê nada da pasta do V4.

## Criação de Personagem

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Atributos | Regra nova | O atributo não é mais a quantidade de D20: vira dados por 1 + Atributo ÷ 2. Os 4 pontos, os tetos de 3 e 2 e o teto de 6 depois da criação continuam. Os atributos bônus do arquétipo contam nos tetos da criação |
| Maestrias | Regra nova | Três opções por atributo, 30 ao todo, e uma por agente. Continua custando 2 pontos num atributo com 6 |
| DTs de Atributos | Regra nova | 10 + Nível + Atributo × 2 fica igual. Entra a DT de personagem, 10 + Nível × 1,5. Condição de equipamento usa sempre o Intelecto |

## Saúde

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Vida | Regra nova | Base + VIG × 3 + Nível × (Progressão + VIG ÷ 2). Bases e progressões novas em todas as classes |
| Zerando a Vida e Morrendo | Regra nova | A DT continua 5, +5 por turno. São novos o crítico que acorda, a DT que continua ao cair de novo na mesma cena, o golpe Mental que leva a Enlouquecido e o Machucado sem penalidade própria |
| Energia e Limites de Energia | Regra nova | Base + DES × 2 + Nível × (Progressão + DES ÷ 3). Limite de gasto de 2 + Nível por rodada, no lugar do limite de habilidades por turno. A faixa negativa passa de Destreza × 2 para 2 + Nível, com tabela de penalidades nova |
| Sanidade | Regra nova | Saem as sequelas. Entram Medo e Trauma com gatilho, seis pesos de cena e corte no limite de gasto. O limite de Vontade + 1 Traumas e o tratamento de D$ 300 continuam |

## Identidade e Classes

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Personalidade e Fortificação de Traços | Regra nova | Teto de 6 E, fora do limite de gasto, ajustável até o fim da primeira missão. Fortificações nos Níveis 7 e 14, como antes |
| Origem | Regra nova | Formação, Especialidade e Saber de Campo dão lugar a Nome, Área (+1 dado) e Cicatriz (recupera Energia) |
| Classes e Arquétipos | Regra nova | Lutador, Mercenário e Acadêmico agora são Guerreiro, Artilheiro e Analista. Cada classe tem 9 habilidades, e cada arquétipo, 1 inicial e 4 próprias. Saem as habilidades gerais melhoradas |
| Subclasse: Experimentos | Regra nova | Base da classe, com +1 na Progressão de Vida e +1 na de Energia. 1 inicial, 5 habilidades e a Peculiaridade. Limite de Traumas de Vontade − 1, como antes |
| Habilidades | Regra nova | Tags de momento (Preparação, Intensificação, Refinamento, Reação e Passiva), sem limite de quantidade. 26 habilidades gerais. Ver a comparação por nome no fim |
| Níveis e Melhorias de Agente | Regra nova | Os pontos de atributo continuam 1 nos Níveis ímpares e 2 nos pares. A habilidade passa a ser uma por Nível, numa tabela fixa, com trocas em um sentido só |

## Prestígio, Patentes e Agente

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Patentes e Limite de Modificações | Muda número | Mesmas 8 patentes e mesmo Prestígio. Empilhamentos vão de 1 a 3 (eram 1 a 5), e vagas, de 2 a 12 (eram 2 a 20) |
| Salário e Limite de Crédito | Regra nova | O salário cai 20% do Experiente em diante: D$ 2.000, 2.800, 3.600, 4.200, 5.000 e 6.000. Agente e Operador ficam iguais. O Limite de Crédito ganha regras próprias, e a última faixa agora se chama Irrestrito |
| Caindo de Patente | Igual | Os mesmos dois caminhos |
| Defesa | Muda número | 10 + Nível + bônus, como antes. As fontes de bônus são outras |
| Corpo e Pontuação Corporal | Muda número | A tabela termina em 1D12 + 3 (era 4D6 + 7) |
| Inventário, Área de Percepção e Deslocamento | Regra nova | Inventário e deslocamento iguais. A percepção deixa de ser em metros e vira nível de alcance, separada em visão e audição |
| Dinheiro e Equipamento Inicial | Igual | 1000 + 4D4 × 250, e até D$ 2.500 e 5 de peso em itens |
| Iniciando um Novo Agente | Igual | Mesmas contas de Nível, Prestígio e bônus monetário |

O Civil jogável sai do livro: ele terá regras no Suplemento de Civil. O motor V5 não calcula civis.

## Equipamentos

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Uso, Durabilidade e Reparo | Regra nova | O item está Normal ou Quebrado. Quebrar é um ataque contra a Defesa do portador + 5. O reparo em campo usa a DT pelo maior empilhamento (10, 15, 25 e 35) |
| Herança | Regra nova | O item de herança ganha ficha própria e uma habilidade em três degraus, nos Níveis 0, 7 e 14 |
| Modificações | Regra nova | Teto de 3 empilhamentos em tudo. Toda modificação calcula sobre a base, e cada uma dá dano ou condição, nunca as duas |
| Restrições entre Modificações | Muda número | O bloqueio funciona igual. A lista de quem bloqueia quem é nova |
| Custo, Peso e Aplicação em Campo | Muda número | De $ 750 para D$ 500, 300, 250 ou 100, pela categoria. O peso continua +0,2 por empilhamento, salvo quando o texto diz outro valor. DT de campo 10, 20 e 30 |
| Troca de Tipo | Regra nova | Troca metade ou todo o dano de tipo, em vez de somar dados |
| Akimbo | Regra nova | Vira modificação: o par é um item só, com um teste e um dano |
| Corpo a Corpo | Regra nova | 2 dados de base, preços iguais e lista nova de modificações |
| Explosivos | Regra nova | Quem passa no teste sofre metade do dano. Dados e modificações novos |
| Armas de Fogo | Regra nova | 1 dado de base (2 na Escopeta). O dano cresce pelas modificações da arma e da munição |
| Munições | Regra nova | Durações, pesos e preços iguais. Instável ou Pólvora Densa carregam o dano, e as condições ficam na munição. Sai a munição Granadas Simples |
| Proteções | Regra nova | No máximo uma do Corpo, um escudo e um equipamento somam. Resistências menores e modificações novas |
| Escudos | Regra nova | Categoria separada, com modificações próprias e golpe com qualquer escudo |
| Exóticos | Regra nova | Cada um segue uma arma de referência. O Lança-Granada sai, e a Balestra vai para as armas de fogo |
| Armazenamento | Regra nova | De 8 itens para 4: ficam a Pochete e as mochilas Pequena, Mediana e Cargueira. Compartimentos novos |
| Itens Operacionais | Regra nova | 36 itens. Energéticos usam 2 + Nível no lugar da porcentagem da Energia máxima, com 3 usos por dia. Sai Equipamentos de Emergência |
| Itens Medicinais | Muda número | 23 itens. Curas novas, sem depender da patente. Atadura de Luxo agora é Malha Regenerativa, e Kit de Recuperação Completo, Unidade Médica Portátil. O que agia em sequela age em Medo e Trauma |

## Regras Gerais

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Testes | Regra nova | Dados por 1 + Atributo ÷ 2. Com 0 dados ou menos, rola 2 − dados e fica com o pior |
| Dados e Dificuldade | Muda número | A escada das armas termina no D12. O D20 de dano é só dos Fragmentos |
| Crítico | Regra nova | O +2 no teste continua. No dano e na cura, os dados saem no máximo, em vez de tudo dobrar |
| Dano | Regra nova | Cinco tipos, com o Mental, e subtipos no Físico e no Químico. Sai o dano composto. O dano geral vira dano sem tipo |
| Resistências | Regra nova | Resistência ao tipo + resistência a dano. Entra a Fraqueza. Perfurante e parecidos só agem na resistência ao tipo |
| Ações | Muda número | Os mesmos cinco tipos. Sacar arma passa de padrão para movimento, e Estudar um alvo é ação nova |
| Mecânicas | Regra nova | Mirar, Corrida (DT 15 + metade do Nível), Ajudar (só o dado), Carregar, Pedir Apoio, Montar Explosivo e Encontrar Sucata |
| Descanso | Regra nova | Sem rolagem: múltiplos de 2 + Nível para a Energia e de VIG × 3 + Nível para a Vida |
| Cálculos | Regra nova | Tudo para baixo, também no negativo, salvo exceção escrita. Ordem do dano: metade, depois resistências e reduções fixas |

## Cenas e Condições

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Investigação | Igual | As mesmas ações e penalidades em combate. A Varredura agora se chama Reconhecimento |
| Interação Social | Regra nova | Os níveis de Cooperação são os mesmos, mas agora o teste diz quanto ela sobe ou desce |
| Combate: Iniciativa e Reações | Regra nova | A Iniciativa segue em Destreza D6, e agora o agente pode rerolar até tantos dados quanto os Sentidos, uma vez cada. Com Destreza 0 ou negativa, age sempre por último. Entram Resistir (Defesa + Vontade), o ataque simples e o ataque surpresa. O Contra-ataque agora é habilidade do Guerreiro |
| Alcances | Muda número | Curto até 10 m, médio até 20, longo até 30 e longínquo até 50. Um nível além do alcance da arma dá −1 dado. A diagonal conta 2 m |
| Combate Furtivo | Regra nova | Dano furtivo fixo de 1D6, sem crescer com o Nível. Só o Assassino cresce. O alvo fica Vulnerável |
| Cena Furtiva | Regra nova | Furtividade em 1D100, Ruído e Busca |
| Cena de Perseguição | Regra nova | Trilha de casas, com Ritmo |
| Cena de Resistência | Regra nova | Progresso, Objetivo e Prazo |
| Condições | Regra nova | Dano por acúmulo, com 1 dado da base da arma cada, duração de 3 turnos e teto pelo Intelecto. Cada condição tem o seu atributo para resistir |
| Lesões | Regra nova | Limiares de 1×, 1,5× e 2× a Vida máxima (eram 1×, 2× e 3×). Lesão permanente, sem perda de pontos na Leve e na Grave, e próteses no lugar do tratamento |

Condições que saem: Amedrontado, Debilitado, Fascinado, Insano, Paralisado e Provocado. Entram Enlouquecido, Exposto, Frágil, Corroído, Caído e Lento. Lentidão agora se chama Enrijecido.

## Fundação SCP e Carreira

| Tópico | Situação | O que muda |
| --- | --- | --- |
| Base da Fundação | Regra nova | O fim da missão ainda recupera tudo. São novos os bônus de descanso por local, os descontos do Refeitório e o Arsenal |
| Missões | Muda número | A Missão Direta paga 1 salário e 1 de Prestígio, como antes. Na Campanha, cada dia pago vale 1 salário e 1 de Prestígio. A conferência no fim continua com 75%, −1 de Prestígio e 25% |
| A Morte | Regra nova | Última Cena, corpo, lembranças, D12 de Vontade no lugar do 1D4 e Metamorfose |
| Aposentadoria | Regra nova | Limite de 3 lesões Mortais no lugar de 10 pontos perdidos. Funções com valores novos |
| Criaturas e Anomalias | Igual | Os mesmos 8 Níveis de Ameaça. Os números das criaturas são da M17 |
| Fragmentos | Regra nova | Sete Módulos e o Zero, dez moldes de Dom, Fome e Exigência, extração por teste e três usos |
| Amplificadores | Regra nova | Cada um faz uma coisa só, sem empilhamento. Repetir na mesma cena rola 1D6 de consequência. Limite de Vontade ÷ 2 + 1 (era Vontade × 3) |

## O que sai sem substituto

- Limite de habilidades por turno e habilidades gerais melhoradas.
- Dano furtivo que cresce com o Nível.
- Reabilitação em missão e tratamento de lesões por ponto perdido.
- Afinidade, Forja, redução de módulos e a divisão entre Potencializador e Construtor.
- Penalidades dos amplificadores empilhados.
- Treinamentos e habilidades do Civil, até o suplemento.

## Comparação das habilidades por nome

Nome igual não quer dizer habilidade igual: quase todas mudaram de custo ou de efeito, e o motor V5 usa sempre o texto novo. A 4.1.4 tem 210 nomes diferentes, sem contar o Civil. A 5.0.0 tem 117, ou 119 habilidades contando a Peculiaridade nos três Experimentos.

### Nomes que continuam: 68

| Habilidade | 4.1.4 | 5.0.0 |
| --- | --- | --- |
| Abrir Cabeças | Combatente, 2 E | Combatente, 2 E |
| Acesso Privilegiado | Diplomata, 2 E | Diplomata, 2 E |
| Anomalia | Experimento Artificial, 0 E | Experimento Artificial, 0 E |
| Análise Tática | Comandante, 3 E | Comandante, 3 E |
| Análise de Campo | Especialista, 3 E | Especialista, 3 E |
| Ataque Duplo | Gerais, 3 E | Gerais, 4 E |
| Camuflagem Rápida | Especialista, 4 E | Especialista, 2 E |
| Carapaça Excessiva | Experimento Bestial, 0 E | Experimento Bestial, 0 E |
| Carta na Mesa | Diplomata, 3 E | Diplomata, 3 E |
| Classificação de Campo | Acadêmico, 3 E | Analista, 2 E |
| Colapso | Experimento Artificial, 6 E | Experimento Artificial, 3 E |
| Comando | Comandante, 3 E | Comandante, 2 E |
| Combater com Duas Armas | Gerais, 0 E | Gerais, 1 E |
| Competente | Suporte, 1 E | Suporte, 1 E |
| Conexão Bizarra | Experimento Híbrido, 5 E | Experimento Híbrido, 2 E |
| Controle de Variáveis | Acadêmico, 3 E | Analista, 3 E |
| Curandeiro | Paramédico, 3 E | Paramédico, 2 E |
| Descarga Elétrica | Experimento Artificial, 5 E | Experimento Artificial, 3 E |
| Eclético | Especialista, 2 E | Especialista, 2 E |
| Eloquência Persuasiva | Suporte, 3 E | Suporte, 3 E |
| Enciclopédia Viva | Acadêmico, 2 E | Analista, 2 E |
| Esforço Extra | Gerais, 4 E | Gerais, 0 E |
| Evasão | Gerais, 4 E | Gerais, 2 E |
| Exoesqueleto | Experimento Híbrido, 4 E | Experimento Híbrido, 3 E |
| Extrair Potencial | Comandante, 0 E | Comandante, 2 E |
| Fintar | Gerais, 2 E | Gerais, 3 E |
| Fluido Medicinal | Experimento Híbrido, 3 E | Experimento Híbrido, 2 E |
| Formação Tática | Suporte, 3 E | Comandante, 3 E |
| Força Bruta | Lutador, 4 E | Guerreiro, 2 E |
| Gatuno | Assassino, 3 E | Assassino, 1 E |
| Golpe de Oportunidade | Gerais, 3 E | Gerais, 3 E |
| Incentivo | Suporte, X E | Suporte, 0 E |
| Inspirador Nato | Suporte, 4 E | Suporte, 4 E |
| Interferência Calculada | Especialista, 3 E | Especialista, 2 E |
| Intervenção | Diplomata, 6 E | Diplomata, 4 E |
| Investigador Nato | Especialista, 2 E | Especialista, 2 E |
| Jogo de Corpo | Vanguarda, 2 E | Vanguarda, 1 E |
| Marcar Alvo | Suporte, 3 E | Suporte, 2 E |
| Mimado | Gerais, 2 E | Gerais, 1 E |
| Mira Relâmpago | Gerais, 2 E | Gerais, 1 E |
| Modificação Improvisada | Engenheiro, 0 E | Engenheiro, 1 E |
| Motivação | Suporte, 4 E | Suporte, 4 E |
| Munição Eficiente | Mercenário, 0 E | Artilheiro, 0 E |
| Muralha | Gerais, 4 E | Vanguarda, 0 E |
| Musculatura de Impacto | Experimento Bestial, 0 E | Experimento Bestial, 0 E |
| Mutável | Experimento Híbrido, 0 E | Experimento Híbrido, 0 E |
| Na Base do Ódio | Combatente, 2 E | Combatente, 2 E |
| Passos Furtivos | Gerais, 3 E | Gerais, 0 E |
| Peculiaridade | Experimentos, 0 E | Experimentos, X E |
| Pistoleiro | Mercenário, 4 E | Artilheiro, 2 E |
| Planejamento Tático | Gerais, 4 E | Suporte, 3 E |
| Predador Invisível | Assassino, 3 E | Assassino, 3 E |
| Pressentimento | Assassino, 2 E | Assassino, 1 E |
| Queima-Roupa | Gerais, 0 E | Gerais, 0 E |
| Rede de Conexões | Suporte, 0 E | Gerais, 0 E |
| Resistir à Dor | Gerais, 5 E | Gerais, 4 E |
| Ricochete | Mercenário, 3 E | Artilheiro, 3 E |
| Ruptura | Combatente, 4 E | Combatente, 3 E |
| Segunda Chance | Especialista, 2 E | Especialista, 2 E |
| Sempre Preparado | Suporte, 5 E | Suporte, peso × 2 E |
| Sobrecarregar | Engenheiro, 4 E | Engenheiro, 3 E |
| Sombra | Assassino, 1 E | Assassino, 1 E |
| Tanque | Vanguarda, 0 E | Vanguarda, 0 E |
| Tom Certo | Diplomata, 2 E | Diplomata, 1 E |
| Tomar Iniciativa | Gerais, 5 E | Gerais, 4 E |
| Treinamento Avançado | Mercenário, 2 E | Artilheiro, 1 E |
| Técnico de Emergência | Paramédico, 2 E | Paramédico, 2 E |
| Vem pra Cima! | Combatente, 3 E | Combatente, 2 E |

### Nomes novos: 49

- **Combatente:** Couro Grosso, Escudo Humano, Estilo Livre, Golpe Esmagador, Sacudir.
- **Guerreiro:** Colado, Contra-ataque, Emendar, Golpe Certeiro.
- **Artilheiro:** Vigília.
- **Vanguarda:** Não Vou Cair, Pele de Ferro.
- **Experimento Bestial:** Arremesso Brutal, Dilacerar, Regeneração, Salto Bestial.
- **Especialista:** Dedução, Engenhosidade, Física Aplicada.
- **Engenheiro:** Explosivo Caseiro, Paiol, Reforço.
- **Assassino:** Instinto Assassino.
- **Analista:** Mente Afiada, Olho Clínico.
- **Experimento Artificial:** Memória Perfeita, Pane, Estática.
- **Suporte:** Socorro Imediato.
- **Paramédico:** Autopreservação, Estancar, Resposta Rápida.
- **Diplomata:** Quebrar a Vontade.
- **Comandante:** Recuar!
- **Experimento Híbrido:** Transfusão, Enxerto.
- **Gerais:** Adaptar-se, Ataque Calculado, Carregar Ferido, Desengajar, Golpe Crítico, Guarda, Inabalável, Lábia, Mãos Rápidas, Primeiros Socorros, Reposicionar, Sangue Frio, Último Esforço.

### Nomes que saem: 142

Parte do efeito de algumas sobrevive com outro nome. Exemplo: Contra-Ataque era habilidade geral, com versão melhorada no Lutador e no Vanguarda, e agora Contra-ataque é habilidade do Guerreiro.

- **Combatente:** Aparar, Artista Marcial, Berserk, Cai Dentro, Companheiro, Duplamente Letal, Destroçar, Dupla Dinâmica, Explosão de Adrenalina, Guerreiro de Rua, Mano a Mano, Manejo, Mira de Combate, Porradeiro, Pugilista, Segundo Fôlego, Técnica Aplicada.
- **Lutador:** Golpe Devastador, Golpe Frenético, Peso Pesado, Postura de Ataque, Reforço Adrenalizado, Vingativo.
- **Gerais:** Contra-Ataque, Persistência, Atirador Calculista, Defesa Precisa, Especialista em Explosivos, Mochileiro, 6º Sentido, Analisar Cenário, Raciocínio Dedutivo, Cuidados Básicos, Tratamento Eficaz, Charlatão, Charme, Observador Astuto, Arrepio, Bater e Reposicionar, Cautela Extra, Chance Crítica, Dano Crítico, Derrubar e Atacar, Determinação Inabalável, Em Alerta, Espírito Inquebrável, Espólios de Guerra, Fortificação, Golpes Rápidos, Imobilizar, Imprudente, Investida Brutal, Intuição Aguçada, Linguagem Corporal, Matrix, Mestre da Camuflagem, Passo Firme, Percepção Repentina, Reação Aprimorada, Reação Rápida, Reflexos Rápidos, Resiliência, Retirada Estratégica, Saque Rápido, Sutura, Tática de Grupo, Tático Urbano, Tenacidade, Tiro de Reação.
- **Mercenário:** Linha de Frente, Mira de Elite, Sobrecarga.
- **Vanguarda:** Golpe Pesado, Investida Implacável, Postura Defensiva, Resiliente, Vai e Volta.
- **Especialista:** Ajudante, Arsenal Compartilhado, Bacharel em Agressão, Conhecimento Técnico, Destreza Técnico, Espião, Estudo Rápido, Hacker, Olhos de Águia, Prodígio Forense, Técnico de Combate.
- **Engenheiro:** Aprimoramento, Carga Dirigida, Demolidor, KABOOM, Protocolo de Missão.
- **Assassino:** Ceifador, Atacante Furtivo, Lâmina Letal.
- **Acadêmico:** Sabichão, Dedução em Cascata, Micro Detalhes, Perito.
- **Suporte:** Anjo da Guarda, Aura de Liderança, Auto Socorros, Barreira Mental, De Última Hora, Discurso Motivacional, Estímulo, Mente Blindada, Provisão Partilhada.
- **Paramédico:** Feito para Isso, Necromante, Restauração Prolongada, Socorrista, Tratamento Rápido.
- **Diplomata:** Avaliação Instintiva, Terapia Improvisada, Tratamento Psicológico.
- **Comandante:** Assalto Estratégico, Levantar Guarda, Ordem Direta, Ponto Vital.
- **Experimento Bestial:** Adaptabilidade, Casca Grossa, Cicatrização Acelerada, Fúria Controlada, Musculatura Bestial, Reação Anômala, Seu Oponente sou EU!, Vampirismo.
- **Experimento Artificial:** Acúmulo de Conhecimento, Varredura Cognitiva, Sobrecarga Sensorial, Convergência Lógica, Interferência, Morfologia, Telepatia.
- **Experimento Híbrido:** Absorver, Instabilidade Controlada, Investida Aberrante, Metabolismo Acelerado, Simbiose Ofensiva, Superação Forçada.

## Seis pontos, decididos em 27/12

[APROVADO em 27/12] A leitura achou seis pontos em que o texto deixava duas contas possíveis. O autor decidiu todos.

| Ponto | Dúvida | Decisão |
| --- | --- | --- |
| A | O +1 do Tanque nas resistências vale para o escudo? | Vale. Armadura Pesada e Escudo Pesado: 7 + 4 = 11 |
| B | O Peso do Corpo soma também no próprio soco e no Acessório de Combate? | Soma. Com Pontuação Corporal 12, o soco causa 2D12 |
| C | As modificações de munição de um par Akimbo custam +50%? | Não. Os +50% são só da arma ou do escudo. A munição continua em D$ 100 por modificação |
| D | A Camuflada, com mínimo de 1 de peso, no Colete Leve de 0,5 | Fica em 0,5. O mínimo nunca aumenta o peso |
| E | Iniciativa de quem tem Destreza 0 ou negativa | Não rola dados de Destreza e age sempre por último. Os dados de outras fontes, como a Tática, só ordenam quem está assim. O livro ganhou a frase |
| F | No par Akimbo, o que dobra de peso? | Só a arma. O peso das modificações conta uma vez |
