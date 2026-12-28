/** Um grupo de dados iguais, como 2D6. */
export interface DadoDto {
    readonly quantidade: number;
    readonly faces: number;
}

/** Dados e valor fixo de um dano ou de uma cura. */
export interface FormulaDto {
    readonly dados: readonly DadoDto[];
    readonly fixo: number;
}

/** Um pedaço de uma fórmula, com o nome de onde ele veio. */
export interface ParcelaFormulaDto extends FormulaDto {
    readonly origem: string;
}

/** Uma fórmula com a conta aberta. */
export interface ContaFormulaDto extends FormulaDto {
    readonly parcelas: readonly ParcelaFormulaDto[];
}

/** Escada dos dados de dano e de cura. O D20 fica fora: é só dos Fragmentos. */
const ESCADA: readonly number[] = [3, 4, 6, 8, 10, 12];

/** Sobe (ou desce) as faces de um dado pela escada, sem passar das pontas. */
export function subirDegraus(faces: number, degraus: number): number {
    const indice = ESCADA.indexOf(faces);
    if (indice < 0) throw new RangeError(`D${faces} não está na escada de dados.`);
    return ESCADA[Math.min(ESCADA.length - 1, Math.max(0, indice + degraus))];
}

/** Parcela de dados; `quantidade` 0 não rola nada. */
export function criarParcelaDados(
    origem: string, quantidade: number, faces: number,
): ParcelaFormulaDto {
    return { origem, dados: quantidade > 0 ? [{ quantidade, faces }] : [], fixo: 0 };
}

/** Parcela que tira dados. A fórmula não passa de 0 para baixo. */
export function criarParcelaDadosPerdidos(
    origem: string, quantidade: number, faces: number,
): ParcelaFormulaDto {
    return { origem, dados: [{ quantidade: -quantidade, faces }], fixo: 0 };
}

/** Parcela de valor fixo. */
export function criarParcelaFixa(origem: string, fixo: number): ParcelaFormulaDto {
    return { origem, dados: [], fixo };
}

/** Junta as parcelas numa fórmula só, com os dados iguais somados, do maior para o menor. */
export function somarFormulas(parcelas: readonly ParcelaFormulaDto[]): ContaFormulaDto {
    const porFaces = new Map<number, number>();
    let fixo = 0;
    for (const parcela of parcelas) {
        fixo += parcela.fixo;
        for (const { quantidade, faces } of parcela.dados) {
            porFaces.set(faces, (porFaces.get(faces) ?? 0) + quantidade);
        }
    }
    const dados = [...porFaces]
        .map(([faces, quantidade]) => ({ quantidade, faces }))
        .filter(({ quantidade }) => quantidade > 0)
        .sort((primeiro, segundo) => segundo.faces - primeiro.faces);
    return { dados, fixo, parcelas };
}

export function calcularMinimo({ dados, fixo }: FormulaDto): number {
    return dados.reduce((total, { quantidade }) => total + quantidade, fixo);
}

/**
 * Valor máximo. É também o crítico: ele maximiza os dados e não muda o valor fixo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Crítico".
 */
export function calcularMaximo({ dados, fixo }: FormulaDto): number {
    return dados.reduce((total, { quantidade, faces }) => total + quantidade * faces, fixo);
}

export function calcularMedia({ dados, fixo }: FormulaDto): number {
    return dados.reduce(
        (total, { quantidade, faces }) => total + quantidade * (faces + 1) / 2, fixo,
    );
}

/** Fórmula no jeito do livro: `2D8 + 2D6 + 24`. */
export function escreverFormula({ dados, fixo }: FormulaDto): string {
    const partes = dados.map(({ quantidade, faces }) => `${quantidade}D${faces}`);
    if (partes.length === 0) return String(fixo);
    const texto = partes.join(" + ");
    if (fixo === 0) return texto;
    return fixo > 0 ? `${texto} + ${fixo}` : `${texto} − ${-fixo}`;
}
