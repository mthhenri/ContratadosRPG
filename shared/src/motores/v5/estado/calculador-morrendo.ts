import { GrauLesaoEnum } from "../enums";

// Como o agente caiu em Morrendo.
export interface Queda {
    // A lesão do golpe que o derrubou. Lesão antiga não conta.
    readonly lesao?: GrauLesaoEnum | null;

    // A DT em que ele parou, se já esteve em Morrendo nesta mesma cena.
    readonly proximaDt?: number;
}

// O que saiu no teste de Vigor.
export interface TesteMorrendo {
    readonly total: number;
    readonly critico: boolean;
}

export type ResultadoMorrendo = "ACORDA" | "RESISTE" | "MORRE";

const DT_PRIMEIRO_TESTE = 5;
const DT_POR_TURNO = 5;

// Quanto a lesão do golpe soma na DT inicial.
const DT_POR_LESAO: Readonly<Record<GrauLesaoEnum, number>> = {
    [GrauLesaoEnum.LEVE]: 5,
    [GrauLesaoEnum.GRAVE]: 10,
    [GrauLesaoEnum.MORTAL]: 15,
};

// Calcula a DT de cada turno em Morrendo e diz o que acontece com quem testa.
//
// Livro: "Zerando a Vida e Morrendo".
export class CalculadorMorrendo {
    constructor(private readonly queda: Queda) {}

    /** DT inicial = 5 + lesão do golpe. Quem cai de novo na mesma cena parte de onde parou. */
    calcularDtInicial(): number {
        const { lesao, proximaDt = DT_PRIMEIRO_TESTE } = this.queda;

        return proximaDt + (lesao ? DT_POR_LESAO[lesao] : 0);
    }

    /** DT do turno = DT inicial + 5 por turno depois do 1º. O teste extra por dano usa a mesma. */
    calcularDt(turno: number): number {
        return this.calcularDtInicial() + DT_POR_TURNO * (turno - 1);
    }

    /** Abaixo da DT ele morre, mesmo com um crítico. O crítico só acorda quem a alcançou. */
    avaliarTeste(turno: number, { total, critico }: TesteMorrendo): ResultadoMorrendo {
        if (total < this.calcularDt(turno)) return "MORRE";

        return critico ? "ACORDA" : "RESISTE";
    }
}
