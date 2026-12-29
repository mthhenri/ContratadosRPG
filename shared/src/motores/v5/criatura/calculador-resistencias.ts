import { dividirParaBaixo } from "../comum";
import { NOME_TIPO_DANO } from "../defesa/nomes";
import { TipoDanoEnum } from "../enums";
import {
    FRAQUEZA_EXTRA_MINIMA, NOME_SUBTIPO_DANO, PRECO_RESISTENCIA_DANO, type AlvoDano,
    type ProtecaoCriatura,
} from "./resistencias.dados";

// Calcula os pontos de Resistência de uma criatura e confere como o Mestre os gastou.
//
// Guia: "Resistências e Fraquezas".
export class CalculadorResistencias {
    constructor(private readonly nivel: number, private readonly protecao: ProtecaoCriatura) {}

    /** Pontos = 10 + 3 × Nível + o valor de cada Fraqueza depois da primeira. */
    calcularPontos(): number {
        const extras = this.protecao.fraquezas.slice(1);

        return extras.reduce((soma, { valor }) => soma + valor, 10 + 3 * this.nivel);
    }

    /** Custo = resistências + resistência a dano × 3 + imunidades. */
    calcularCusto(): number {
        const { imunidades = [], resistenciaDano = 0, resistencias } = this.protecao;

        // A resistência a um subtipo custa metade, para baixo.
        const porTipo = resistencias.reduce((soma, { subtipo, valor }) =>
            soma + (subtipo ? dividirParaBaixo(valor, 2) : valor), 0);

        // A imunidade a um subtipo custa 10 + Nível. A um tipo, o dobro.
        const porImunidade = imunidades.reduce((soma, { subtipo }) =>
            soma + (10 + this.nivel) * (subtipo ? 1 : 2), 0);

        return porTipo + resistenciaDano * PRECO_RESISTENCIA_DANO + porImunidade;
    }

    /** O que não fecha com o Guia. Nada disso impede de usar a criatura. */
    listarProblemas(): readonly string[] {
        return [
            ...this.conferirPontos(), ...this.conferirFraquezas(), ...this.conferirAlvos(),
        ];
    }

    /** As resistências e as imunidades não custam mais que os pontos. */
    conferirPontos(): readonly string[] {
        const custo = this.calcularCusto();
        const pontos = this.calcularPontos();

        return custo > pontos ? [`As resistências custam ${custo} pontos, e há ${pontos}.`] : [];
    }

    /** A primeira vale 10 + Nível ou mais. As outras, de 5 até 10 + Nível. */
    conferirFraquezas(): readonly string[] {
        const [primeira, ...extras] = this.protecao.fraquezas;
        const inteira = calcularFraqueza(this.nivel);

        if (!primeira) return ["Falta a Fraqueza obrigatória."];

        const problemas = primeira.valor < inteira
            ? [`A primeira Fraqueza precisa valer ${inteira} ou mais.`]
            : [];

        for (const extra of extras) {
            if (extra.valor < FRAQUEZA_EXTRA_MINIMA || extra.valor > inteira) {
                problemas.push(`A Fraqueza a ${nomearAlvo(extra)} vai de `
                    + `${FRAQUEZA_EXTRA_MINIMA} a ${inteira}.`);
            }
        }

        return problemas;
    }

    /** O mesmo dano não pode ser resistido e ferir mais. */
    conferirAlvos(): readonly string[] {
        const { fraquezas, imunidades = [], resistencias } = this.protecao;
        const problemas: string[] = [];

        for (const fraqueza of fraquezas) {
            // O tipo inteiro e um subtipo dele são alvos diferentes, e podem andar juntos.
            if ([...resistencias, ...imunidades].some((alvo) => ehMesmoAlvo(alvo, fraqueza))) {
                problemas.push(`Há resistência e Fraqueza a ${nomearAlvo(fraqueza)}.`);
            }
        }

        const tiposImunes = imunidades.filter(({ subtipo }) => !subtipo);

        // Imune ao tipo é imune a todos os subtipos: a Fraqueza a um deles nunca valeria.
        for (const fraqueza of fraquezas) {
            const imune = tiposImunes.find(({ tipo }) => tipo === fraqueza.tipo);

            if (imune && fraqueza.subtipo) {
                problemas.push(
                    `Há imunidade a ${nomearAlvo(imune)} e Fraqueza a ${nomearAlvo(fraqueza)}.`,
                );
            }
        }

        if (tiposImunes.length > 1) problemas.push("Só pode haver imunidade a um tipo.");

        if ([...resistencias, ...imunidades, ...fraquezas].some(ehMental)) {
            problemas.push("Criaturas não sofrem dano Mental.");
        }

        return problemas;
    }
}

/** Limite = 3 + Nível. Em cada tipo de um golpe, a soma das resistências não passa disso. */
export function calcularLimiteResistencia(nivel: number): number {
    return 3 + nivel;
}

/** Fraqueza = 10 + Nível. */
export function calcularFraqueza(nivel: number): number {
    return 10 + nivel;
}

/** "Químico" ou "Químico[Fogo]", como no Guia. */
export function nomearAlvo({ subtipo, tipo }: AlvoDano): string {
    return NOME_TIPO_DANO[tipo] + (subtipo ? `[${NOME_SUBTIPO_DANO[subtipo]}]` : "");
}

function ehMesmoAlvo(primeiro: AlvoDano, segundo: AlvoDano): boolean {
    return primeiro.tipo === segundo.tipo && primeiro.subtipo === segundo.subtipo;
}

function ehMental({ tipo }: AlvoDano): boolean {
    return tipo === TipoDanoEnum.MENTAL;
}
