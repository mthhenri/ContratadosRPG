// Confere a Personalidade do agente. Cada conferência devolve os problemas em texto, e vazio quando
// está tudo certo.
//
// Livro: "Personalidade e Fortificação de Traços".

// O teto da habilidade em qualquer estágio, em Energia.
export const CUSTO_MAXIMO_PERSONALIDADE = 6;

// A palavra e a habilidade dela: a primeira e, depois, a de cada Fortificação já escrita.
export interface Personalidade {
    readonly palavra: string;
    readonly estagios: readonly { readonly custo: number }[];
}

/** "Habilidade", "1ª Fortificação" e "2ª Fortificação". */
export function nomearEstagio(indice: number): string {
    return indice === 0 ? "Habilidade" : `${indice}ª Fortificação`;
}

/** O que está errado ou falta escrever, com as Fortificações que o agente tem agora. */
export function conferirPersonalidade(
    { palavra, estagios }: Personalidade, fortificacoes: number,
): readonly string[] {
    return [
        ...conferirPalavra(palavra),
        ...conferirCustos(estagios.map(({ custo }) => custo)),
        ...conferirEstagios(estagios.length, fortificacoes),
    ];
}

/** A personalidade é uma palavra só. */
export function conferirPalavra(palavra: string): readonly string[] {
    return /^\S+$/.test(palavra.trim()) ? [] : ["A personalidade é uma única palavra."];
}

/** A habilidade custa até 6 E em cada estágio. */
export function conferirCustos(custos: readonly number[]): readonly string[] {
    const passou = custos.some((custo) => custo < 0 || custo > CUSTO_MAXIMO_PERSONALIDADE);

    return passou
        ? [`A Habilidade de Personalidade custa até ${CUSTO_MAXIMO_PERSONALIDADE} E.`] : [];
}

/** Estágios = a habilidade + um por Fortificação. */
function conferirEstagios(escritos: number, fortificacoes: number): readonly string[] {
    if (escritos === 0) return ["Falta escrever a habilidade dela."];

    const escritas = escritos - 1;

    if (escritas < fortificacoes) return [`Falta escrever a ${nomearEstagio(escritos)}.`];

    if (escritas > fortificacoes) {
        const sobra = nomearEstagio(fortificacoes + 1);

        return [`A ${sobra} está escrita, mas o agente não a tem agora.`];
    }

    return [];
}
