import { describe, expect, it } from "vitest";

import { calcularMaximo, escreverFormula } from "../comum";
import { calcularResistencias } from "../defesa";
import {
    DescansoEnum, HabilidadeEnum, ItemEnum, LocalDescansoEnum, NumeroAgenteEnum,
} from "../enums";
import { ITENS } from "../equipamento";
import { calcularLimiteGasto } from "../saude";
import { criarAtributos } from "../_livro/atributos";
import { lerLivro, lerSecao, lerTabelas } from "../_livro/livro";
import { calcularCura, ITENS_CURA, listarBonusItensAtivos } from "./cura";
import {
    calcularMultiplicadoresDescanso, calcularPrecoRefeitorio, calcularRecuperacao,
    calcularUnidadesDescanso, DESCANSO_NA_BASE, DESCANSOS, ENERGETICOS, REFEICOES,
} from "./descanso";
import { DT_MEDICINA, ITENS_TOMADOS } from "./tomados";

const { CURTO, MEDIO, LONGO } = DescansoEnum;

describe("descanso — livro, Descanso", () => {
    it("as tabelas são as do livro", () => {
        const [tabela] = lerTabelas(lerSecao("Descanso"));
        expect(Object.values(DESCANSOS).map(({ energia, vida }) =>
            [`${energia}×`, vida ? `${vida}×` : "—"])).toEqual(
            tabela.slice(1).map((linha) => linha.slice(2)));
        const [base] = lerTabelas(lerSecao("Descanso na Base"));
        expect(Object.values(DESCANSO_NA_BASE).map(({ energia, vida }) =>
            [`+${energia}×`, `+${vida}×`])).toEqual(base.slice(1).map((linha) => linha.slice(1)));
    });

    it("médio insalubre, Nível 7 e Vigor 3: 27 de Energia e 0 de Vida", () => {
        const { energia, vida } = calcularUnidadesDescanso({ nivel: 7, vigor: 3 });
        expect([energia.total, vida.total]).toEqual([9, 16]);
        const vezes = calcularMultiplicadoresDescanso({ tipo: MEDIO, insalubre: true });
        expect([vezes.energia * energia.total, vezes.vida * vida.total]).toEqual([27, 0]);
    });

    it("na Base, segue o exemplo do Nível 7 com Destreza 6 e Vigor 4", () => {
        const { energia, vida } = calcularUnidadesDescanso({ nivel: 7, vigor: 4 });
        const descansar = (local: LocalDescansoEnum): readonly number[] => {
            const vezes = calcularMultiplicadoresDescanso({
                tipo: MEDIO, local, confortavel: true,
            });
            const recuperar = (unidade: number, multiplicador: number, maxima: number): number =>
                calcularRecuperacao({ atual: 0, maxima, unidade, multiplicador });
            return [
                recuperar(energia.total, vezes.energia, 50), recuperar(vida.total, vezes.vida, 97),
            ];
        };
        expect(descansar(LocalDescansoEnum.ALOJAMENTO)).toEqual([50, 38]);
        expect(descansar(LocalDescansoEnum.ENFERMARIA)).toEqual([45, 57]);
    });

    it("cada modificador vale 1×, e o multiplicador não fica abaixo de 0", () => {
        const somar = calcularMultiplicadoresDescanso;
        expect(somar({ tipo: LONGO, confortavel: true, equipamentoDescanso: true }))
            .toEqual({ energia: 10, vida: 5 });
        expect(somar({ tipo: LONGO, interrompido: true })).toEqual({ energia: 7, vida: 2 });
        expect(somar({ tipo: MEDIO, insalubre: true, interrompido: true }))
            .toEqual({ energia: 2, vida: 0 });
    });

    it("no curto, só a Refeição Proteica dá Vida, e a Completa não vale", () => {
        const comer = (refeicao: ItemEnum, tipo = CURTO) =>
            calcularMultiplicadoresDescanso({ tipo, refeicao });
        expect(comer(ItemEnum.REFEICAO)).toEqual({ energia: 3, vida: 0 });
        expect(comer(ItemEnum.RACAO_ENERGETICA)).toEqual({ energia: 4, vida: 0 });
        expect(comer(ItemEnum.REFEICAO_PROTEICA)).toEqual({ energia: 2, vida: 1 });
        for (const atrapalho of [{ insalubre: true }, { interrompido: true }]) {
            expect(calcularMultiplicadoresDescanso({
                tipo: CURTO, refeicao: ItemEnum.REFEICAO_PROTEICA, ...atrapalho,
            }).vida).toBe(0);
        }
        expect(comer(ItemEnum.REFEICAO_COMPLETA)).toEqual({ energia: 2, vida: 0 });
        expect(comer(ItemEnum.REFEICAO_COMPLETA, MEDIO)).toEqual({ energia: 6, vida: 3 });
        expect(comer(ItemEnum.REFEICAO_PROTEICA, MEDIO)).toEqual({ energia: 4, vida: 3 });
        expect(Object.keys(REFEICOES)).toHaveLength(4);
    });

    it("a Força Interior não mexe na unidade; o Sustento Desperto, sim", () => {
        const medir = (numero: NumeroAgenteEnum): number => calcularUnidadesDescanso({
            nivel: 7, vigor: 0, bonus: [{ numero, origem: "Bônus", valor: 3 }],
        }).energia.total;
        expect(medir(NumeroAgenteEnum.LIMITE_GASTO)).toBe(9);
        expect(medir(NumeroAgenteEnum.UNIDADE_ENERGIA)).toBe(12);
        expect(calcularUnidadesDescanso({ nivel: 0, vigor: -2 }).vida.total).toBe(0);
    });

    it("recupera a partir da Energia negativa e nunca tira de quem já passou do máximo", () => {
        const recuperar = (atual: number): number =>
            calcularRecuperacao({ atual, maxima: 50, unidade: 9, multiplicador: 8 });
        expect([recuperar(-30), recuperar(0), recuperar(60)]).toEqual([72, 50, 0]);
    });

    it("no Refeitório, a refeição custa metade: D$ 25 e D$ 100", () => {
        const { REFEICAO, REFEICAO_COMPLETA } = ItemEnum;
        expect([REFEICAO, REFEICAO_COMPLETA].map((item) =>
            calcularPrecoRefeitorio(ITENS[item].custo))).toEqual([25, 100]);
    });

    it("os Energéticos recuperam o que o livro diz", () => {
        const tabela = lerTabelas(lerSecao("Consumíveis"))[0];
        for (const [item, { multiplicador, turnos }] of Object.entries(ENERGETICOS)) {
            const efeito = tabela.find(([nome]) => nome === ITENS[item as ItemEnum].nome)!.at(-1);
            const unidade = multiplicador > 1 ? `${multiplicador} × (2 + Nível)` : "2 + Nível";
            expect(efeito).toContain(`Recupera ${unidade} de Energia`);
            expect(efeito!.includes("próximos 4 turnos")).toBe(turnos === 4);
        }
    });
});

