import {
    montarContaLivre, type BonusDto as Bonus, type ContaDto as Conta,
    type ContaFormulaDto as ContaFormula,
} from "../comum";
import type { DanoAtaque } from "../dano";
import { ItemEnum, type AlcanceEnum } from "../enums";
import {
    ARMAS, CalculadorEquipamento, estaFuncionando, EXPLOSIVOS, type ItemAgente,
    type TipoDanoCompleto,
} from "../equipamento";
import { CalculadorPassivas } from "../habilidades";
import { CalculadorCura } from "../recuperacao/calculador-cura";
import { ITENS_CURA } from "../recuperacao/cura.dados";
import type { Agente, AgenteCalculado } from "./agente-ficha";
import { CalculadorAtaqueAgente } from "./calculador-ataque-agente";
import { nomearNumero } from "./numeros";

// Um número que a ficha mostra ao lado de um item ou de um Fragmento.
export interface NumeroItem {
    readonly rotulo: string;
    readonly valor: Conta | ContaFormula;

    // O tipo de um dano: dois quando a troca é pela metade.
    readonly tipos: readonly TipoDanoCompleto[];

    // Soma em um número da ficha, no lugar de ser um.
    readonly soma: boolean;
}

// O que a ficha mostra ao lado de um item.
export interface NumerosItem {
    readonly numeros: readonly NumeroItem[];

    // `null` no que não ataca.
    readonly alcance: AlcanceEnum | null;

    // Metros da explosão. `null` no resto.
    readonly raio: number | null;
}

// Calcula o que a ficha mostra ao lado de um item: o dano de quem ataca, a cura e o que ele soma na
// ficha. O item conta como se estivesse em uso e inteiro.
export class CalculadorNumerosItem {
    constructor(
        private readonly agente: Agente,

        // Os números já calculados da ficha do mesmo agente.
        private readonly calculado: AgenteCalculado,
    ) {}

    /** O item pode ser do agente ou da loja. */
    calcular(original: ItemAgente): NumerosItem {
        const item: ItemAgente = {
            ...original,
            emUso: true,
            quebrado: false,
            quantidade: Math.max(1, original.quantidade),
        };

        const ataca = item.item in ARMAS || item.item === ItemEnum.ACESSORIO_DE_COMBATE;

        if (item.item in EXPLOSIVOS) return this.calcularExplosivo(item);
        if (ataca) return this.calcularArma(item);

        const numeros = item.item in ITENS_CURA
            ? [this.calcularCura(item)] : this.listarSomas(item);

        return { numeros, alcance: null, raio: null };
    }

    private calcularExplosivo(item: ItemAgente): NumerosItem {
        // O Míssil só sai da Bazuca, que muda o alcance dele.
        const lancador = item.item === ItemEnum.MISSIL
            ? this.listarOutros(item).find((outro) =>
                outro.item === ItemEnum.BAZUCA && estaFuncionando(outro))
            : undefined;

        const { explosivo } = this.criarAtaque(item).calcularExplosivo({
            explosivoId: item.id, lancadorId: lancador?.id,
        });

        const { alcance, dano, raio } = explosivo;

        return { numeros: dano ? [montarNumeroDano(dano)] : [], alcance, raio };
    }

    private calcularArma(item: ItemAgente): NumerosItem {
        const { alcance, dano } = this.criarAtaque(item).calcularArma({ armaId: item.id });

        return {
            numeros: [montarNumeroDano(dano), ...this.listarSomas(item)], alcance, raio: null,
        };
    }

    private calcularCura({ item }: ItemAgente): NumeroItem {
        // As habilidades de cura entram na hora do uso, e não no número do item.
        const { atributos } = this.calculado;
        const valor = new CalculadorCura(item, { atributos }).calcular();

        return { rotulo: "Cura", valor, tipos: [], soma: false };
    }

    /** O que ele soma na ficha, com o que as habilidades somam nele. */
    private listarSomas(item: ItemAgente): readonly NumeroItem[] {
        const { atributos, habilidades } = this.calculado;
        const passivas = new CalculadorPassivas(atributos, { habilidades });

        const equipamento = new CalculadorEquipamento({
            itens: [item], resistenciaPorItem: passivas.listarResistenciaItens(),
        });

        return agruparBonus(equipamento.listarBonus());
    }

    /** O ataque de quem tem este item no lugar do que está guardado. */
    private criarAtaque(item: ItemAgente): CalculadorAtaqueAgente {
        const comItem = { ...this.agente, itens: [...this.listarOutros(item), item] };

        return new CalculadorAtaqueAgente(comItem, this.calculado);
    }

    private listarOutros({ id }: ItemAgente): readonly ItemAgente[] {
        return (this.agente.itens ?? []).filter((outro) => outro.id !== id);
    }
}

/** Soma os bônus que caem no mesmo número da ficha, na ordem em que aparecem. */
export function agruparBonus(bonus: readonly Bonus[]): readonly NumeroItem[] {
    const grupos = new Map<string, Bonus[]>();

    for (const item of bonus) {
        const rotulo = nomearNumero(item);

        grupos.set(rotulo, [...(grupos.get(rotulo) ?? []), item]);
    }

    return [...grupos].map(([rotulo, doNumero]) => ({
        rotulo,
        valor: montarContaLivre(doNumero.map(({ origem, valor }) => ({ origem, valor }))),
        tipos: [],
        soma: true,
    }));
}

function montarNumeroDano({ formula, tipo, troca }: DanoAtaque): NumeroItem {
    const tipos = tipo ? [tipo] : [];

    // Na troca pela metade, o dano fica com os dois tipos.
    if (troca && !troca.inteira) tipos.push(troca.tipo);

    return { rotulo: "Dano", valor: formula, tipos, soma: false };
}
