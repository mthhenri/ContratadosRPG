import { HabilidadeEnum } from "../enums";

/**
 * Gerado por `npm run regras:textos-v5`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * "Classes e Arquétipos", "Subclasse: Experimentos" e "Habilidades Gerais".
 */
export const TEXTOS_HABILIDADES: Readonly<Record<HabilidadeEnum, string>> = {
    [HabilidadeEnum.ABRIR_CABECAS]:
        "+1 dado de dano.",
    [HabilidadeEnum.COURO_GROSSO]:
        "Reduz o dano recebido em Vigor + Nível ÷ 2.",
    [HabilidadeEnum.ESCUDO_HUMANO]:
        "Quando um aliado a até metade do seu deslocamento for alvo de um ataque, você se joga "
        + "na frente e recebe o ataque no lugar dele. A metade do deslocamento é o tempo de "
        + "reação e dá ao aliado um momento para correr.",
    [HabilidadeEnum.ESTILO_LIVRE]:
        "Usa Destreza no lugar de Luta ou Pontaria.",
    [HabilidadeEnum.GOLPE_ESMAGADOR]:
        "Ignora resistência igual ao triplo do atributo do ataque.",
    [HabilidadeEnum.NA_BASE_DO_ODIO]:
        "Se recebeu dano desde o seu último turno: +1 dado de dano ou +2 no teste.",
    [HabilidadeEnum.RUPTURA]:
        "Ao acertar um ataque, a resistência do alvo ao tipo de dano desse ataque cai em um "
        + "valor igual ao atributo do teste, para todos, até o início do seu próximo turno. Se o "
        + "ataque for crítico, cai o dobro do atributo. A resistência não fica abaixo de 0.",
    [HabilidadeEnum.SACUDIR]:
        "Uma vez por cena, encerra uma condição física em si, exceto Morrendo, Machucado e "
        + "Inconsciente.",
    [HabilidadeEnum.VEM_PRA_CIMA]:
        "Usa a sua ação padrão. O alvo testa Vontade contra a sua DT de personagem. Se falhar, "
        + "até o fim da cena ele deve atacar você e tem −5 de Defesa contra quem não for você. "
        + "Uma vez por turno, como ação livre, ele pode repetir o teste para sair do efeito.",
    [HabilidadeEnum.FORCA_BRUTA]:
        "Soma o dobro da sua Força ao dano do seu ataque corpo a corpo.",
    [HabilidadeEnum.COLADO]:
        "Acompanha um alvo que se afasta de você.",
    [HabilidadeEnum.CONTRA_ATAQUE]:
        "Quando um ataque corpo a corpo erra você, faz um ataque simples.",
    [HabilidadeEnum.EMENDAR]:
        "Se o ataque for crítico, faz um ataque simples em outro alvo adjacente.",
    [HabilidadeEnum.GOLPE_CERTEIRO]:
        "Rerola os dados de dano à sua escolha que tiveram resultado igual ou menor que metade "
        + "da sua Força (mínimo 1) e fica com os novos resultados.",
    [HabilidadeEnum.MUNICAO_EFICIENTE]:
        "Uma vez por pacote de munição, ao utilizá-lo quando cheio, a primeira cena não é "
        + "gasta.",
    [HabilidadeEnum.PISTOLEIRO]:
        "Soma o dobro da sua Destreza ao dano do seu ataque à distância.",
    [HabilidadeEnum.RICOCHETE]:
        "Contra um ataque com Arma de Fogo, o alvo não pode Esquivar e, se Bloquear, sofre −3 "
        + "na reação. Por ser um tiro ousado, você sofre −1 dado no teste.",
    [HabilidadeEnum.TREINAMENTO_AVANCADO]:
        "Contra um alvo que está na sua mira, a margem de crítico dos seus ataques aumenta em "
        + "1.",
    [HabilidadeEnum.VIGILIA]:
        "Usa a sua ação padrão. Escolha um ponto dentro do alcance da sua arma. Até o início "
        + "do seu próximo turno, o primeiro inimigo que entrar num raio de Pontaria − 1 metros "
        + "desse ponto, ou se mover dentro dele, leva um ataque simples, como reação.",
    [HabilidadeEnum.TANQUE]:
        "Aumenta as resistências de todos os Escudos e Proteções em +1 e recebe +1 de Vida por "
        + "progressão.",
    [HabilidadeEnum.JOGO_DE_CORPO]:
        "Muda o atributo de ataque de uma arma Corpo a Corpo de Luta para Vigor.",
    [HabilidadeEnum.MURALHA]:
        "Aliados logo atrás de você têm +2 de Defesa contra ataques à distância.",
    [HabilidadeEnum.NAO_VOU_CAIR]:
        "Uma vez por cena, fica com 1 de Vida em vez de cair.",
    [HabilidadeEnum.PELE_DE_FERRO]:
        "Ignora o efeito extra de um golpe (sangramento, veneno etc.) e recebe só o dano.",
    [HabilidadeEnum.ANALISE_DE_CAMPO]:
        "Usa a sua ação padrão. Em terreno ou ambiente difícil, seus aliados sofrem só metade "
        + "da penalidade.",
    [HabilidadeEnum.CAMUFLAGEM_RAPIDA]:
        "+1 dado ou +2 no teste para entrar em furtivo.",
    [HabilidadeEnum.DEDUCAO]:
        "Uma vez por sessão, o Mestre junta as informações que você já tem e diz que conclusão "
        + "ou rumo elas apontam, sem revelar pista nova.",
    [HabilidadeEnum.ECLETICO]:
        "Recebe +1 dado em um teste de Atributo Mental.",
    [HabilidadeEnum.ENGENHOSIDADE]:
        "+1 dado em um teste para acessar algo tecnológico ou mecânico.",
    [HabilidadeEnum.FISICA_APLICADA]:
        "Usa Intelecto no lugar de Luta ou Pontaria.",
    [HabilidadeEnum.INTERFERENCIA_CALCULADA]:
        "Quando um aliado em alcance curto for alvo de um ataque, ele soma o seu Intelecto ÷ 2 "
        + "à Defesa contra esse ataque.",
    [HabilidadeEnum.INVESTIGADOR_NATO]:
        "Durante uma cena de investigação, recebe +1 dado em um teste para investigar uma área "
        + "ou ser.",
    [HabilidadeEnum.SEGUNDA_CHANCE]:
        "Ao falhar em um teste (exceto ataques) por 5 ou menos, rola mais 1D20, como se ele "
        + "estivesse no teste desde o início. Com 0 dados ou menos, em vez de rolar mais um, "
        + "você descarta o pior dado.",
    [HabilidadeEnum.MODIFICACAO_IMPROVISADA]:
        "Usa a sua ação padrão. Uma vez por cena, adiciona uma modificação a um equipamento "
        + "seu ou de um aliado até o fim da cena.",
    [HabilidadeEnum.EXPLOSIVO_CASEIRO]:
        "Você monta Explosivos sem o acréscimo de +10 na DT (ver Montar Explosivo). Uma vez "
        + "por sessão, consegue 1 Sucata sem precisar do teste de Encontrar Sucata.",
    [HabilidadeEnum.PAIOL]:
        "Os Explosivos pesam metade para você (mínimo de 0,5).",
    [HabilidadeEnum.REFORCO]:
        "Usa a sua ação de movimento. Escolha um equipamento que não seja medicinal: ele ganha "
        + "+1 dado de dano ou de efeito até o fim da cena. Numa Proteção, dá metade do seu "
        + "Intelecto como resistência a mais até o fim da cena. Um item só recebe um Reforço por "
        + "vez.",
    [HabilidadeEnum.SOBRECARREGAR]:
        "Usa a sua ação padrão. Uma vez por item, durante uma cena, uma modificação escolhida "
        + "de uma arma ou de um Explosivo tem seu efeito dobrado, mesmo que passe do limite de "
        + "empilhamentos da sua patente. Não é possível dobrar mais de uma modificação do mesmo "
        + "item. Só vale em modificação com um número para dobrar. Ao final da cena, essa "
        + "modificação fica desativada até que alguém passe em um teste de Intelecto para "
        + "reativá-la: DT 22 com 1 empilhamento, 27 com 2 e 35 com 3. Cada agente pode tentar "
        + "reativar a modificação até Intelecto vezes por item a cada descanso. Num Explosivo, o "
        + "efeito vale para o próximo arremesso dele, e não há reativação.",
    [HabilidadeEnum.INSTINTO_ASSASSINO]:
        "Seu dano furtivo usa D8 no lugar de D6 (1D8 no nível 0) e aumenta em +1D8 nos níveis "
        + "5, 10, 15 e 20 (até 5D8 no nível 20).",
    [HabilidadeEnum.GATUNO]:
        "Você entra em furtivo usando uma ação de movimento.",
    [HabilidadeEnum.PREDADOR_INVISIVEL]:
        "Ao acertar um ataque furtivo, causa a condição Abalado. Em ataques críticos, o alvo "
        + "fica Exposto por 2 turnos.",
    [HabilidadeEnum.PRESSENTIMENTO]:
        "Pode descobrir com certeza se está furtivo ou não, e quem o notou.",
    [HabilidadeEnum.SOMBRA]:
        "Ao tentar voltar ao furtivo depois de atacar ou de ser revelado, você não sofre os −2 "
        + "dados no teste de Destreza. (Os +2 dados do oponente em Sentidos são anulados pela "
        + "modificação Silenciada.)",
    [HabilidadeEnum.MENTE_AFIADA]:
        "Num teste de investigação, você usa Intelecto no lugar de Sentidos. Se o teste já for "
        + "de Intelecto, recebe +1 dado.",
    [HabilidadeEnum.CLASSIFICACAO_DE_CAMPO]:
        "Usa a sua ação padrão para Estudar uma criatura (ver Ações) e faz um teste de "
        + "Intelecto contra a DT do poder da criatura (15 + Nível dela). O Mestre não revela a "
        + "DT, só diz se você passou. Obter sucesso aplica um dos efeitos até o fim da cena: −2 "
        + "Defesa, −3 resistência a um tipo de dano ou +1 dado de dano em ataques contra ela. "
        + "Pode ser usada no máximo 2 vezes na mesma criatura por cena; o 2º uso custa 4 E, e os "
        + "efeitos se acumulam.",
    [HabilidadeEnum.CONTROLE_DE_VARIAVEIS]:
        "Ao falhar em um teste que não seja de ataque, pode refazê-lo com −1 dado.",
    [HabilidadeEnum.ENCICLOPEDIA_VIVA]:
        "Usa a sua ação padrão. Realiza um teste de Intelecto para acessar conhecimento "
        + "armazenado sobre uma criatura, anomalia ou situação sem precisar observá-la "
        + "diretamente. Para uma criatura, a DT é a do poder dela (15 + Nível dela). O Mestre "
        + "não revela a DT, só diz se você passou.",
    [HabilidadeEnum.OLHO_CLINICO]:
        "Uma vez por turno, você faz uma ação de investigação como ação livre, inclusive "
        + "durante o combate.",
    [HabilidadeEnum.COMPETENTE]:
        "Ao usar um Item Medicinal, soma o dobro da sua Medicina à cura.",
    [HabilidadeEnum.ELOQUENCIA_PERSUASIVA]:
        "Desconsidera uma falha que tenha obtido enquanto conversa com um NPC.",
    [HabilidadeEnum.INCENTIVO]:
        "Usa a sua ação de movimento. Uma vez por turno, você repassa até o dobro do seu "
        + "Social da sua Energia para um aliado em alcance médio.",
    [HabilidadeEnum.INSPIRADOR_NATO]:
        "Usa a sua ação padrão. Concede +2 em testes de Social e Vontade para aliados em até "
        + "alcance médio.",
    [HabilidadeEnum.MARCAR_ALVO]:
        "Usa a sua ação de movimento. Marque um alvo visível. Até o início do seu próximo "
        + "turno, todos os aliados recebem +1 dado nos ataques contra ele. Apenas um alvo pode "
        + "estar marcado por vez.",
    [HabilidadeEnum.MOTIVACAO]:
        "Uma vez por aliado, pode motivá-lo a perseverar em seu objetivo, permitindo-o refazer "
        + "um teste.",
    [HabilidadeEnum.PLANEJAMENTO_TATICO]:
        "Fora de combate, antes de uma cena de combate, você e seus aliados reajustam suas "
        + "estratégias, e cada um recebe +1 dado ou +3 em uma ação à escolha.",
    [HabilidadeEnum.SEMPRE_PREPARADO]:
        "Usa a sua ação padrão. Gastando o peso do item × 2 em Energia, saca um Item Medicinal "
        + "temporário, ou um Item Operacional que não seja Consumível (Kits e Ferramentas ou "
        + "Equipamentos de Campo). O item dura apenas nesta cena e não pode ter peso maior que 3 "
        + "nem que o seu Intelecto. Para essa habilidade, o peso do item é sempre arredondado "
        + "para cima.",
    [HabilidadeEnum.SOCORRO_IMEDIATO]:
        "Ao usar um Item Medicinal, a ação desce um nível: completa vira padrão, padrão vira "
        + "movimento, movimento vira livre.",
    [HabilidadeEnum.CURANDEIRO]:
        "Ao usar um Item Medicinal, os dados de cura sobem um degrau. Se já forem D12, some "
        + "sua Medicina ao resultado.",
    [HabilidadeEnum.AUTOPRESERVACAO]:
        "Enquanto estiver Machucado, você soma sua Vontade à sua Defesa.",
    [HabilidadeEnum.ESTANCAR]:
        "Ao curar um aliado com um Item Medicinal, você também remove uma condição de dano "
        + "dele: Sangramento, Em Chamas, Envenenado ou Corroído.",
    [HabilidadeEnum.RESPOSTA_RAPIDA]:
        "Quando um aliado a até metade do seu deslocamento cairia a 0 de Vida, você usa um "
        + "Item Medicinal nele antes que ele entre em Morrendo.",
    [HabilidadeEnum.TECNICO_DE_EMERGENCIA]:
        "Ao curar um aliado Machucado, ele perde a condição, mesmo que continue abaixo da "
        + "metade da Vida máxima.",
    [HabilidadeEnum.TOM_CERTO]:
        "Antes de declarar uma abordagem social, você descobre o Nível de Cooperação do alvo e "
        + "a abordagem ideal para o momento. Se usar essa abordagem, recebe +1 dado no teste.",
    [HabilidadeEnum.ACESSO_PRIVILEGIADO]:
        "Ao interagir com um NPC Colaborativo ou Amigável, recebe +1 dado no teste. Em caso de "
        + "sucesso, o NPC compartilha voluntariamente algo que consideraria sigiloso com "
        + "qualquer outro interlocutor.",
    [HabilidadeEnum.CARTA_NA_MESA]:
        "Antes de iniciar uma interação social, você pode declarar ter uma informação, objeto "
        + "ou vantagem como moeda de troca, real ou inventada. O NPC se torna Neutro "
        + "automaticamente, qualquer que seja o estado inicial, e você pode ir direto para a "
        + "Barganha. Se a moeda de troca for falsa e o NPC descobrir (Intelecto contra DT de "
        + "Social), ele se torna Hostil na hora. Uma vez por NPC.",
    [HabilidadeEnum.INTERVENCAO]:
        "Uma vez por cena, quando um aliado em alcance curto ganha um Medo, ele fica suspenso "
        + "até o fim do dia.",
    [HabilidadeEnum.QUEBRAR_A_VONTADE]:
        "Usa a sua ação padrão. Escolha um inimigo inteligente que possa te entender (um ser "
        + "humano ou uma criatura inteligente) e faça um teste de Social contra a DT de Vontade "
        + "dele. Se passar, o alvo fica Hesitante até o início do seu próximo turno. Se passar "
        + "por 10 ou mais, ele perde o turno inteiro, pensando se vai continuar. Não funciona "
        + "contra criaturas sem inteligência.",
    [HabilidadeEnum.COMANDO]:
        "Usa a sua ação padrão. Escolha dois aliados no seu campo de visão. Cada um faz um "
        + "ataque simples neste turno. Um aliado só pode ser comandado uma vez por turno.",
    [HabilidadeEnum.ANALISE_TATICA]:
        "Usa a sua ação padrão. Uma vez por cena, por Intelecto turnos, você e seus aliados "
        + "ganham +1 dado no teste ou no dano, à escolha de cada um a cada uso.",
    [HabilidadeEnum.EXTRAIR_POTENCIAL]:
        "Uma vez por cena, escolha um aliado. Por Intelecto turnos, ele recebe um destes "
        + "bônus, à sua escolha: +1 dado nos testes de um atributo; +1 dado de dano com uma arma "
        + "que esteja portando; +1 metro de deslocamento; 2 de resistência a dano; +1 de Defesa; "
        + "ou +2 no limite de gasto.",
    [HabilidadeEnum.FORMACAO_TATICA]:
        "Usa a sua ação padrão. Uma vez por cena, concede uma ação de movimento extra para "
        + "todos os seus aliados que estejam em seu campo de visão.",
    [HabilidadeEnum.RECUAR]:
        "Usa a sua ação padrão. Até o início do seu próximo turno, os aliados em alcance médio "
        + "somam 1D4 à Defesa quando forem atacados, ou 1D6 se estiverem Machucados.",
    [HabilidadeEnum.MUSCULATURA_DE_IMPACTO]:
        "Cada ataque corpo a corpo que você acerta lhe dá 1 ponto de Fúria, até o máximo do "
        + "seu Vigor. Os pontos zeram no fim da cena. Você pode gastar quantos pontos quiser, "
        + "inclusive no mesmo golpe e várias vezes no mesmo turno:\n• Cada 1 ponto "
        + "(Intensificação): +1 dado de dano.\n• Cada 1 ponto (Reação): +3 de resistência a "
        + "Físico, Balístico ou Explosão contra o ataque que está recebendo.\n• Cada 2 pontos: "
        + "um ataque simples extra, que não gera Fúria.\n• 4 pontos (Reação): +2 de Defesa até o "
        + "início do seu próximo turno.",
    [HabilidadeEnum.ARREMESSO_BRUTAL]:
        "Ao acertar um ataque corpo a corpo, o alvo faz um teste de Vigor contra a sua DT de "
        + "Força. Se falhar, é arremessado em linha reta até um número de metros igual à sua "
        + "Força e fica Caído. Se bater em outro ser ou numa parede, os dois recebem 1 dado de "
        + "dano da arma. A DT aumenta 3 para cada porte que o alvo tiver abaixo do seu e diminui "
        + "3 para cada porte além do primeiro acima do seu.",
    [HabilidadeEnum.CARAPACA_EXCESSIVA]:
        "Quando uma cura passa da sua Vida máxima, o excedente vira Vida extra, até Vigor × 5. "
        + "A Vida extra é perdida primeiro e some no fim da cena.",
    [HabilidadeEnum.DILACERAR]:
        "O Sangramento das suas armas Corpo a Corpo usa a sua Força no lugar do Intelecto, na "
        + "DT e no limite de acúmulos. Não causa Sangramento por si só.",
    [HabilidadeEnum.REGENERACAO]:
        "Ao acertar um ataque corpo a corpo, ou usando uma ação de movimento, você recupera "
        + "Vigor D4 + Nível de Vida.",
    [HabilidadeEnum.SALTO_BESTIAL]:
        "Usa a sua ação de movimento. Você salta até o seu deslocamento em distância e até a "
        + "sua Força em metros de altura, e pode cair em cima de um ser, mesmo sem espaço livre "
        + "ao lado dele. A queda acerta automaticamente e causa o dano do seu soco (Corpo) com "
        + "+1 dado, Físico[Impacto].\n• Alvo Grande ou menor: fica Caído, e você fica ao lado "
        + "dele.\n• Alvo maior: não cai, e você fica Montado nele: você se desloca junto com o "
        + "ser e precisa de uma ação de movimento para descer. Entre vocês dois, os testes de "
        + "atributos físicos têm −1 dado, e quem acertar o outro causa +1 dado de dano.",
    [HabilidadeEnum.MEMORIA_PERFEITA]:
        "Uma vez por sessão, fora de combate, role uma quantidade de D20 igual ao seu "
        + "Intelecto. Você pode rerolar cada dado uma vez, por +1 E cada, e fica com o novo "
        + "resultado. Todo esse gasto conta como um único turno no limite de gasto. Os valores "
        + "ficam guardados até o fim da sessão.\nAntes de um teste seu (Preparação), você pode "
        + "usar um dado guardado: o teste não é rolado, e o resultado do dado passa a ser o "
        + "valor guardado. O dado é gasto. Um 20 guardado conta como crítico.\nVocê também pode "
        + "usar um dado guardado antes do teste de um ser que você esteja vendo. Ele faz um "
        + "teste de Vontade contra a sua DT de Intelecto; se falhar, o teste dele não é rolado e "
        + "o resultado do dado passa a ser o valor guardado. O dado é gasto mesmo que ele passe.",
    [HabilidadeEnum.ANOMALIA]:
        "Seus fragmentos custam o dobro de Energia Máxima, e o Dom de cada um usa os números "
        + "do Módulo acima (o Módulo I usa os do Módulo Zero, sem a quebra de regra). O "
        + "fragmento continua sendo do seu Módulo para todo o resto (ver Fragmentos).",
    [HabilidadeEnum.COLAPSO]:
        "Usa a sua ação padrão. Escolha um ser em alcance médio e um tipo de dano. O alvo faz "
        + "um teste de Vigor contra a sua DT de Intelecto. Se falhar, recebe Fraqueza igual ao "
        + "seu Intelecto + 1 a esse tipo por 3 turnos.",
    [HabilidadeEnum.DESCARGA_ELETRICA]:
        "Usa a sua ação padrão. Um cone de 3 m. Quem estiver na área faz um teste de Destreza "
        + "contra a sua DT de Intelecto. Quem falhar recebe uma quantidade de D4 igual ao seu "
        + "Intelecto de dano Químico[Elétrico] e fica Eletrificado por 2 turnos. Quem passar não "
        + "sofre nada.",
    [HabilidadeEnum.PANE]:
        "Usa a sua ação padrão. Escolha um ser em alcance médio. Ele faz um teste de Vigor "
        + "contra a sua DT de Intelecto. Se falhar, fica Exposto e Lento por 2 turnos.",
    [HabilidadeEnum.ESTATICA]:
        "Usa a sua ação padrão. Escolha um ser em alcance médio. Ele faz um teste de Vontade "
        + "contra a sua DT de Intelecto. Se falhar, fica Atordoado por 2 turnos.",
    [HabilidadeEnum.TRANSFUSAO]:
        "Usa a sua ação de movimento. Toque um aliado adjacente. Você perde até Vigor × 2 + "
        + "Nível de Vida (você escolhe quanto), e ele recupera o dobro do que você perdeu. Você "
        + "não pode ficar com menos de 1 de Vida com esta habilidade.",
    [HabilidadeEnum.CONEXAO_BIZARRA]:
        "Usa a sua ação de movimento. Conecte-se a um aliado em alcance médio até o fim da "
        + "cena. Enquanto a conexão durar, metade do dano que ele receber (arredondado para "
        + "cima, depois das resistências dele) vai para você. Das suas resistências, só a "
        + "resistência a dano reduz essa metade. Se o dano for Mental, vale a sua resistência "
        + "Mental no lugar dela. As outras resistências a tipos não valem. A conexão acaba se um "
        + "dos dois chegar a 0 de Vida. Você pode desfazer a conexão a qualquer momento, como "
        + "ação livre. Uma conexão por vez.",
    [HabilidadeEnum.ENXERTO]:
        "Usa a sua ação de movimento. Toque um aliado adjacente: tire dele uma condição e "
        + "passe-a para você com metade da duração e metade dos acúmulos que faltavam, "
        + "arredondados para baixo. Se algum dos dois chegar a 0, a condição some. Uma condição "
        + "sem duração em turnos passa inteira. Inconsciente, Machucado e Sobrecarregado não "
        + "podem ser passados.\nSe o aliado estiver Morrendo, vocês trocam de lugar: ele sai da "
        + "condição com 1 de Vida, e você cai a 0 de Vida e fica Morrendo, na DT em que ele "
        + "estava. Com Enlouquecido é igual: ele sai com 1 de Vida, e você cai a 0 e fica "
        + "Enlouquecido, com a mesma DT.",
    [HabilidadeEnum.EXOESQUELETO]:
        "Usa a sua ação de movimento. Por 3 turnos, você tem resistência a Físico e Balístico "
        + "igual ao seu Vigor + 2. Quando o efeito acaba, você fica Cansado por 1 turno.",
    [HabilidadeEnum.FLUIDO_MEDICINAL]:
        "Ao usar um Item Medicinal, os dados de cura sobem um degrau. Se já forem D12, some o "
        + "seu Vigor ao resultado.",
    [HabilidadeEnum.MUTAVEL]:
        "No início de cada missão, escolha até 3 mutações, de qualquer um dos dois tipos:\n• "
        + "Mente: +1 dado nos testes de um atributo e −1 dado nos testes de outro.\n• Corpo: "
        + "resistência igual ao seu Vigor × 2 a um tipo de dano, e Fraqueza de mesmo valor a "
        + "outro tipo (exceto Físico e Balístico).\nUm atributo ou tipo de dano não pode receber "
        + "mais de uma mutação. As mutações duram a missão, não mudam as fórmulas de ficha e "
        + "podem ser trocadas a cada descanso longo.",
    [HabilidadeEnum.ADAPTAR_SE]:
        "Escolha uma condição do ambiente em que você está, como escuridão, fumaça, chuva ou "
        + "terreno difícil. Até o fim da cena, ela não afeta você.",
    [HabilidadeEnum.ATAQUE_CALCULADO]:
        "Se você Estudou o alvo (ver Ações) no seu turno anterior, soma ao teste de ataque o "
        + "atributo que o próprio teste usa (inclusive o atributo trocado por outra habilidade).",
    [HabilidadeEnum.ATAQUE_DUPLO]:
        "Uma vez por turno, depois de atacar, você faz um segundo ataque normal (não é um "
        + "ataque simples). Nele, você pode usar de novo as habilidades que usou no primeiro, "
        + "pagando o custo outra vez.",
    [HabilidadeEnum.CARREGAR_FERIDO]:
        "Ao se deslocar, leva junto um aliado adjacente Caído ou Morrendo, ou o corpo de um "
        + "agente, sem perder deslocamento, sem ocupar as mãos e sem contar o peso dele.",
    [HabilidadeEnum.COMBATER_COM_DUAS_ARMAS]:
        "Quando você obtém um crítico num ataque com um item Akimbo, escolha um: você faz um "
        + "ataque simples com o par contra o mesmo alvo; ou o alvo fica Exposto até o fim do seu "
        + "próximo turno.",
    [HabilidadeEnum.DESENGAJAR]:
        "Neste turno, o seu deslocamento não provoca reações de ataque, como o Golpe de "
        + "Oportunidade.",
    [HabilidadeEnum.ESFORCO_EXTRA]:
        "Uma vez por turno, antes de rolar um teste, você pode sacrificar Vida: recebe +1 no "
        + "resultado a cada 3 de Vida, até metade do seu Nível.",
    [HabilidadeEnum.EVASAO]:
        "Reduz o dano recebido em Destreza + Nível ÷ 2. Acumula com o Couro Grosso.",
    [HabilidadeEnum.FINTAR]:
        "Contra um ataque corpo a corpo (pelo alcance, com qualquer arma), o alvo não pode "
        + "Esquivar nem Bloquear. Se ele não tiver essas reações, fica Exposto contra esse "
        + "ataque.",
    [HabilidadeEnum.GOLPE_CRITICO]:
        "Aumenta a margem de crítico do teste em 1.",
    [HabilidadeEnum.GOLPE_DE_OPORTUNIDADE]:
        "Quando um inimigo sai do seu alcance corpo a corpo, ou realiza uma ação enquanto você "
        + "está mirando nele, você faz um ataque simples contra ele, e ele fica Vulnerável "
        + "contra esse ataque.",
    [HabilidadeEnum.GUARDA]:
        "Ao esquivar ou bloquear, soma +2 na reação escolhida contra esse ataque.",
    [HabilidadeEnum.INABALAVEL]:
        "Uma vez por cena, quando você receber uma condição, pode ignorá-la completamente.",
    [HabilidadeEnum.LABIA]:
        "Um NPC Neutro ou melhor faz um pequeno favor que não o coloque em risco, como abrir "
        + "uma porta, emprestar algo ou dar uma informação comum, sem teste.",
    [HabilidadeEnum.MAOS_RAPIDAS]:
        "Sacar ou guardar um item que não seja arma é uma ação livre.",
    [HabilidadeEnum.MIRA_RELAMPAGO]:
        "Troca a ação de mirar para ação de movimento.",
    [HabilidadeEnum.MIMADO]:
        "Rerola um dado à escolha antes de declarar seu valor. Pode ser usado várias vezes no "
        + "turno, inclusive no mesmo dado.",
    [HabilidadeEnum.PASSOS_FURTIVOS]:
        "Enquanto estiver furtivo, você se move com o deslocamento inteiro, sem a redução pela "
        + "metade.",
    [HabilidadeEnum.PRIMEIROS_SOCORROS]:
        "Ao usar um Item Medicinal, soma sua Medicina à cura. Acumula com o Competente.",
    [HabilidadeEnum.QUEIMA_ROUPA]:
        "Ao disparar adjacente ao alvo, recebe +1 dado de dano.",
    [HabilidadeEnum.REDE_DE_CONEXOES]:
        "Uma vez por missão, você pede ajuda a um conhecido que não está na cena (o Mestre "
        + "define quem). Ele faz um favor: abrigo, uma informação ou acesso a um lugar.",
    [HabilidadeEnum.REPOSICIONAR]:
        "Em qualquer momento do seu turno, inclusive depois de um ataque, você se move até "
        + "Destreza ÷ 2 metros, sem gastar ação.",
    [HabilidadeEnum.RESISTIR_A_DOR]:
        "Uma vez por cena, por Vigor turnos, você recebe resistência a todo dano igual ao seu "
        + "Vigor. Enquanto você estiver Machucado, a resistência dobra.",
    [HabilidadeEnum.SANGUE_FRIO]:
        "Quando você recebe uma condição mental, pode ignorá-la perdendo 2 + Nível de Vida.",
    [HabilidadeEnum.TOMAR_INICIATIVA]:
        "No seu primeiro turno do combate, você ganha uma ação padrão extra.",
    [HabilidadeEnum.ULTIMO_ESFORCO]:
        "Uma vez por missão, quando você entraria em Morrendo, faz um último turno completo "
        + "antes de cair. Depois, cai em Morrendo, e o primeiro teste de Morrendo tem −1 dado.",
};