describe("calcularCura — livro, Itens Medicinais", () => {
    const { CURANDEIRO, COMPETENTE, PRIMEIROS_SOCORROS, FLUIDO_MEDICINAL } = HabilidadeEnum;
    const atributos = criarAtributos({ MEDICINA: 6, VIGOR: 4 });
    const escrever = (item: ItemEnum, extra: object = {}): string =>
        escreverFormula(calcularCura({ item, atributos, ...extra }));

    it("os itens de cura são os do livro", () => {
        const [tabela] = lerTabelas(lerSecao("Itens de Cura"));
        expect(Object.keys(ITENS_CURA)).toHaveLength(tabela.length - 1);
        Object.entries(ITENS_CURA).forEach(([item, cura], indice) => {
            const [nome, , , , efeito] = tabela[indice + 1];
            expect(ITENS[item as ItemEnum].nome).toBe(nome);
            const { dados, multiplicadorMedicina: vezes, dt, testeMorrendo } = cura;
            const medicina = vezes === 0 ? "" : ` + Medicina${vezes > 1 ? ` × ${vezes}` : ""}`;
            expect(efeito).toContain(
                `Recupera ${dados.quantidade}D${dados.faces}${medicina} de Vida.`);
            expect(efeito.includes("Medicina DT")).toBe(dt !== null);
            if (dt) expect(efeito).toContain(`(Medicina DT ${dt})`);
            expect(efeito.includes("Morrendo")).toBe(Boolean(testeMorrendo));
            if (!testeMorrendo) return;
            const { dados: ganhos, valor } = testeMorrendo;
            expect(efeito).toContain(`+${ganhos} dado${ganhos > 1 ? "s" : ""} e +${valor} no teste`);
        });
    });

    it("segue a falha do livro: 8D12 + Med × 3 vira 8D10 + Med × 2, e a Pomada, 3D6", () => {
        expect(escrever(ItemEnum.UNIDADE_MEDICA_PORTATIL)).toBe("8D12 + 18");
        expect(escrever(ItemEnum.UNIDADE_MEDICA_PORTATIL, { falha: true })).toBe("8D10 + 12");
        expect(escrever(ItemEnum.POMADA_MEDICA, { falha: true })).toBe("3D6");
        expect(escrever(ItemEnum.BANDAGEM, { falha: true })).toBe("2D4");
    });

    it("sobe degrau e, no D12, soma o atributo; o crítico maximiza só os dados", () => {
        const habilidades = [CURANDEIRO, COMPETENTE, PRIMEIROS_SOCORROS];
        expect(escrever(ItemEnum.KIT_MEDICO, { habilidades })).toBe("4D12 + 30");
        expect(escrever(ItemEnum.UNIDADE_MEDICA_PORTATIL, { habilidades })).toBe("8D12 + 42");
        const cura = calcularCura({ item: ItemEnum.KIT_MEDICO, atributos, habilidades });
        expect(calcularMaximo(cura)).toBe(78);
        expect(escrever(ItemEnum.SPRAY_MEDICINAL, { habilidades: [FLUIDO_MEDICINAL] }))
            .toBe("1D12 + 4");
    });

    it("com Medicina negativa, a habilidade para em 0, e o item, não", () => {
        const fraco = { atributos: criarAtributos({ MEDICINA: -1, VIGOR: -1 }) };
        const habilidades = [COMPETENTE, PRIMEIROS_SOCORROS];
        expect(escrever(ItemEnum.BANDAGEM, { ...fraco, habilidades })).toBe("2D6");
        expect(escrever(ItemEnum.POMADA_MEDICA, { ...fraco, habilidades })).toBe("3D8 − 1");
        expect(escrever(ItemEnum.SPRAY_MEDICINAL, {
            ...fraco, habilidades: [CURANDEIRO, FLUIDO_MEDICINAL],
        })).toBe("1D12");
    });

    it("o Esterilizante acumula, e a falha desce antes de subir", () => {
        const habilidades = [CURANDEIRO];
        expect(escrever(ItemEnum.BANDAGEM, { habilidades, esterilizante: true })).toBe("2D10");
        expect(escrever(ItemEnum.KIT_MEDICO, { habilidades, esterilizante: true }))
            .toBe("4D12 + 18");
        expect(escrever(ItemEnum.KIT_MEDICO, { habilidades, falha: true })).toBe("4D10 + 6");
        expect(() => escrever(ItemEnum.MORFINA)).toThrow(RangeError);
    });
});

