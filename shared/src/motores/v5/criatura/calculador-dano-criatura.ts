import type { ParcelaDto as Parcela } from "../comum";
import { cortarMetade } from "../defesa/metade";
import { NOME_TIPO_DANO } from "../defesa/nomes";
import { TipoDanoEnum, type SubtipoDanoEnum } from "../enums";
import { calcularLimiteResistencia, nomearAlvo } from "./calculador-resistencias";
import type { AlvoDano, ProtecaoCriatura } from "./resistencias.dados";

// Um pedaço do golpe. Sem tipo, só a resistência a dano o reduz.
export interface ParteContraCriatura {
    dano: number;
    readonly tipo?: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

// O golpe que chega na criatura.
export interface GolpeContraCriatura {
    readonly partes: readonly Readonly<ParteContraCriatura>[];

    // O crítico dobra as Fraquezas.
    readonly critico?: boolean;

    // Quantas fontes cortam o dano pela metade.
    readonly metades?: number;

    // Quanto ele ignora da resistência a cada tipo, como a Perfurante.
    readonly resistenciaIgnorada?: number;
}

// Calcula o dano que passa de um golpe numa criatura, com a conta aberta. O golpe em pessoas está
// no `CalculadorDano`: elas não têm subtipo, imunidade nem limite.
//
// Numa condição de dano, o golpe é o total do turno.
//
// Guia: "Resistências e Fraquezas". Livro: "Resistências".
export class CalculadorDanoCriatura {
    // O que passou de cada parte.
    readonly partes: ParteContraCriatura[];

    // A conta, linha por linha.
    readonly parcelas: Parcela[] = [];

    // Quanto as resistências ainda podem segurar do tipo que está na conta.
    private restaLimite = 0;

    /** Na ordem: metades, imunidades, Fraquezas e resistências. */
    constructor(
        private readonly golpe: GolpeContraCriatura,
        private readonly protecao: ProtecaoCriatura,
        nivel: number,
    ) {
        this.partes = golpe.partes.map((parte) => ({ ...parte }));

        for (const { dano, subtipo, tipo } of this.partes) {
            this.anotar(tipo ? `Dano ${nomearAlvo({ tipo, subtipo })}` : "Dano", dano);
        }

        for (let vez = 0; vez < (golpe.metades ?? 0); vez++) {
            this.cortarGolpe();
        }

        this.zerarImunes();
        this.somarFraquezas();

        // Cada tipo do golpe passa pela resistência a ele e pela resistência a dano. O limite é de
        // cada tipo, por decisão do autor: o Guia fala só em "um mesmo golpe".
        for (const tipo of new Set(this.partes.map((parte) => parte.tipo))) {
            this.restaLimite = calcularLimiteResistencia(nivel);

            if (tipo) this.descontarResistencias(tipo);
            this.descontarResistenciaDano(tipo);
        }
    }

    /** O dano que tira Vida. */
    get total(): number {
        return this.partes.reduce((soma, { dano }) => soma + dano, 0);
    }

    private cortarGolpe(): void {
        const inteiro = this.total;

        cortarMetade(this.partes);
        this.anotar("Metade do dano", this.total - inteiro, `${inteiro} ÷ 2`);
    }

    /** O dano Mental não fere nenhuma criatura. */
    private zerarImunes(): void {
        const imunidades = [{ tipo: TipoDanoEnum.MENTAL }, ...(this.protecao.imunidades ?? [])];

        for (const imunidade of imunidades) {
            for (const parte of this.listarAtingidas(imunidade)) {
                this.anotar(`Imune a ${nomearAlvo(imunidade)}`, -parte.dano);
                parte.dano = 0;
            }
        }
    }

    /** Cada Fraqueza soma uma vez no golpe, se ainda houver dano dela. No crítico, em dobro. */
    private somarFraquezas(): void {
        for (const fraqueza of this.protecao.fraquezas) {
            const atingida = this.listarAtingidas(fraqueza).find(({ dano }) => dano > 0);

            if (!atingida) continue;

            const valor = fraqueza.valor * (this.golpe.critico ? 2 : 1);

            atingida.dano += valor;
            this.anotar(`Fraqueza a ${nomearAlvo(fraqueza)}`, valor);
        }
    }

    /** Resistência = a do tipo + a do subtipo − o que o golpe ignora. */
    private descontarResistencias(tipo: TipoDanoEnum): void {
        let ignora = this.golpe.resistenciaIgnorada ?? 0;

        for (const resistencia of this.protecao.resistencias) {
            const atingidas = this.listarAtingidas(resistencia);

            if (resistencia.tipo !== tipo || atingidas.length === 0) continue;

            const ignorada = Math.min(ignora, resistencia.valor);

            ignora -= ignorada;
            this.descontar(
                atingidas, resistencia.valor - ignorada, `Resistência a ${nomearAlvo(resistencia)}`,
            );
        }
    }

    /** A resistência a dano vale para cada tipo do golpe, e nada a ignora. */
    private descontarResistenciaDano(tipo: TipoDanoEnum | undefined): void {
        const atingidas = this.partes.filter((parte) => parte.tipo === tipo);
        const detalhe = tipo && this.partes.length > 1 ? `em ${NOME_TIPO_DANO[tipo]}` : "";

        this.descontar(atingidas, this.protecao.resistenciaDano ?? 0, "Resistência a dano", detalhe);
    }

    /** Tira de cada parte o que der, sem passar do limite do tipo. */
    private descontar(
        atingidas: readonly ParteContraCriatura[], valor: number, origem: string, detalhe = "",
    ): void {
        const cabe = Math.min(valor, this.restaLimite);
        let resta = cabe;

        for (const parte of atingidas) {
            const tirado = Math.min(resta, parte.dano);

            parte.dano -= tirado;
            resta -= tirado;
        }

        this.restaLimite -= cabe - resta;
        this.anotar(origem, resta - cabe, detalhe);
    }

    /** As partes do golpe que um alvo cobre. O tipo inteiro cobre todos os subtipos dele. */
    private listarAtingidas({ subtipo, tipo }: AlvoDano): readonly ParteContraCriatura[] {
        return this.partes.filter((parte) =>
            parte.tipo === tipo && (!subtipo || parte.subtipo === subtipo));
    }

    /** Escreve uma linha da conta. O que deu 0 não aparece. */
    private anotar(origem: string, valor: number, detalhe = ""): void {
        if (valor === 0) return;

        this.parcelas.push({ origem, valor, ...(detalhe && { detalhe }) });
    }
}
