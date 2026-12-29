import { ATRIBUTOS, NOME_ATRIBUTO } from "../atributos";
import { TenacidadeEnum } from "../enums";
import { obterNivelCriatura, type Criatura } from "./calculador-criatura";
import { NIVEL_MAXIMO_CRIATURA, TENACIDADES } from "./criatura.dados";

// Confere o que o Mestre distribuiu numa criatura. Só avisa: a ficha funciona do mesmo jeito.
//
// As resistências são conferidas pelo `CalculadorResistencias`, e cada ataque, pelo
// `CalculadorAtaqueCriatura`.
//
// Guia: "Atributos", "Vida e Tenacidade" e "A Ameaça por Nível".
export class ConferidorCriatura {
    constructor(private readonly criatura: Criatura) {}

    /** O que não fecha com o Guia. */
    listarProblemas(): readonly string[] {
        return [...this.conferirBase(), ...this.conferirAtributos()];
    }

    private conferirBase(): readonly string[] {
        const { efetivo, multiplicador, nivel, tenacidade } = this.criatura;
        const problemas: string[] = [];

        if (nivel < 0 || nivel > NIVEL_MAXIMO_CRIATURA) {
            problemas.push(`O Nível vai de 0 a ${NIVEL_MAXIMO_CRIATURA}.`);
        }

        if (efetivo < 1) problemas.push("O Efetivo é 1 ou mais.");

        const minimo = TENACIDADES[TenacidadeEnum.ABSOLUTA].multiplicador;

        if (tenacidade === TenacidadeEnum.ABSOLUTA && (multiplicador ?? minimo) < minimo) {
            problemas.push(`A Tenacidade Absoluta multiplica a Vida por ${minimo} ou mais.`);
        }

        return problemas;
    }

    /** Pontos que sobram não são problema: o Guia deixa ignorá-los. */
    private conferirAtributos(): readonly string[] {
        const { atributos, nivel } = this.criatura;
        const { limite, pontos } = obterNivelCriatura(nivel);

        const usados = ATRIBUTOS.reduce((soma, atributo) => soma + atributos[atributo], 0);
        const estouro = usados > pontos
            ? [`Os atributos somam ${usados} pontos, e há ${pontos}.`]
            : [];

        const fora = ATRIBUTOS
            .filter((atributo) => atributos[atributo] < 0 || atributos[atributo] > limite)
            .map((atributo) => `${NOME_ATRIBUTO[atributo]} vai de 0 a ${limite}.`);

        return [...estouro, ...fora];
    }
}
