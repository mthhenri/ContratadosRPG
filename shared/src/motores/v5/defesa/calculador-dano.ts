import { dividirParaBaixo, type ParcelaDto as Parcela } from "../comum";
import { TipoDanoEnum } from "../enums";
import { NOME_TIPO_DANO, nomearContraTipo } from "./nomes";

// Um pedaço do golpe. Sem tipo, só a resistência a dano o reduz.
export interface ParteGolpe {
    dano: number;
    readonly tipo?: TipoDanoEnum;
}

// O golpe que chega.
export interface Golpe {
    // Um golpe de dois tipos tem duas partes.
    readonly partes: readonly Readonly<ParteGolpe>[];

    // Quantas fontes cortam o dano pela metade, como o Reflexo. Cada uma corta de novo.
    readonly metades?: number;

    // Quanto ele ignora da resistência ao tipo, como a Perfurante.
    readonly resistenciaIgnorada?: number;

    // O que se desconta uma vez só, no fim, como a Evasão.
    readonly reducoes?: number;
}

// O que protege quem recebe o golpe, e o que o fere mais.
export interface Protecao {
    readonly resistenciaDano: number;
    readonly resistencias: Readonly<Partial<Record<TipoDanoEnum, number>>>;
    readonly fraquezas?: Readonly<Partial<Record<TipoDanoEnum, number>>>;
}

// Calcula o dano que passa de um golpe, com a conta aberta.
//
// Livro: "Resistências" e "Cálculos".
export class CalculadorDano {
    // O que passou de cada tipo.
    readonly partes: ParteGolpe[] = [];

    // A conta, linha por linha, para mostrar ao jogador.
    readonly parcelas: Parcela[] = [];

    /** Segue a ordem do livro: metades, resistências e, por fim, as reduções fixas. */
    constructor(private readonly golpe: Golpe, private readonly protecao: Protecao) {
        this.agruparTipos();

        // Cada fonte de metade corta o que sobrou da anterior.
        for (let vez = 0; vez < (golpe.metades ?? 0); vez++) {
            this.cortarMetade();
        }

        // Cada tipo passa pela própria Fraqueza e pelas próprias resistências.
        for (const parte of this.partes) {
            this.somarFraqueza(parte);
            this.descontarResistencias(parte);
        }

        this.descontarReducoes();
    }

    /** O dano que tira Vida. */
    get total(): number {
        return this.partes.reduce((soma, { dano }) => soma + dano, 0);
    }

    /** Junta as partes de um mesmo tipo: contra a resistência, elas são uma só. */
    private agruparTipos(): void {
        for (const nova of this.golpe.partes) {
            const igual = this.partes.find(({ tipo }) => tipo === nova.tipo);

            if (igual) {
                igual.dano += nova.dano;
            } else {
                this.partes.push({ ...nova });
            }
        }

        for (const { dano, tipo } of this.partes) {
            this.anotar(tipo ? `Dano ${NOME_TIPO_DANO[tipo]}` : "Dano", dano);
        }
    }

    /** Corta o golpe inteiro, para baixo, sem perder ponto entre uma parte e outra. */
    private cortarMetade(): void {
        const inteiro = this.total;
        let somado = 0;

        for (const parte of this.partes) {
            // A parte fica com a diferença entre a metade até aqui e a metade até a anterior.
            const jaCortado = dividirParaBaixo(somado, 2);

            somado += parte.dano;
            parte.dano = dividirParaBaixo(somado, 2) - jaCortado;
        }

        this.anotar("Metade do dano", this.total - inteiro, `${inteiro} ÷ 2`);
    }

    /** Soma a Fraqueza ao tipo, se ainda houver dano dele. */
    private somarFraqueza(parte: ParteGolpe): void {
        if (!parte.tipo || parte.dano === 0) return;

        const fraqueza = this.protecao.fraquezas?.[parte.tipo] ?? 0;

        parte.dano += fraqueza;
        this.anotar(nomearContraTipo("Fraqueza", parte.tipo), fraqueza);
    }

    /** Desconta a resistência ao tipo e, depois, a resistência a dano. */
    private descontarResistencias(parte: ParteGolpe): void {
        const { tipo } = parte;

        // O golpe só pode ignorar a resistência ao tipo.
        if (tipo) {
            // Um ajuste na mão pode deixá-la negativa. Aí ela não segura nada, mas também não fere.
            const inteira = Math.max(0, this.protecao.resistencias[tipo] ?? 0);
            const ignorada = Math.min(inteira, this.golpe.resistenciaIgnorada ?? 0);
            const detalhe = ignorada ? `${inteira} − ${ignorada} que o golpe ignora` : "";

            this.descontar(parte, inteira - ignorada, nomearContraTipo("Resistência", tipo), detalhe);
        }

        // A resistência a dano vale contra tudo, menos Mental.
        if (tipo !== TipoDanoEnum.MENTAL) {
            const lugar = tipo ? `em ${NOME_TIPO_DANO[tipo]}` : "no dano sem tipo";
            const detalhe = this.partes.length > 1 ? lugar : "";

            this.descontar(parte, this.protecao.resistenciaDano, "Resistência a dano", detalhe);
        }
    }

    /** Desconta as reduções fixas, que valem uma vez no golpe inteiro. */
    private descontarReducoes(): void {
        const inteiras = this.golpe.reducoes ?? 0;
        let resta = inteiras;

        for (const parte of this.partes) {
            const tirado = Math.min(resta, parte.dano);

            parte.dano -= tirado;
            resta -= tirado;
        }

        this.anotar("Reduções do golpe", resta - inteiras, resta > 0 ? `de ${inteiras}` : "");
    }

    /** Tira o que der. Se o dano acabar antes, a conta diz de quanto era o desconto. */
    private descontar(parte: ParteGolpe, valor: number, origem: string, detalhe: string): void {
        const tirado = Math.min(valor, parte.dano);
        const inteiro = tirado < valor ? `de ${valor}` : "";

        parte.dano -= tirado;
        this.anotar(origem, -tirado, [detalhe, inteiro].filter(Boolean).join(", "));
    }

    /** Escreve uma linha da conta. O que deu 0 não aparece. */
    private anotar(origem: string, valor: number, detalhe = ""): void {
        if (valor === 0) return;

        this.parcelas.push({ origem, valor, ...(detalhe && { detalhe }) });
    }
}