describe("listarBonusItensAtivos — livro, Outros Itens Medicinais", () => {
    it("soma as resistências por fora e o limite de gasto da Carga Vital", () => {
        const bonus = listarBonusItensAtivos({
            itens: [
                ItemEnum.ESTIMULANTE_POTENTE, ItemEnum.SOLUCAO_ENERGIZANTE,
                ItemEnum.SUPRESSOR_COGNITIVO, ItemEnum.CARGA_VITAL, ItemEnum.BANDAGEM,
            ],
            nivel: 6, atributos: criarAtributos({ VIGOR: 5, VONTADE: 3 }),
        });
        const { dano, tipos } = calcularResistencias({ bonus });
        expect([dano.total, tipos.MENTAL.total]).toEqual([12, 2]);
        expect(calcularLimiteGasto({ nivel: 6, bonus }).total).toBe(13);
        expect(listarBonusItensAtivos({
            itens: [ItemEnum.SUPRESSOR_COGNITIVO], nivel: 0,
            atributos: criarAtributos({ VONTADE: -1 }),
        })[0].valor).toBe(0);
    });
});

describe("itens tomados — livro, Outros Itens Medicinais e Consumíveis", () => {
    const obterLinha = (item: ItemEnum): string => lerLivro()
        .find((linha) => linha.startsWith(`| **${ITENS[item].nome}**`)) ?? "";

    it("a DT de Medicina é a do livro", () => {
        for (const [item, dt] of Object.entries(DT_MEDICINA)) {
            expect(obterLinha(item as ItemEnum), item).toContain(`DT ${dt}`);
        }
    });

    it("a duração e o Cansado do fim são os do livro", () => {
        for (const [item, { cansado, duracao }] of Object.entries(ITENS_TOMADOS)) {
            const linha = obterLinha(item as ItemEnum);
            if (duracao.dados.length > 0) expect(linha, item).toContain(escreverFormula(duracao));
            if (cansado > 0) expect(linha, item).toMatch(new RegExp(`Cansado.*${cansado} turno`));
        }
    });
});
