import { describe, expect, it } from "vitest";

import { SAUDE_POR_CLASSE } from "../classes";
import { ClasseEnum, CondicaoEnum, NumeroAgenteEnum, PenalidadeEnergiaEnum } from "../enums";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { estaMachucado } from "./calculador-vida";
import {
    deveRepetirPenalidade, manterPenalidades, obterPenalidadeEnergia,
} from "./penalidades";
import { PENALIDADES_ENERGIA } from "./penalidades.dados";
import {
    calcularEnergiaMaxima, calcularEnergiaSemFragmentos, calcularFaixaEnergiaNegativa,
    calcularLimiteGasto, calcularPisoEnergia, calcularVidaMaxima, contarFaixasNegativas,
} from "./saude";

const { COMBATENTE, SUPORTE, ESPECIALISTA } = ClasseEnum;

describe("SAUDE_POR_CLASSE — livro, Energia e Subclasse", () => {
    it("tem a Energia das três classes como o livro escreve", () => {
        const texto = lerTexto("Energia e Limites de Energia");
        const nomes: [ClasseEnum, string][] = [
            [COMBATENTE, "Combatente"], [SUPORTE, "Suporte"], [ESPECIALISTA, "Especialista"],
        ];
        for (const [classe, nome] of nomes) {
            const { energiaBase, energiaProgressao } = SAUDE_POR_CLASSE[classe];
            expect(texto).toContain(`${nome} ${energiaBase} e ${energiaProgressao} + DES ÷ 3`);
        }
    });

    it.each([
        [ClasseEnum.EXPERIMENTO_BESTIAL, COMBATENTE],
        [ClasseEnum.EXPERIMENTO_ARTIFICIAL, ESPECIALISTA],
        [ClasseEnum.EXPERIMENTO_HIBRIDO, SUPORTE],
    ])("%s tem a Base de %s e +1 nas duas Progressões", (experimento, origem) => {
        const base = SAUDE_POR_CLASSE[origem];
        expect(SAUDE_POR_CLASSE[experimento]).toEqual({
            ...base,
            vidaProgressao: base.vidaProgressao + 1,
            energiaProgressao: base.energiaProgressao + 1,
        });
    });
});

describe("calcularVidaMaxima — livro, Vida", () => {
    it("dá 97 no exemplo do livro: Combatente de Nível 7 com Vigor 4", () => {
        expect(calcularVidaMaxima({ classe: COMBATENTE, nivel: 7, vigor: 4 }).total).toBe(97);
    });

    it.each([[3, 87], [-1, 61], [0, 71]])(
        "arredonda dentro do ganho por Nível: Vigor %i dá %i", (vigor, vida) => {
            expect(calcularVidaMaxima({ classe: COMBATENTE, nivel: 7, vigor }).total).toBe(vida);
        });

    it("cobre as pontas: Nível 0 e Nível 20", () => {
        expect(calcularVidaMaxima({ classe: ESPECIALISTA, nivel: 0, vigor: 0 }).total).toBe(30);
        expect(calcularVidaMaxima({ classe: COMBATENTE, nivel: 20, vigor: 6 }).total).toBe(188);
    });

    it("multiplica pelo Nível o bônus por Nível, como o do Tanque", () => {
        const bonus = [{ numero: NumeroAgenteEnum.VIDA_POR_NIVEL, origem: "Tanque", valor: 1 }];
        const conta = calcularVidaMaxima({ classe: COMBATENTE, nivel: 7, vigor: 4, bonus });
        expect(conta.total).toBe(104);
        expect(conta.parcelas.at(-1))
            .toEqual({ origem: "Tanque", valor: 7, detalhe: "7 Níveis × 1" });
    });
});

describe("calcularEnergiaMaxima — livro, Energia e Limites de Energia", () => {
    const base = { classe: COMBATENTE, nivel: 7, destreza: 6 };

    it("dá 50 no exemplo do livro: Combatente de Nível 7 com Destreza 6", () => {
        expect(calcularEnergiaMaxima(base).total).toBe(50);
    });

    it("cobre Destreza negativa e Nível 0", () => {
        expect(calcularEnergiaMaxima({ ...base, destreza: -1 }).total).toBe(15);
        expect(calcularEnergiaMaxima({ ...base, nivel: 0, destreza: 0 }).total).toBe(10);
    });

    it("desconta os fragmentos até o piso, e o piso não segura o ajuste", () => {
        expect(calcularEnergiaMaxima({ ...base, custoFragmentos: 12 }).total).toBe(38);
        expect(calcularPisoEnergia(7)).toBe(4);
        expect(calcularEnergiaMaxima({ ...base, custoFragmentos: 90 }).total).toBe(4);
        expect(calcularEnergiaSemFragmentos({ ...base, custoFragmentos: 90 })).toBe(50);
        const ajustes = [{ numero: NumeroAgenteEnum.ENERGIA_MAXIMA, diferenca: -2 }];
        expect(calcularEnergiaMaxima({ ...base, custoFragmentos: 90, ajustes }).total).toBe(2);
    });
});

