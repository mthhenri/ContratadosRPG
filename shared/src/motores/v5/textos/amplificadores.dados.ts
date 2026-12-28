import { AmplificadorEnum } from "../enums";

/**
 * Gerado por `npm run regras:textos-v5`. Não edite: mude o livro e gere de novo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md —
 * "Lista de Amplificadores".
 */
export const TEXTOS_AMPLIFICADORES: Readonly<Record<AmplificadorEnum, string>> = {
    [AmplificadorEnum.CONDICIONAMENTO]:
        "Refaça um teste de Destreza ou Vigor que falhou.",
    [AmplificadorEnum.CONSERVADOR]:
        "Uma habilidade não gasta Energia nem conta no limite de gasto.",
    [AmplificadorEnum.DEFESA]:
        "Some +5 de Defesa contra um ataque, depois de ver o resultado dele.",
    [AmplificadorEnum.INTERPESSOAL]:
        "Refaça um teste de Social ou Vontade que falhou.",
    [AmplificadorEnum.INVENTARIO]:
        "Saque e use um item sem gastar ação.",
    [AmplificadorEnum.LETALIDADE]:
        "Um ataque seu que acertou vira crítico.",
    [AmplificadorEnum.MUSCULAR]:
        "Refaça um teste de Luta ou Força que falhou.",
    [AmplificadorEnum.PRECISAO]:
        "Refaça um teste de Pontaria ou Medicina que falhou.",
    [AmplificadorEnum.REFLEXOS]:
        "Reaja a um ataque mesmo estando Vulnerável.",
    [AmplificadorEnum.RESILIENCIA]:
        "Ignore uma condição que acabou de receber. Não vale para as condições de repetir um "
        + "amplificador.",
    [AmplificadorEnum.RESISTENTE]:
        "Corte pela metade o dano de um golpe, antes das resistências.",
    [AmplificadorEnum.SINAPSES]:
        "Refaça um teste de Intelecto ou Sentidos que falhou.",
    [AmplificadorEnum.VIDA]:
        "Ao chegar a 0 de Vida, fique com 1.",
};
