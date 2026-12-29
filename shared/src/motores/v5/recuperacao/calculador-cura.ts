import type { Atributos } from "../atributos";
import {
    criarParcelaDados, criarParcelaFixa, somarFormulas, subirDegraus,
    type ContaFormulaDto as ContaFormula, type ParcelaFormulaDto as ParcelaFormula,
} from "../comum";
import type { HabilidadeEnum, ItemEnum } from "../enums";
import { ITENS_CURA, SOBE_DEGRAU, SOMA_MEDICINA, type ItemCura } from "./cura.dados";

// Quem usa o item.
export interface Curador {
    readonly atributos: Atributos;

    // As habilidades usadas nesta cura.
    readonly habilidades?: readonly HabilidadeEnum[];
}

// Como o item foi usado.
export interface UsoCura {
    // Esterilizante Medicinal gasto junto.
    readonly esterilizante?: boolean;

    // Falhou no teste de Medicina.
    readonly falha?: boolean;
}

// O maior dado que um item de cura rola.
const FACES_MAXIMAS = 12;

// Calcula a cura de um item. O crítico maximiza os dados: é o `calcularMaximo` desta fórmula. A
// Medicina negativa pesa no item, mas nunca na habilidade.
//
// Livro: "Itens de Cura" e "Utilização de Itens de Cura".
export class CalculadorCura {
    private readonly item: ItemCura;

    constructor(codigo: ItemEnum, private readonly curador: Curador) {
        const item = ITENS_CURA[codigo];

        if (!item) throw new RangeError(`${codigo} não é um item de cura.`);

        this.item = item;
    }

    /**
     * Cura = dados do item + Medicina × o multiplicador dele + as habilidades. Na falha, os dados
     * descem um degrau e o item perde um multiplicador. Só depois entram os aumentos de degrau.
     */
    calcular({ esterilizante = false, falha = false }: UsoCura = {}): ContaFormula {
        const { dados: { faces, quantidade } } = this.item;
        const degraus = this.subirFaces(falha ? subirDegraus(faces, -1) : faces, esterilizante);

        return somarFormulas([
            criarParcelaDados("Item", quantidade, degraus.faces),
            ...this.somarItem(falha),
            ...degraus.sobras,
            ...this.somarHabilidades(),
        ]);
    }

    /** A Medicina que o próprio item soma. */
    private somarItem(falha: boolean): readonly ParcelaFormula[] {
        const vezes = this.item.multiplicadorMedicina - (falha ? 1 : 0);

        if (vezes <= 0) return [];

        return [criarParcelaFixa("Medicina", this.curador.atributos.MEDICINA * vezes)];
    }

    /** Cada aumento sobe um degrau. Quando os dados já são D12, ele soma o atributo. */
    private subirFaces(
        inicial: number, esterilizante: boolean,
    ): { readonly faces: number; readonly sobras: readonly ParcelaFormula[] } {
        const { atributos } = this.curador;

        const aumentos: { readonly nome: string; readonly valor: number }[] = SOBE_DEGRAU
            .filter(({ habilidade }) => this.temHabilidade(habilidade))
            .map(({ atributo, nome }) => ({ nome, valor: Math.max(0, atributos[atributo]) }));

        if (esterilizante) {
            aumentos.push({ nome: "Esterilizante Medicinal", valor: atributos.MEDICINA });
        }

        const sobras: ParcelaFormula[] = [];
        let faces = inicial;

        for (const { nome, valor } of aumentos) {
            if (faces === FACES_MAXIMAS) sobras.push(criarParcelaFixa(nome, valor));
            else faces = subirDegraus(faces, 1);
        }

        return { faces, sobras };
    }

    /** A Medicina que as habilidades somam por cima. */
    private somarHabilidades(): readonly ParcelaFormula[] {
        const medicina = Math.max(0, this.curador.atributos.MEDICINA);

        return SOMA_MEDICINA
            .filter(({ habilidade }) => this.temHabilidade(habilidade))
            .map(({ nome, vezes }) => criarParcelaFixa(nome, medicina * vezes));
    }

    private temHabilidade(habilidade: HabilidadeEnum): boolean {
        return this.curador.habilidades?.includes(habilidade) ?? false;
    }
}
