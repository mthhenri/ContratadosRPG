import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { GUIA_NIVEIS, GUIA_TESTES, GUIA_VD } from "../_livro/guia";
import type { Atributos } from "../atributos";
import {
    AtributoEnum, ModuloFragmentoEnum, RegeneracaoEnum, TamanhoCriaturaEnum, TenacidadeEnum,
} from "../enums";
import {
    CalculadorCriatura, obterNivelCriatura, sugerirDeslocamento, type Criatura,
} from "./calculador-criatura";
import { ConferidorCriatura } from "./conferidor-criatura";
import { TAMANHOS_CRIATURA } from "./criatura.dados";

const { DESTREZA, LUTA, SENTIDOS, VIGOR } = AtributoEnum;

/** Uma criatura de Nível 7 feita para cinco agentes, a dos exemplos do Guia. */
function criarCriatura(
    parcial: Partial<Omit<Criatura, "atributos">> = {}, atributos: Partial<Atributos> = {},
): Criatura {
    return {
        nivel: 7, efetivo: 5, tenacidade: TenacidadeEnum.PADRAO, ...parcial,
        atributos: criarAtributos(atributos),
    };
}

function criarMotor(...criatura: Parameters<typeof criarCriatura>): CalculadorCriatura {
    return new CalculadorCriatura(criarCriatura(...criatura));
}

describe("CalculadorCriatura — Guia, A Ameaça por Nível", () => {
    it("segue a tabela nos 21 Níveis", () => {
        expect(GUIA_NIVEIS).toHaveLength(21);

        GUIA_NIVEIS.forEach(([pontos, limite, defesa, vida], nivel) => {
            const motor = criarMotor({ nivel }, { [VIGOR]: 0 });

            expect(obterNivelCriatura(nivel)).toEqual({ pontos, limite, defesa });
            expect(motor.obterDefesa()).toBe(defesa);
            expect(motor.calcularVidaAgente()).toBe(vida);
        });
    });

    it("fora da tabela, vale a linha da ponta", () => {
        expect(obterNivelCriatura(-1).defesa).toBe(18);
        expect(obterNivelCriatura(21).defesa).toBe(48);
    });
});

describe("VD — Guia, Nível, Efetivo e Valor de Desafio", () => {
    it("segue a Tabela de VD inteira", () => {
        const calculada = GUIA_VD.map((linha, nivel) => linha.map((_, indice) =>
            criarMotor({ nivel, efetivo: indice + 1 }).calcularVd()));

        expect(calculada).toEqual(GUIA_VD);
    });

    it("acima de 6, soma metade do Nível por agente além de cinco", () => {
        // Nível 7: 35 da coluna 5 + 3,5 × 3 = 45,5.
        expect(criarMotor({ efetivo: 8 }).calcularVd()).toBe(45);
    });
});

describe("Testes e DTs — Guia", () => {
    it("Nível 7 e Luta 6 rolam 4D20 + 10, com DT 23", () => {
        const motor = criarMotor({}, { [LUTA]: 6 });

        expect(motor.montarTeste(LUTA)).toEqual({ dados: 4, valorFixo: 10 });
        expect(motor.calcularDt(LUTA)).toBe(23);
    });

    it("segue os Números Prontos dos atributos Fortes e Bons", () => {
        const testar = (nivel: number, valor: number): readonly [string, number] => {
            const motor = criarMotor({ nivel }, { [LUTA]: valor });
            const { dados, valorFixo } = motor.montarTeste(LUTA);

            return [`${dados}D20+${valorFixo}`, motor.calcularDt(LUTA)];
        };

        GUIA_TESTES.forEach(([forte, testeForte, dtForte, bom, testeBom, dtBom], nivel) => {
            expect(testar(nivel, forte)).toEqual([testeForte, dtForte]);
            expect(testar(nivel, bom)).toEqual([testeBom, dtBom]);
        });
    });
});

describe("Vida — Guia, Vida e Tenacidade", () => {
    it("Nível 7 e Vigor 3 dão 925 para cinco agentes e 370 para dois", () => {
        expect(criarMotor({}, { [VIGOR]: 3 }).calcularVida()).toBe(925);
        expect(criarMotor({ efetivo: 2 }, { [VIGOR]: 3 }).calcularVida()).toBe(370);
    });

    it.each([
        [TenacidadeEnum.DESCARTAVEL, 231],
        [TenacidadeEnum.QUEBRADICA, 693],
        [TenacidadeEnum.PADRAO, 925],
        [TenacidadeEnum.ROBUSTA, 1387],
        [TenacidadeEnum.RESISTENTE, 1850],
        [TenacidadeEnum.IMPLACAVEL, 2775],
        [TenacidadeEnum.ABSOLUTA, 3700],
    ])("a Tenacidade %s multiplica no fim, para baixo: %i", (tenacidade, vida) => {
        expect(criarMotor({ tenacidade }, { [VIGOR]: 3 }).calcularVida()).toBe(vida);
    });

    it("só a Absoluta aceita outro multiplicador, e nunca abaixo de 4", () => {
        const calcular = (tenacidade: TenacidadeEnum, multiplicador: number): number =>
            criarMotor({ tenacidade, multiplicador }, { [VIGOR]: 3 }).calcularVida();

        expect(calcular(TenacidadeEnum.ABSOLUTA, 6)).toBe(5550);
        expect(calcular(TenacidadeEnum.ABSOLUTA, 2)).toBe(3700);
        expect(calcular(TenacidadeEnum.PADRAO, 6)).toBe(925);
    });
});

