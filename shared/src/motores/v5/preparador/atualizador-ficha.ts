// O formato em que toda ficha começou. A que não diz o dela é deste.
export const PRIMEIRO_FORMATO = 1;

// Uma ficha como foi guardada um dia. Nada garante o que há nela.
export type FichaAntiga = Readonly<Record<string, unknown>>;

// Algo que o motor trocou sozinho.
export interface Troca {
    // Onde está, como "escolhas.habilidades".
    readonly lugar: string;

    // O que mudou, em português.
    readonly texto: string;
}

// Uma escolha que saiu do jogo sem substituto certo. Ela não entra em conta nenhuma, e espera a
// pessoa escolher outra coisa ou dispensar.
export interface EscolhaPerdida {
    readonly id: string;

    // Onde ela estava.
    readonly lugar: string;

    // O que era, como "Habilidade Sacudir".
    readonly nome: string;

    // Por que saiu, e o que dá para pôr no lugar.
    readonly motivo: string;
}

// O que uma atualização fez com uma ficha.
export interface ResultadoAtualizacao {
    readonly ficha: FichaAntiga;
    readonly trocas?: readonly Troca[];
    readonly perdidas?: readonly Omit<EscolhaPerdida, "id">[];
}

// Uma mudança no formato da ficha.
export interface Atualizacao {
    // O formato em que a ficha fica depois dela.
    readonly formato: number;

    /**
     * Devolve a ficha trocada, sem alterar a que recebeu. O que não estiver como ela espera fica
     * como veio, e quem acusa é a conferência do formato.
     */
    aplicar(ficha: FichaAntiga): ResultadoAtualizacao;
}

// A ficha no formato de hoje, e o que mudou nela.
export interface FichaAtualizada {
    readonly ficha: FichaAntiga;
    readonly trocas: readonly Troca[];
}

// Leva uma ficha guardada até o formato de hoje. Serve a qualquer ficha: o que muda de uma para
// outra é a lista de atualizações, da mais antiga para a mais nova.
export class AtualizadorFicha {
    // O formato de hoje.
    readonly formato: number;

    constructor(private readonly atualizacoes: readonly Atualizacao[]) {
        this.formato = atualizacoes.at(-1)?.formato ?? PRIMEIRO_FORMATO;
    }

    /** Se a ficha foi guardada por uma versão do site que este motor ainda não conhece. */
    ehMaisNova(ficha: FichaAntiga): boolean {
        const formato = lerFormato(ficha);

        return formato !== null && formato > this.formato;
    }

    /** Aplica, em ordem, só as atualizações que a ficha ainda não tem. */
    atualizar(ficha: FichaAntiga): FichaAtualizada {
        const formato = lerFormato(ficha);

        // Com o número estragado, não dá para saber de onde partir.
        if (formato === null) return { ficha, trocas: [] };

        const faltam = this.atualizacoes.filter((atualizacao) => atualizacao.formato > formato);

        return faltam.reduce<FichaAtualizada>((antes, atualizacao) => {
            const { ficha: depois, perdidas = [], trocas = [] } = atualizacao.aplicar(antes.ficha);

            return {
                ficha: {
                    ...guardarPerdidas(depois, perdidas, atualizacao.formato),
                    formato: atualizacao.formato,
                },
                trocas: [...antes.trocas, ...trocas],
            };
        }, { ficha, trocas: [] });
    }
}

/** O formato em que a ficha está. `null` quando o número dela não serve. */
function lerFormato({ formato = PRIMEIRO_FORMATO }: FichaAntiga): number | null {
    const serve = Number.isInteger(formato) && (formato as number) >= PRIMEIRO_FORMATO;

    return serve ? formato as number : null;
}

/** Junta o que ficou sem substituto ao que a ficha já tinha para resolver. */
function guardarPerdidas(
    ficha: FichaAntiga, perdidas: readonly Omit<EscolhaPerdida, "id">[], formato: number,
): FichaAntiga {
    const { paraResolver = [] } = ficha;

    if (perdidas.length === 0 || !Array.isArray(paraResolver)) return ficha;

    // Cada atualização entra uma vez só na ficha, e por isso o código não se repete.
    const novas = perdidas.map((perdida, indice) => ({
        ...perdida, id: `formato-${formato}-${indice + 1}`,
    }));

    return { ...ficha, paraResolver: [...paraResolver as readonly unknown[], ...novas] };
}

/** Os avisos do que falta resolver, cada um no lugar em que a escolha estava. */
export function apontarPerdidas(perdidas: readonly EscolhaPerdida[]): readonly Troca[] {
    return perdidas.map(({ lugar, motivo, nome }) => ({ lugar, texto: `${nome}: ${motivo}` }));
}
