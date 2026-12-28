import { ItemEnum } from "../enums";

/**
 * Gerado por `npm run regras:textos-v5`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * tabelas de "Equipamentos". Fica fora quem não tem texto na tabela, como as armas.
 */
export const TEXTOS_ITENS: Readonly<Partial<Record<ItemEnum, string>>> = {
    [ItemEnum.GRANADA_DE_FRAGMENTACAO]:
        "A referência dos Explosivos.",
    [ItemEnum.GRANADA_DE_IMPACTO]:
        "−2 dados para o alvo reagir.",
    [ItemEnum.GRANADA_INCENDIARIA]:
        "Em Chamas (1D10 por acúmulo).",
    [ItemEnum.MOLOTOV]:
        "Em Chamas (1D8). A área dura 2 turnos e aplica 1 acúmulo por turno a quem estiver "
        + "nela.",
    [ItemEnum.GRANADA_DE_CONGELAMENTO]:
        "Imobilizado por 2 turnos (resiste com Força).",
    [ItemEnum.GRANADA_DE_FUMACA]:
        "Fumaça por 3 turnos (ver o fim deste tópico).",
    [ItemEnum.SUCATA_DE_EXPLOSIVOS]:
        "Peso 1. Material para montar 1 Explosivo (ver Montar Explosivo); é consumida mesmo se "
        + "a montagem falhar. Pode ser encontrada em campo (ver Encontrar Sucata).",
    [ItemEnum.QUEBRA_ATOMOS]:
        "Alcance médio, Células de Plasma. A Instável também é de fogo.",
    [ItemEnum.LANCA_CHAMAS]:
        "Alvo único, alcance curto, Propano. Em Chamas de fábrica (1D6 por acúmulo).",
    [ItemEnum.TORRETA]:
        "Dispara uma vez por turno, no turno do dono. O teste usa o atributo Pontaria e a "
        + "Proficiência dele, sem nenhum outro bônus. Braços Pesados não afeta o dano dela. "
        + "Condições da munição usam a DT de Intelecto do dono. Posicionar e recolher: ação "
        + "padrão cada.",
    [ItemEnum.MOTOSSERRA]:
        "Adjacente, Gasolina (aceita as modificações de Munição). Sangramento de fábrica (1D8 "
        + "por acúmulo).",
    [ItemEnum.BAZUCA]:
        "Raio 7 m. O Míssil segue as regras dos Explosivos e recebe as modificações deles, "
        + "compradas por míssil. A Bazuca aceita só Mira Laser, Mira Dot, Alcance e Tática. "
        + "Custa D$ 3.000.",
    [ItemEnum.POCHETE]:
        "Guarda até 4 itens de até 1 de peso cada, fora do inventário. Pode ser usada junto da "
        + "mochila. Só aceita a modificação Bolso Tático.",
    [ItemEnum.MOCHILA_PEQUENA]:
        "+3 de inventário",
    [ItemEnum.MOCHILA_MEDIANA]:
        "+6 de inventário",
    [ItemEnum.MOCHILA_CARGUEIRA]:
        "+12 de inventário",
    [ItemEnum.REFEICAO]:
        "No descanso: +1× na Energia e +1× na Vida, onde o descanso recupera (ver Descanso). "
        + "Cada agente come uma refeição, de qualquer tipo, a cada descanso.",
    [ItemEnum.RACAO_ENERGETICA]:
        "No descanso: +2× na Energia. Cada agente come uma refeição, de qualquer tipo, a cada "
        + "descanso.",
    [ItemEnum.REFEICAO_PROTEICA]:
        "No descanso: +2× na Vida. Num descanso que não recupera Vida (curto), dá 1× de Vida, "
        + "salvo se ele for insalubre ou interrompido. Cada agente come uma refeição, de "
        + "qualquer tipo, a cada descanso.",
    [ItemEnum.REFEICAO_COMPLETA]:
        "No descanso médio ou longo: +2× na Energia e +2× na Vida. Cada agente come uma "
        + "refeição, de qualquer tipo, a cada descanso.",
    [ItemEnum.ENERGETICO_SIMPLES]:
        "Usa a sua ação de movimento. Recupera 2 + Nível de Energia. Os três Energéticos "
        + "dividem um limite de 3 usos por dia.",
    [ItemEnum.ENERGETICO_REFORCADO]:
        "Usa a sua ação de movimento. Recupera 2 × (2 + Nível) de Energia. Os três Energéticos "
        + "dividem um limite de 3 usos por dia.",
    [ItemEnum.ENERGETICO_CONCENTRADO]:
        "Usa a sua ação padrão. Recupera 3 × (2 + Nível) de Energia. Os três Energéticos "
        + "dividem um limite de 3 usos por dia.",
    [ItemEnum.PILULA_DE_ADRENALINA]:
        "Ação livre. Recupera 2 × (2 + Nível) de Energia. No fim do seu próximo turno, você "
        + "fica Cansado por 2 turnos. Conta no limite de 3 Energéticos por dia.",
    [ItemEnum.ADESIVO_DE_LIBERACAO_LENTA]:
        "Usa a sua ação padrão. Recupera 2 + Nível de Energia no início de cada um dos seus "
        + "próximos 4 turnos. Só um adesivo ativo por vez. Conta no limite de 3 Energéticos por "
        + "dia.",
    [ItemEnum.CARGA_VITAL]:
        "Usa a sua ação de movimento. Por 1D4 + 1 turnos, o seu limite de gasto sobe em 2 + "
        + "Nível ÷ 2. Ao final, você sofre −1 dado em Destreza e Força até o fim da cena "
        + "seguinte. Uma vez por cena.",
    [ItemEnum.CONFORTO_PESSOAL]:
        "Cigarro, chiclete, café, uma foto. Usa a sua ação de movimento. +1 dado no próximo "
        + "teste de Vontade nesta cena. Se o item for o Hábito da sua Cicatriz, conta como o "
        + "hábito atendido no dia. Uma vez por cena.",
    [ItemEnum.TANQUE_DE_OXIGENIO]:
        "Abastece a Máscara de Respiração por 1 hora de uso. Acoplar é ação de movimento.",
    [ItemEnum.SINALIZADOR]:
        "Acende na mão ou é arremessado até alcance curto. Por 1D4 + 1 turnos, ilumina o "
        + "alcance curto ao redor (Escuridão vira Breu) e é visto a até 1 km em área aberta. "
        + "Tudo que estiver perto nota.",
    [ItemEnum.ALGEMAS]:
        "Contra um ser Agarrado, Imobilizado, Inconsciente ou que se renda, de porte Médio ou "
        + "menor. O algemado não ataca com as mãos nem usa itens ou armas; ainda se desloca e "
        + "reage. Para se soltar: ação completa e Força DT 20, ou Destreza DT 10 com um "
        + "Lockpick. A chave abre.",
    [ItemEnum.CONTINGENCIA_VIVA]:
        "Como as Algemas, em seres de porte até Grande. Para se soltar, o ser precisa passar "
        + "em 2 testes de Força contra a DT de Intelecto de quem prendeu + 5, um por turno, cada "
        + "um com uma ação completa. Feita para anomalias.",
    [ItemEnum.CORDA_COM_GANCHO]:
        "Prende até 20 m acima ou abaixo. Presa, qualquer um sobe ou desce por ela sem teste, "
        + "com metade do deslocamento.",
    [ItemEnum.DISPOSITIVO_DE_DISTRACAO]:
        "Posicionado ou arremessado até alcance curto; toca na hora ou depois de até 1 minuto. "
        + "Seres em alcance médio dele testam Intelecto contra a sua DT de Social. Quem falha "
        + "usa o próximo movimento para ir na direção do som e sofre −2 dados em Sentidos para "
        + "perceber outra coisa até o fim do próximo turno dele. Uma vez por cena.",
    [ItemEnum.EQUIPAMENTO_DE_DESCANSO]:
        "Kit compacto para descansar bem em qualquer lugar, do mato a um quarto de hotel: "
        + "manta, travesseiro inflável, tampões de ouvido, máscara de dormir e aquecedor "
        + "portátil. +1× na recuperação de quem descansa com ele (ver Descanso). Vale só para o "
        + "dono.",
    [ItemEnum.KIT_DE_REPARO]:
        "Permite consertar equipamentos em campo (ver Uso, Durabilidade e Reparo)",
    [ItemEnum.LOCKPICK]:
        "Usa uma ação completa. Teste de Destreza ou Intelecto, à sua escolha. DT pela "
        + "fechadura: Simples 10, Boa 20, Alta segurança 30. 3 usos; falhar gasta um uso. Sem "
        + "lockpick, uma fechadura só se abre quebrando.",
    [ItemEnum.SENSOR_DE_MOVIMENTO]:
        "Posicionado num ponto. Quando um ser se move em alcance curto dele, avisa no seu "
        + "Ponto de Comunicação ou Rádio. Um ser furtivo só passa sem disparar se o último teste "
        + "de Destreza dele for 20 ou mais.",
    [ItemEnum.TRAVA_DE_PORTA]:
        "Trava uma porta. Para passar, um ser precisa de uma ação completa e Força DT 25, ou "
        + "quebrar a trava. Recuperável.",
    [ItemEnum.BANDOLEIRA]:
        "Permite sacar armas como ação livre",
    [ItemEnum.BINOCULOS]:
        "Enquanto olha por eles, a sua visão vai até alcance longínquo (ou um nível além, se "
        + "já for) e você recebe +1 dado em Sentidos para notar detalhes a partir do alcance "
        + "médio. Enquanto usa, não percebe nada em alcance curto pela visão.",
    [ItemEnum.KIT_DE_TRANSMISSAO_DE_RADIO]:
        "Estação montada com uma ação completa. Fala com a Fundação onde o celular não tem "
        + "sinal (subsolo, área isolada, interferência anômala). Só voz: sem fotos nem arquivos, "
        + "o agente descreve o que vê. Também liga os Rádios do esquadrão a ela.",
    [ItemEnum.LANTERNA]:
        "Reduz a condição de Escuridão para Breu em até alcance curto: nesse alcance, a sua "
        + "visão volta, com um nível a menos (ver Área de Percepção). Com a lanterna acesa, você "
        + "não pode estar furtivo. Acender ou apagar é ação livre.",
    [ItemEnum.LANTERNA_TATICA]:
        "Reduz a condição de Escuridão para Breu em até alcance médio: nesse alcance, a sua "
        + "visão volta, com um nível a menos (ver Área de Percepção). Com a lanterna acesa, você "
        + "não pode estar furtivo. Acender ou apagar é ação livre. Ofuscar: usa a sua ação "
        + "padrão. Um ser com olhos em alcance curto testa Vigor contra a sua DT de personagem; "
        + "se falhar, fica Cego por 1 turno (2 turnos se estava na Escuridão ou no Breu). Uma "
        + "vez por cena por ser.",
    [ItemEnum.MASCARA_DE_RESPIRACAO]:
        "Filtro: +1 dado em Vigor contra efeitos inalados (gás, fumaça tóxica, esporos). Com "
        + "um Tanque de Oxigênio acoplado: imune a efeitos inalados e respira sem ar (submerso, "
        + "ar rarefeito, sem oxigênio).",
    [ItemEnum.MEDIDOR_DE_CAMPO]:
        "Detecta atividade anômala em alcance médio: o Mestre diz a direção e se é fraca ou "
        + "forte. +1 dado em testes de investigação para localizar a fonte. Nem toda anomalia "
        + "aparece no medidor.",
    [ItemEnum.OCULOS_DE_VISAO_NOTURNA]:
        "Remove a penalidade de Escuridão em até alcance médio: nesse alcance, a sua visão "
        + "funciona normalmente. Não atravessa fumaça.",
    [ItemEnum.OCULOS_DE_VISAO_TERMICA]:
        "Até alcance médio, vê a forma e a posição de seres quentes através de paredes, fumaça "
        + "e Escuridão. Não mostra detalhes nem seres frios.",
    [ItemEnum.PONTO_DE_COMUNICACAO]:
        "Fala com outros Pontos até 500 m, de mãos livres.",
    [ItemEnum.RADIO_COMUNICADOR]:
        "Fala com outros Rádios até 5 km, sem depender de sinal de celular. É a comunicação do "
        + "esquadrão onde o Ponto não alcança. Ocupa a mão enquanto fala.",
    [ItemEnum.ANCORA_MNEMONICA]:
        "Um objeto pessoal tratado pela Fundação. Enquanto segura, +2 na reação Resistir.",
    [ItemEnum.FONES_DE_RUIDO_BRANCO]:
        "Enquanto usa, resistência Mental 2. Não contam no limite de um equipamento com "
        + "resistência. Você fica Surdo.",
    [ItemEnum.ESTOJO_DE_CONTENCAO]:
        "Guarda um fragmento. Com ele dentro, o conjunto pesa 1 e o fragmento fica inerte: não "
        + "reduz a Energia Máxima e não pode despertar. Tirar ou guardar é uma ação de "
        + "movimento. Se o Estojo ficar Quebrado, o fragmento sai da contenção na hora.",
    [ItemEnum.BANDAGEM]:
        "Recupera 2D6 de Vida.",
    [ItemEnum.SPRAY_MEDICINAL]:
        "Ação de movimento. Recupera 1D12 de Vida.",
    [ItemEnum.GEL_CICATRIZANTE]:
        "Recupera 3D6 de Vida.",
    [ItemEnum.POMADA_MEDICA]:
        "Recupera 3D8 + Medicina de Vida. (Medicina DT 10)",
    [ItemEnum.KIT_MEDICO]:
        "Recupera 4D10 + Medicina × 2 de Vida. Concede +1 dado e +3 no teste para tirar alguém "
        + "de Morrendo. (Medicina DT 15)",
    [ItemEnum.REANIMADOR]:
        "Recupera 6D10 + Medicina × 2 de Vida. Concede +1 dado e +5 no teste para tirar alguém "
        + "de Morrendo. (Medicina DT 20)",
    [ItemEnum.MALHA_REGENERATIVA]:
        "Recupera 8D10 + Medicina × 2 de Vida. Concede +2 dados e +10 no teste para tirar "
        + "alguém de Morrendo. (Medicina DT 25)",
    [ItemEnum.UNIDADE_MEDICA_PORTATIL]:
        "Recupera 8D12 + Medicina × 3 de Vida. Concede +2 dados e +15 no teste para tirar "
        + "alguém de Morrendo. (Medicina DT 30)",
    [ItemEnum.ADRENALINA]:
        "Sobe o dano corpo a corpo um degrau por 1D6 turnos e acorda quem está Inconsciente, "
        + "inclusive em Morrendo (a pessoa continua Morrendo). Ao fim da duração, fica Cansado "
        + "por 1 turno. (Medicina DT 10)",
    [ItemEnum.AMPOLA_DE_ESTIMULO_NEUROLOGICO]:
        "Suprime um Medo ou um Trauma inteiro (dados e corte no limite) por 3 cenas. Suprimir "
        + "não remove.",
    [ItemEnum.ANALGESICO]:
        "Suprime o −1 dado ou o −3 de uma lesão Leve ou Grave por 1D6 + 1 turnos. Pode ser "
        + "usado em si mesmo. Suprimir não remove. (Medicina DT 10)",
    [ItemEnum.ANESTESIA]:
        "Durante 1D4 + 1 turnos, ignora o dano recebido. Ao fim, recebe todo o dano de uma "
        + "vez: pode causar Machucado e levar a Morrendo, mas não causa lesões. Não pode ser "
        + "usada em quem está Morrendo. (Medicina DT 10)",
    [ItemEnum.CALMANTE]:
        "Suprime um Medo inteiro (dados e corte no limite) até o fim da cena. Suprimir não "
        + "remove.",
    [ItemEnum.COMPRESSOR_DE_FERIDA]:
        "Usando um teste de Medicina DT 15, remove a condição Sangramento.",
    [ItemEnum.DESFIBRILADOR]:
        "Reduz a DT de um teste de Morrendo em 1D6 × 5. Após isso, realiza um teste de "
        + "Intelecto DT 10 + 5 por uso desde o último descanso; se falhar, o Desfibrilador "
        + "quebra. (Medicina DT 10)",
    [ItemEnum.ESTABILIZADOR_DE_LESAO]:
        "Suprime uma lesão inteira até o fim da cena, inclusive a Perda de uma Mortal; os −2 "
        + "pontos continuam. Não pode ser usado em si mesmo. Suprimir não remove. (Medicina DT "
        + "15)",
    [ItemEnum.ESTERILIZANTE_MEDICINAL]:
        "Usado na mesma ação de um item de cura e gasto com ele: os dados de cura sobem um "
        + "degrau, e acumula com outros aumentos de degrau. Se os dados já forem D12, soma a "
        + "Medicina de quem usa à cura. (Medicina DT 10)",
    [ItemEnum.ESTIMULANTE_POTENTE]:
        "Durante 1D8 turnos, dá resistência a dano igual a 5 + Nível ÷ 2, somada por fora do "
        + "limite de Proteções. Ao final, fica Cansado por 2 turnos. (Medicina DT 10)",
    [ItemEnum.INALADOR_MEDICINAL]:
        "Suprime o −1 dado de um Medo por 3 turnos; o corte no limite continua. Suprimir não "
        + "remove.",
    [ItemEnum.KIT_DE_TRATAMENTO]:
        "Usando um teste de Medicina DT 15, remove a condição Envenenado.",
    [ItemEnum.MORFINA]:
        "Em quem está Morrendo: durante 1D4 turnos, não faz o teste do turno nem o teste extra "
        + "por dano, e a DT não sobe. Ao fim, os testes voltam de onde pararam. (Medicina DT 10)",
    [ItemEnum.SUPRESSOR_COGNITIVO]:
        "Dá resistência Mental igual a Vontade − 1 por 1D8 turnos. (Medicina DT 10)",
    [ItemEnum.SOLUCAO_ENERGIZANTE]:
        "Dá resistência a dano igual a Vigor − 1 por 1D8 turnos, somada por fora do limite de "
        + "Proteções. (Medicina DT 10)",
};