describe("Regeneração Natural — Guia", () => {
    it.each([
        [RegeneracaoEnum.RESIDUAL, 46, 92],
        [RegeneracaoEnum.MODERADA, 92, 185],
        [RegeneracaoEnum.ALTA, 138, 277],
        [RegeneracaoEnum.IMPARAVEL, 231, 462],
    ])("%s devolve %i por turno, e %i quando depende de uma condição", (tipo, sempre, dobro) => {
        const motor = criarMotor({}, { [VIGOR]: 3 });

        expect(motor.calcularRegeneracao(tipo)).toBe(sempre);
        expect(motor.calcularRegeneracao(tipo, true)).toBe(dobro);
    });
});

describe("o resto da ficha — Guia", () => {
    it("contra-ataca só com Luta no limite do Nível", () => {
        expect(criarMotor({}, { [LUTA]: 6 }).podeContraAtacar()).toBe(true);
        expect(criarMotor({}, { [LUTA]: 5 }).podeContraAtacar()).toBe(false);
        expect(criarMotor({ nivel: 10 }, { [LUTA]: 6 }).podeContraAtacar()).toBe(false);
    });

    it("rola a Iniciativa com a Destreza em D6 e rerola até os Sentidos", () => {
        const motor = criarMotor({}, { [DESTREZA]: 6, [SENTIDOS]: 5 });

        expect(motor.montarIniciativa()).toEqual({ dados: [{ quantidade: 6, faces: 6 }], fixo: 0 });
        expect(motor.contarRerolagens()).toBe(5);
    });

    it("contê-la pede o dobro do Efetivo, contra 10 + Nível", () => {
        expect(criarMotor({ nivel: 5 }).calcularContencao()).toEqual({ objetivo: 10, dt: 15 });
    });

    it("deixa o Módulo do Nível, e a Descartável não deixa nenhum", () => {
        expect(criarMotor().obterModuloFragmento()).toBe(ModuloFragmentoEnum.V);
        expect(criarMotor({ tenacidade: TenacidadeEnum.DESCARTAVEL }).obterModuloFragmento())
            .toBeNull();
    });

    it("sugere o deslocamento pela Destreza", () => {
        const sugerir = (destreza: number): readonly number[] => {
            const { maximo, minimo } = sugerirDeslocamento(destreza);

            return [minimo, maximo];
        };

        expect([-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(sugerir)).toEqual([
            [4, 6], [4, 6], [7, 9], [7, 9], [10, 12], [10, 12], [13, 16], [13, 16], [17, 20],
            [17, 20], [21, 25], [21, 25], [21, 25],
        ]);
    });

    it("segue a tabela de Porte: lado e alcance natural", () => {
        const portes = Object.values(TamanhoCriaturaEnum)
            .map((porte) => TAMANHOS_CRIATURA[porte])
            .map(({ alcanceNatural, lado }) => [lado, alcanceNatural]);

        expect(portes).toEqual([[1, 1], [1, 1], [2, 1], [3, 2], [5, 3], [8, 4], [12, 5]]);
    });
});

describe("ConferidorCriatura — Guia, Atributos", () => {
    /** Reparte os valores entre os dez atributos, na ordem do livro. */
    function repartir(nivel: number, ...valores: readonly number[]): readonly string[] {
        const atributos = Object.fromEntries(
            Object.values(AtributoEnum).map((atributo, indice) => [atributo, valores[indice]]),
        );

        return new ConferidorCriatura(criarCriatura({ nivel }, atributos)).listarProblemas();
    }

    it("aceita os dois exemplos: 37 pontos no Nível 7 e 70 no Nível 20", () => {
        expect(repartir(7, 6, 6, 6, 5, 4, 3, 3, 2, 1, 1)).toEqual([]);
        expect(repartir(20, 10, 10, 10, 9, 8, 7, 6, 4, 3, 3)).toEqual([]);
    });

    it("avisa quando passa dos pontos ou do limite", () => {
        expect(repartir(7, 7, 6, 6, 5, 4, 3, 3, 2, 1, 1)).toEqual([
            "Os atributos somam 38 pontos, e há 37.", "Destreza vai de 0 a 6.",
        ]);
        expect(repartir(7, -1, 6, 6, 5, 4, 3, 3, 2, 1, 1)).toEqual(["Destreza vai de 0 a 6."]);
    });

    it("avisa sobre o Nível, o Efetivo e a Absoluta", () => {
        const conferir = (parcial: Partial<Criatura>): readonly string[] =>
            new ConferidorCriatura({ ...criarCriatura(), ...parcial }).listarProblemas();

        expect(conferir({ nivel: 21 })).toEqual(["O Nível vai de 0 a 20."]);
        expect(conferir({ efetivo: 0 })).toEqual(["O Efetivo é 1 ou mais."]);
        expect(conferir({ tenacidade: TenacidadeEnum.ABSOLUTA })).toEqual([]);
        expect(conferir({ tenacidade: TenacidadeEnum.ABSOLUTA, multiplicador: 3 }))
            .toEqual(["A Tenacidade Absoluta multiplica a Vida por 4 ou mais."]);
    });
});
