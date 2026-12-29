import { AtributoEnum, HabilidadeEnum, ItemEnum, type GrauLesaoEnum } from "../enums";
import { calcularLesaoGolpe } from "../estado";
import type { AgenteCalculado } from "../ficha";
import type {
    AgenteEstadoDto as Estado, MudancaDto as Mudanca,
} from "../gravacao/gravacao.dtos";
import { somarEstado } from "../preparador";

// O que um golpe fez.
export interface GolpeAplicado {
    readonly mudancas: readonly Mudanca[];

    // Quanto a Vida extra segurou.
    readonly daVidaExtra: number;

    // A Anestesia segura o dano até o fim dela.
    readonly anestesiado: boolean;

    readonly lesao: GrauLesaoEnum | null;
    readonly vidaDepois: number;
}

// O que uma cura fez.
export interface CuraAplicada {
    readonly mudancas: readonly Mudanca[];

    // Quanto passou da Vida máxima e virou Vida extra.
    readonly vidaExtra: number;
}

// Cada ponto de Vigor deixa a Carapaça Excessiva guardar isto de Vida extra.
const VIDA_EXTRA_POR_VIGOR = 5;

// Diz o que um golpe ou uma cura muda na ficha. O dano já chega com as resistências e as
// reduções, que são do `CalculadorDano`.
//
// Livro: "Lesões", "Outros Itens Medicinais" (Anestesia) e "Experimento Bestial" (Carapaça
// Excessiva).
export class AplicadorGolpe {
    constructor(
        private readonly estado: Estado,

        // Os números já calculados da ficha do mesmo agente.
        private readonly calculado: AgenteCalculado,
    ) {}

    /** O dano sai da Vida extra e, depois, da Vida. Com a Anestesia, espera sem causar lesão. */
    aplicarDano(dano: number): GolpeAplicado {
        const { vidaAtual, vidaMaxima } = this.calculado;
        const anestesia = this.estado.itensAtivos.find(({ item }) => item === ItemEnum.ANESTESIA);

        if (anestesia) {
            return {
                mudancas: guardarDano(anestesia.id, dano),
                daVidaExtra: 0,
                anestesiado: true,
                lesao: null,
                vidaDepois: vidaAtual,
            };
        }

        const daVidaExtra = Math.min(this.estado.vidaExtra, dano);

        return {
            mudancas: tirarVida(this.estado.vidaExtra, dano),
            daVidaExtra,
            anestesiado: false,
            lesao: calcularLesaoGolpe({ dano, vidaMaxima: vidaMaxima.total }),
            vidaDepois: Math.max(0, vidaAtual - (dano - daVidaExtra)),
        };
    }

    /** A cura enche a Vida. O que passa da máxima só fica em quem tem a Carapaça Excessiva. */
    aplicarCura(cura: number): CuraAplicada {
        const { vidaAtual, vidaMaxima } = this.calculado;
        const falta = Math.max(0, vidaMaxima.total - vidaAtual);
        const naVida = Math.max(0, Math.min(cura, falta));

        const cabe = this.calcularTetoExtra() - this.estado.vidaExtra;
        const vidaExtra = Math.max(0, Math.min(cura - naVida, cabe));

        return {
            vidaExtra,
            mudancas: [
                ...somarEstado("vidaAtual", naVida), ...somarEstado("vidaExtra", vidaExtra),
            ],
        };
    }

    /** Vida extra máxima = Vigor × 5, só com a Carapaça Excessiva. */
    private calcularTetoExtra(): number {
        const { atributos, habilidades } = this.calculado;

        if (!habilidades.includes(HabilidadeEnum.CARAPACA_EXCESSIVA)) return 0;

        return Math.max(0, atributos[AtributoEnum.VIGOR] * VIDA_EXTRA_POR_VIGOR);
    }
}

/** Tira o dano da Vida extra e, depois, da Vida. */
export function tirarVida(vidaExtra: number, dano: number): readonly Mudanca[] {
    if (dano <= 0) return [];

    const daExtra = Math.min(vidaExtra, dano);

    return [...somarEstado("vidaExtra", -daExtra), ...somarEstado("vidaAtual", daExtra - dano)];
}

/** Soma o dano ao que a Anestesia já segura. */
function guardarDano(id: string, dano: number): readonly Mudanca[] {
    if (dano <= 0) return [];

    return [{ tipo: "SOMAR", parte: "estado.itensAtivos", id, campo: "dano", diferenca: dano }];
}
