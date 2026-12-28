import { MaestriaEnum } from "../enums";

/**
 * Gerado por `npm run regras:textos-v5`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * "Maestrias".
 */
export const TEXTOS_MAESTRIAS: Readonly<Record<MaestriaEnum, string>> = {
    [MaestriaEnum.LIGEIRO]:
        "Você tem uma ação de movimento a mais em cada um dos seus turnos.",
    [MaestriaEnum.REFLEXO]:
        "Quando você Esquiva e o ataque acerta por menos de 5, você sofre só metade do dano, "
        + "calculada antes das resistências.",
    [MaestriaEnum.MAOS_VELOZES]:
        "Usar um Item Medicinal ou Operacional que gastaria a sua ação padrão gasta a de "
        + "movimento. Sacar, guardar e pegar itens ou armas é ação livre. Não soma com outro "
        + "efeito que mude a ação do item.",
    [MaestriaEnum.PESO_DO_CORPO]:
        "Seus ataques corpo a corpo somam o dano do seu Corpo (soco).",
    [MaestriaEnum.MAO_PESADA]:
        "Você usa armas Corpo a Corpo de Duas Mãos com uma mão só. Elas continuam sem aceitar "
        + "Akimbo.",
    [MaestriaEnum.QUEBRA_GUARDA]:
        "Seus ataques corpo a corpo não podem ser Bloqueados. Se o alvo não tiver reações, ele "
        + "fica Exposto contra esse ataque.",
    [MaestriaEnum.PONTO_FRACO]:
        "No início do seu turno, escolha um ser que você enxergue. Até o início do seu próximo "
        + "turno, os ataques seus e dos seus aliados contra ele causam mais dano, igual à metade "
        + "do seu Intelecto.",
    [MaestriaEnum.DOSE_CERTA]:
        "As condições de dano que você causa com equipamento (Sangramento, Em Chamas, "
        + "Envenenado e Corroído) entram sem teste e duram 1 turno a mais.",
    [MaestriaEnum.CALCULO_PERFEITO]:
        "Uma vez por rodada, quando você ou um aliado que você enxergue falha num teste por "
        + "até 3, o teste passa. Fora de combate, uma vez por cena.",
    [MaestriaEnum.INSISTENCIA]:
        "Uma vez por turno, ao errar um ataque corpo a corpo, você rola o ataque de novo com "
        + "−1 dado e fica com o segundo resultado.",
    [MaestriaEnum.APARAR]:
        "Contra ataques corpo a corpo, você pode reagir com Defesa + Luta.",
    [MaestriaEnum.MARCACAO_CERRADA]:
        "Quando você acerta um inimigo em corpo a corpo, ele tem −1 dado nos ataques contra "
        + "qualquer um que não seja você, até o início do seu próximo turno.",
    [MaestriaEnum.MAOS_FIRMES]:
        "Você nunca falha ao usar um Item Medicinal, e a margem de crítico desses testes "
        + "aumenta em 1.",
    [MaestriaEnum.CURATIVO_REFORCADO]:
        "Quando você cura um aliado com um Item Medicinal, ele também ganha resistência a dano "
        + "igual à sua Medicina até o início do seu próximo turno.",
    [MaestriaEnum.NADA_SE_PERDE]:
        "O primeiro Item Medicinal que você usa em cada cena não é gasto.",
    [MaestriaEnum.OLHO_FIXO]:
        "Seus ataques à distância são sempre feitos com o alvo na mira, sem gastar ação, e não "
        + "sofrem −1 dado por passar um nível do alcance da arma.",
    [MaestriaEnum.TIRO_LIMPO]:
        "Seus ataques à distância ignoram resistência igual à sua Pontaria.",
    [MaestriaEnum.FOGO_DE_COBERTURA]:
        "Quando você ataca à distância, acertando ou não, escolha um aliado que você enxergue: "
        + "ele tem +2 de Defesa até o início do seu próximo turno.",
    [MaestriaEnum.SEXTO_SENTIDO]:
        "Você nunca fica Vulnerável por ataque surpresa ou furtivo.",
    [MaestriaEnum.ANTECIPAR]:
        "Uma vez por rodada, antes de um ataque contra você ou contra um aliado que você "
        + "enxergue ser rolado, você pode dar −1 dado a ele.",
    [MaestriaEnum.VER_SEM_OLHOS]:
        "Em até alcance curto, Breu e Surdo não afetam você, e Escuridão e Cego contam como "
        + "Breu.",
    [MaestriaEnum.PALAVRA_CERTA]:
        "No início do seu turno, escolha um aliado que possa ouvir você: ele tem +1 dado em um "
        + "teste, à escolha dele, até o início do seu próximo turno.",
    [MaestriaEnum.PRESENCA]:
        "No início de cada combate, escolha um inimigo que enxergue você: ele age por último "
        + "na primeira rodada.",
    [MaestriaEnum.BOA_IMPRESSAO]:
        "A Cooperação inicial das pessoas com você é 2 maior, e uma falha sua nunca a reduz em "
        + "mais de 1.",
    [MaestriaEnum.CASCA_GROSSA]:
        "Você tem resistência a dano igual ao seu Vigor.",
    [MaestriaEnum.DE_PE]:
        "Em Morrendo, você não fica Inconsciente, Exposto nem Lento: age e reage normalmente. "
        + "Os testes de Morrendo continuam.",
    [MaestriaEnum.ORGANISMO_TEIMOSO]:
        "Ao pegar esta Maestria, escolha Sangramento, Envenenado, Atordoado ou Eletrificado: "
        + "você é imune a essa condição e tem +1 dado para resistir às outras três.",
    [MaestriaEnum.MENTE_BLINDADA]:
        "Diante do gatilho, você pode testar para superar um Medo no início de cada turno seu, "
        + "e não só uma vez por cena. Falhar nesse teste não cria Trauma. Contra um Trauma, "
        + "passar suspende os efeitos dele até o fim da cena.",
    [MaestriaEnum.FORCA_INTERIOR]:
        "Seu limite de gasto aumenta em metade da sua Vontade. A recuperação no descanso não "
        + "muda.",
    [MaestriaEnum.VONTADE_DE_FERRO]:
        "Duas vezes por cena, quando uma condição de dano ou de controle entraria em você, ela "
        + "não entra.",
};
