// A Área da Origem: que assuntos valem para o agente e o que falta nela. A Cicatriz em números está
// em `cicatriz.ts`.
//
// Livro: "Origem" e "Contido ou Exterminado".

// O que a Área soma num teste dentro dela. Não vale em ataque, reação nem condição.
export const DADOS_AREA_ORIGEM = 1;

export const ASSUNTOS_AREA = { minimo: 3, maximo: 4 } as const;

// As duas Áreas escritas e o que decide quais valem.
export interface AreasOrigem {
    readonly area: readonly string[];

    // A que Amaldiçoado pelo Passado dá.
    readonly areaExtra?: readonly string[];

    readonly ehExperimento: boolean;
    readonly amaldicoado: boolean;
}

// A Origem escrita na ficha.
export interface Origem extends AreasOrigem {
    // Só importa se ela existe.
    readonly cicatriz: unknown;
}

/**
 * Os assuntos que dão o dado da Área. No Experimento, a Peculiaridade fica no lugar da Área comum.
 * A que Amaldiçoado pelo Passado dá vale para todos.
 */
export function listarAssuntos(
    { amaldicoado, area, areaExtra = [], ehExperimento }: AreasOrigem,
): readonly string[] {
    return [...(ehExperimento ? [] : area), ...(amaldicoado ? areaExtra : [])];
}

/** O que falta ou não fecha, em texto. Vazio quando está tudo certo. */
export function conferirOrigem(
    { amaldicoado, area, areaExtra = [], cicatriz, ehExperimento }: Origem,
): readonly string[] {
    return [
        ...(ehExperimento ? [] : conferirArea(area)),
        ...(amaldicoado ? conferirArea(areaExtra, "A Área de Amaldiçoado pelo Passado") : []),
        ...(cicatriz ? [] : ["Falta a Cicatriz."]),
    ];
}

/** Uma Área tem três ou quatro assuntos. */
export function conferirArea(assuntos: readonly string[], nome = "A Área"): readonly string[] {
    const { minimo, maximo } = ASSUNTOS_AREA;
    const cabe = assuntos.length >= minimo && assuntos.length <= maximo;

    return cabe ? [] : [`${nome} tem de ${minimo} a ${maximo} assuntos.`];
}