describe("calcularLimiteGasto — livro, Limite de Gasto", () => {
    it("dá 9 no Nível 7, 2 no Nível 0 e 22 no Nível 20", () => {
        expect([7, 0, 20].map((nivel) => calcularLimiteGasto({ nivel }).total)).toEqual([9, 2, 22]);
    });

    it("soma o bônus antes do corte, que nunca passa de 2 para baixo", () => {
        const bonus = [{ numero: NumeroAgenteEnum.LIMITE_GASTO, origem: "Bônus", valor: 2 }];
        expect(calcularLimiteGasto({ nivel: 7, bonus, corteSanidade: 6 }).total).toBe(5);
        expect(calcularLimiteGasto({ nivel: 1, corteSanidade: 6 }).total).toBe(2);
    });

    it("leva o Ofegante até 1", () => {
        expect(calcularLimiteGasto({ nivel: 0, ofegantes: 3 }).total).toBe(1);
        expect(calcularLimiteGasto({ nivel: 7, ofegantes: 2 }).total).toBe(7);
    });
});

describe("Energia negativa — livro, Energia Negativa", () => {
    it("conta uma penalidade por faixa completa de 2 + Nível", () => {
        expect(calcularFaixaEnergiaNegativa(7)).toBe(9);
        const contar = (energiaAtual: number, nivel: number): number =>
            contarFaixasNegativas({ energiaAtual, nivel });
        expect([0, -1, -2, -3, -4].map((energia) => contar(energia, 0))).toEqual([0, 0, 1, 1, 2]);
        expect([-8, -9, -18].map((energia) => contar(energia, 7))).toEqual([0, 1, 2]);
    });

    it("tem as 12 penalidades do livro, na ordem do dado", () => {
        const [tabela] = lerTabelas(lerSecao("Energia Negativa"));
        const doLivro = tabela.slice(1).map(([, nome]) => nome
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/ /g, "_"));
        const doMotor = doLivro.map((_, indice) => obterPenalidadeEnergia(indice + 1));
        expect(doMotor).toEqual(doLivro);
        expect(Object.values(PenalidadeEnergiaEnum)).toHaveLength(12);
        expect(() => obterPenalidadeEnergia(13)).toThrow(RangeError);
    });

    it("chama cada penalidade pelo nome do livro", () => {
        const [tabela] = lerTabelas(lerSecao("Energia Negativa"));
        for (const [dado, nome] of tabela.slice(1)) {
            expect(PENALIDADES_ENERGIA[obterPenalidadeEnergia(Number(dado))].nome).toBe(nome);
        }
    });
});

describe("penalidades — livro, Repetição e Recuperando", () => {
    const { CAIMBRA, FRAGIL, PRESSAO_BAIXA } = PenalidadeEnergiaEnum;

    it("a que é condição rola de novo em quem já está nela; a de valor se acumula", () => {
        expect(deveRepetirPenalidade(FRAGIL, [CondicaoEnum.FRAGIL])).toBe(true);
        expect(deveRepetirPenalidade(FRAGIL, [CondicaoEnum.EXPOSTO])).toBe(false);
        expect(deveRepetirPenalidade(PRESSAO_BAIXA, [CondicaoEnum.INCONSCIENTE])).toBe(true);
        expect(deveRepetirPenalidade(CAIMBRA, [CondicaoEnum.FRAGIL])).toBe(false);
    });

    it("sair de uma faixa tira a penalidade mais funda primeiro", () => {
        expect(manterPenalidades([CAIMBRA, FRAGIL, CAIMBRA], 1)).toEqual([CAIMBRA]);
        expect(manterPenalidades([CAIMBRA], 2)).toEqual([CAIMBRA]);
        expect(manterPenalidades([CAIMBRA], 0)).toEqual([]);
    });
});

describe("estaMachucado", () => {
    it("só abaixo da metade: na metade exata, ainda não está", () => {
        expect(estaMachucado({ vidaAtual: 50, vidaMaxima: 100 })).toBe(false);
        expect(estaMachucado({ vidaAtual: 49, vidaMaxima: 100 })).toBe(true);
        expect(estaMachucado({ vidaAtual: 48, vidaMaxima: 97 })).toBe(true);
    });
});
