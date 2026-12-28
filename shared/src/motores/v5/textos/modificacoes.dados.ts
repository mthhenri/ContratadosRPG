import { CategoriaItemEnum, ModificacaoEnum } from "../enums";

/**
 * Gerado por `npm run regras:textos-v5`. Não edite: mude o livro e gere de novo.
 *
 * A mesma modificação pode dizer outra coisa em outra categoria.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — as listas de cada categoria de "Equipamentos".
 */
export const TEXTOS_MODIFICACOES: Readonly<Partial<Record<
    CategoriaItemEnum, Readonly<Partial<Record<ModificacaoEnum, string>>>
>>> = {
    [CategoriaItemEnum.CORPO_A_CORPO]: {
        [ModificacaoEnum.PESADA]:
            "Sobe o dado da arma: um degrau com 2, dois com 3, até D12. +0,5 de peso por "
            + "empilhamento.",
        [ModificacaoEnum.REFORCADA]:
            "+1 dado da base por empilhamento. Mediana: +1D6.",
        [ModificacaoEnum.LETAL]:
            "+metade do valor máximo da base, do tipo da arma, por empilhamento. Mediana: +6.",
        [ModificacaoEnum.PLASMA]:
            "Plasma · Explosiva · Ácida · Criogênica · Galvânica: Troca de tipo para "
            + "Químico[Fogo], Explosão, Químico[Ácido], Químico[Frio] ou Químico[Elétrico] (ver "
            + "Troca de Tipo).",
        [ModificacaoEnum.EXPLOSIVA]:
            "Plasma · Explosiva · Ácida · Criogênica · Galvânica: Troca de tipo para "
            + "Químico[Fogo], Explosão, Químico[Ácido], Químico[Frio] ou Químico[Elétrico] (ver "
            + "Troca de Tipo).",
        [ModificacaoEnum.ACIDA]:
            "Plasma · Explosiva · Ácida · Criogênica · Galvânica: Troca de tipo para "
            + "Químico[Fogo], Explosão, Químico[Ácido], Químico[Frio] ou Químico[Elétrico] (ver "
            + "Troca de Tipo).",
        [ModificacaoEnum.CRIOGENICA]:
            "Plasma · Explosiva · Ácida · Criogênica · Galvânica: Troca de tipo para "
            + "Químico[Fogo], Explosão, Químico[Ácido], Químico[Frio] ou Químico[Elétrico] (ver "
            + "Troca de Tipo).",
        [ModificacaoEnum.GALVANICA]:
            "Plasma · Explosiva · Ácida · Criogênica · Galvânica: Troca de tipo para "
            + "Químico[Fogo], Explosão, Químico[Ácido], Químico[Frio] ou Químico[Elétrico] (ver "
            + "Troca de Tipo).",
        [ModificacaoEnum.SANGRAMENTO]:
            "Sangramento · Venenosa · Fervente · Cáustica: Aplicam Sangramento, Envenenado, Em "
            + "Chamas e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.VENENOSA]:
            "Sangramento · Venenosa · Fervente · Cáustica: Aplicam Sangramento, Envenenado, Em "
            + "Chamas e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.FERVENTE]:
            "Sangramento · Venenosa · Fervente · Cáustica: Aplicam Sangramento, Envenenado, Em "
            + "Chamas e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.CAUSTICA]:
            "Sangramento · Venenosa · Fervente · Cáustica: Aplicam Sangramento, Envenenado, Em "
            + "Chamas e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.ATORDOANTE]:
            "Atordoante · Eletrificada: Aplicam Atordoado ou Eletrificado por 1 turno.",
        [ModificacaoEnum.ELETRIFICADA]:
            "Atordoante · Eletrificada: Aplicam Atordoado ou Eletrificado por 1 turno.",
        [ModificacaoEnum.AKIMBO]:
            "Leve e Mediana. Ver Akimbo.",
        [ModificacaoEnum.BALANCEADA]:
            "+1 dado no teste de ataque.",
        [ModificacaoEnum.EMPUNHADURA_SOFISTICADA]:
            "+2 no teste de ataque por empilhamento (+2, +4, +6).",
        [ModificacaoEnum.LACERANTE]:
            "Ignora resistência igual à metade do valor máximo da base por empilhamento, só no "
            + "golpe (não no dano por turno das condições). Mediana 6; Grande 8; Pesada 10.",
        [ModificacaoEnum.TATICA]:
            "Permite sacar a arma como ação livre. Com ela empunhada ou guardada, +1 dado (1D6) na "
            + "Iniciativa.",
        [ModificacaoEnum.VELOZ]:
            "A compra troca o teste (Luta → DES) e o atributo do dano para DES, e o dado da arma "
            + "desce um degrau; numa arma de D3, perde 1 dado (Leve: 2D3 → 1D3 + DES). O 2º "
            + "empilhamento devolve o degrau. As outras modificações continuam olhando a base "
            + "original.",
        [ModificacaoEnum.FURTIVA]:
            "Compra: −1 de peso (mínimo 1), sem somar o peso da modificação, e a arma fica oculta: "
            + "para notá-la numa revista ou num olhar atento, é preciso passar em Sentidos contra a "
            + "sua DT de Destreza. 2º empilhamento: abate silencioso: se um ataque furtivo com a "
            + "arma deixa o alvo com 0 de Vida, você continua furtivo.",
    },
    [CategoriaItemEnum.EXPLOSIVO]: {
        [ModificacaoEnum.POTENTE]:
            "+1 dado da base por empilhamento. Fragmentação: +1D12.",
        [ModificacaoEnum.DETONANTE]:
            "+metade do valor máximo da base, do tipo do Explosivo, por empilhamento. "
            + "Fragmentação: +18.",
        [ModificacaoEnum.ESTILHACOS]:
            "Troca de tipo para Físico[Perfuração].",
        [ModificacaoEnum.ATORDOAMENTO]:
            "Aplica Atordoado por 1 turno. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.CAUSTICA]:
            "Aplica Corroído: 1 dado da base de Químico[Ácido] e −1 de resistência a Explosão por "
            + "acúmulo.",
        [ModificacaoEnum.ADESIVA]:
            "−1 dado no teste de reação do alvo por empilhamento.",
        [ModificacaoEnum.AERODINAMICA]:
            "+1 nível de alcance. Os empilhamentos extras dão +2 no teste e não aumentam o alcance.",
        [ModificacaoEnum.ESTABILIZADA]:
            "+1 m de raio por empilhamento.",
        [ModificacaoEnum.PERSISTENTE]:
            "+1 turno na duração da área, por empilhamento. Não mexe na duração das condições.",
        [ModificacaoEnum.POSICIONAVEL]:
            "Instala o Explosivo num local e detona à distância (30 m). Perceber: Sentidos contra "
            + "a DT de Intelecto, DT +0 na compra, +2 no 2º e +5 no 3º empilhamento. Cada "
            + "empilhamento extra soma +5 m de alcance.",
    },
    [CategoriaItemEnum.ARMA_DE_FOGO]: {
        [ModificacaoEnum.POTENCIA]:
            "Sobe o dado da arma: um degrau com 2 empilhamentos, dois com 3, até D12. Pistola: D6 "
            + "→ D8 → D10.",
        [ModificacaoEnum.CALIBRE]:
            "+1 dado da base por empilhamento. Pistola: +1D6.",
        [ModificacaoEnum.PLASMA]:
            "Plasma · Explosiva · Ácida · Estilhaços: Troca de tipo (ver Troca de Tipo). Usam a "
            + "munição normal da arma.",
        [ModificacaoEnum.EXPLOSIVA]:
            "Plasma · Explosiva · Ácida · Estilhaços: Troca de tipo (ver Troca de Tipo). Usam a "
            + "munição normal da arma.",
        [ModificacaoEnum.ACIDA]:
            "Plasma · Explosiva · Ácida · Estilhaços: Troca de tipo (ver Troca de Tipo). Usam a "
            + "munição normal da arma.",
        [ModificacaoEnum.ESTILHACOS]:
            "Plasma · Explosiva · Ácida · Estilhaços: Troca de tipo (ver Troca de Tipo). Usam a "
            + "munição normal da arma.",
        [ModificacaoEnum.AKIMBO]:
            "Pistola e Submetralhadora. Ver Akimbo.",
        [ModificacaoEnum.MIRA_LASER]:
            "+1 dado no teste de ataque.",
        [ModificacaoEnum.MIRA_DOT]:
            "+2 no teste de ataque por empilhamento (+2, +4, +6).",
        [ModificacaoEnum.ALCANCE]:
            "+1 nível de alcance. Só a partir do Veterano.",
        [ModificacaoEnum.TATICA]:
            "Permite sacar a arma como ação livre. Com ela empunhada ou guardada, +1 dado (1D6) na "
            + "Iniciativa.",
        [ModificacaoEnum.SILENCIADA]:
            "Quando você tenta voltar ao furtivo depois de atacar com esta arma, o alvo não recebe "
            + "+2 dados no teste de Sentidos.",
        [ModificacaoEnum.FURTIVA]:
            "Compra: −1 de peso (mínimo 1), sem somar o peso da modificação, e a arma fica oculta: "
            + "para notá-la numa revista ou num olhar atento, é preciso passar em Sentidos contra a "
            + "sua DT de Destreza. 2º empilhamento: abate silencioso: se um ataque furtivo com a "
            + "arma deixa o alvo com 0 de Vida, você continua furtivo. Numa Arma de Fogo, o abate "
            + "silencioso só vale se ela também for Silenciada.",
    },
    [CategoriaItemEnum.MUNICAO]: {
        [ModificacaoEnum.INSTAVEL]:
            "+o valor máximo da base, do tipo da arma, por empilhamento. Pistola: +6. Ao errar, "
            + "10% de chance de perder uma cena da munição. Não combina com a Pólvora Densa.",
        [ModificacaoEnum.POLVORA_DENSA]:
            "+metade do valor máximo da base, do tipo da arma, por empilhamento, sem risco. "
            + "Pistola: +3. Não combina com a Instável.",
        [ModificacaoEnum.MUNICAO_EXTRA]:
            "+1 cena com 2 empilhamentos; +2 cenas com 3.",
        [ModificacaoEnum.INCENDIARIA]:
            "Incendiária · Ponta Oca · Tóxica · Cáustica: Aplicam Em Chamas, Sangramento, "
            + "Envenenado e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.PONTA_OCA]:
            "Incendiária · Ponta Oca · Tóxica · Cáustica: Aplicam Em Chamas, Sangramento, "
            + "Envenenado e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.TOXICA]:
            "Incendiária · Ponta Oca · Tóxica · Cáustica: Aplicam Em Chamas, Sangramento, "
            + "Envenenado e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.CAUSTICA]:
            "Incendiária · Ponta Oca · Tóxica · Cáustica: Aplicam Em Chamas, Sangramento, "
            + "Envenenado e Corroído. DT +0 na compra, +2 no 2º e +5 no 3º empilhamento.",
        [ModificacaoEnum.ATORDOANTE]:
            "Atordoante · Eletrificada · Congelante: Aplicam Atordoado, Eletrificado ou Enrijecido "
            + "por 1 turno.",
        [ModificacaoEnum.ELETRIFICADA]:
            "Atordoante · Eletrificada · Congelante: Aplicam Atordoado, Eletrificado ou Enrijecido "
            + "por 1 turno.",
        [ModificacaoEnum.CONGELANTE]:
            "Atordoante · Eletrificada · Congelante: Aplicam Atordoado, Eletrificado ou Enrijecido "
            + "por 1 turno.",
        [ModificacaoEnum.SUPRESSORA]:
            "No crítico, −1 dado no próximo teste de ataque do alvo. O 3º empilhamento vale em "
            + "todo acerto: se o alvo falhar contra a DT de Intelecto, recebe −1 dado e −3 em todos "
            + "os testes dele por 1 turno.",
        [ModificacaoEnum.SELANTE]:
            "Por 1 turno, bloqueia a Vida que o alvo recupera sozinho, como a Regeneração Natural "
            + "das criaturas. Itens Medicinais e cura de aliados funcionam. Empilhamento extra dá +1 "
            + "turno de bloqueio.",
        [ModificacaoEnum.PERFURANTE]:
            "Ignora resistência igual à metade do valor máximo da base por empilhamento, só no "
            + "golpe (não no dano por turno das condições). Pistola 3; Fuzil 4; Rifle 5; "
            + "Metralhadora 6.",
    },
    [CategoriaItemEnum.PROTECAO]: {
        [ModificacaoEnum.BLINDADA]:
            "+3 em cada resistência da base do item; +6 com o 3º empilhamento. +0,5 de peso por "
            + "empilhamento.",
        [ModificacaoEnum.REVESTIDA]:
            "+1 em cada resistência da base do item por empilhamento. Não se combina com a "
            + "Blindada.",
        [ModificacaoEnum.HAZMAT]:
            "+2 de resistência a Químico por empilhamento.",
        [ModificacaoEnum.ANTIBOMBAS]:
            "+2 de resistência a Explosão por empilhamento.",
        [ModificacaoEnum.AJUSTADA]:
            "+1 de Defesa; +2 com o 3º empilhamento. Soma com a do escudo.",
        [ModificacaoEnum.REVESTIMENTO_COGNITIVO]:
            "+2 de resistência Mental por empilhamento.",
        [ModificacaoEnum.SINTONIZADOR_NEURAL]:
            "+1 na reação Resistir; +2 com o 2º empilhamento.",
        [ModificacaoEnum.CAMUFLADA]:
            "−1 de peso e −1 em cada resistência do item por empilhamento (mínimo 1 de peso).",
    },
    [CategoriaItemEnum.ESCUDO]: {
        [ModificacaoEnum.AKIMBO]:
            "Escudo Leve e Médio. Dobra a resistência da base (Leve 2; Médio 4). O peso dobra "
            + "(Leve 2; Médio 4) e as demais modificações custam +50%. Não aumenta o dano: o par "
            + "Combativo bate uma vez, como um escudo só. Ver Akimbo.",
        [ModificacaoEnum.BLINDADA]:
            "+3 em cada resistência da base do escudo; +6 com o 3º empilhamento. +0,5 de peso por "
            + "empilhamento.",
        [ModificacaoEnum.REVESTIDA]:
            "+1 em cada resistência da base do escudo por empilhamento. Não se combina com a "
            + "Blindada.",
        [ModificacaoEnum.ANTIBOMBAS]:
            "+2 de resistência a Explosão por empilhamento.",
        [ModificacaoEnum.ISOLANTE]:
            "+2 de resistência a Químico por empilhamento.",
        [ModificacaoEnum.DISFARCADA]:
            "−1 de peso e −1 em cada resistência do escudo por empilhamento (mínimo 1 de peso). Um "
            + "escudo mais leve e mais fácil de passar despercebido.",
        [ModificacaoEnum.AJUSTADA]:
            "+1 de Defesa. Soma com a da proteção do Corpo.",
        [ModificacaoEnum.COMBATIVO]:
            "O golpe do escudo passa a causar a base + FOR, e o escudo recebe as modificações de "
            + "Corpo a Corpo, que usam a base dele e valem também no arremesso. Se o golpe já causa "
            + "a base + FOR, o dano não muda. Durante o próprio ataque, o escudo não protege.",
        [ModificacaoEnum.ARREMESSO]:
            "Com a compra, o arremesso passa a causar a base + FOR; se já causa, o dano não muda. "
            + "O 2º empilhamento faz o escudo voltar à mão após o arremesso. Convive com o Combativo.",
        [ModificacaoEnum.ESPINHOS]:
            "1D4 Físico[Perfuração] por empilhamento, sem somar atributo. Dispara a cada ataque "
            + "corpo a corpo recebido; não contra ataques à distância. Com Espinhos em mais de um "
            + "item, só o de maior empilhamento dispara.",
    },
    [CategoriaItemEnum.EXOTICO]: {
        [ModificacaoEnum.FAZ_PARTE]:
            "Libera, na arma exótica, as modificações da categoria de referência. Trava só a arma; "
            + "a munição recebe as modificações de Munição normalmente. Não se aplica à Bazuca.",
    },
    [CategoriaItemEnum.ARMAZENAMENTO]: {
        [ModificacaoEnum.COMPARTIMENTOS_EXTRAS]:
            "+2 de inventário por empilhamento.",
        [ModificacaoEnum.CAMADAS_EXTRAS]:
            "+1 de resistência Física e Balística por empilhamento. Conta como o seu Equipamento "
            + "na resistência total.",
        [ModificacaoEnum.BOLSO_TATICO]:
            "Escolhe uma arma ou um item: o escolhido é sacado como ação livre.",
        [ModificacaoEnum.COMPARTIMENTO_MEDICO]:
            "Escolhe um Item Medicinal de peso 1 ou mais. Nesta mochila, cada unidade dele pesa "
            + "metade (mínimo de 0,5).",
        [ModificacaoEnum.COMPARTIMENTO_OPERACIONAL]:
            "Escolhe um Item Operacional de peso 1 ou mais. Nesta mochila, cada unidade dele pesa "
            + "metade (mínimo de 0,5).",
    },
};
