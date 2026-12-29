import { describe, expect, it } from "vitest";

import { GUIA_AREAS, GUIA_CADENCIAS, GUIA_DANOS, GUIA_NIVEIS } from "../_livro/guia";
import { calcularMaximo, type FormulaDto } from "../comum";
import { AlcanceEnum, CadenciaEnum, CondicaoEnum, TipoAcaoEnum } from "../enums";
import { CONDICOES } from "../estado";
import { PRECOS_CONDICAO } from "./ataques.dados";
import {
    CalculadorAtaqueCriatura, contarBases, contarBasesCarregadas, montarAtaquePronto,
    type AtaqueCriatura, type Atacante,
} from "./calculador-ataque-criatura";

const { DUPLA, FRENETICA, SINGULAR, TRIPLICE } = CadenciaEnum;
const { HESITANTE, IMOBILIZADO, SANGRAMENTO } = CondicaoEnum;

/** Um ataque de Nível 7, Singular, sem dados, no que não for informado. */
function criarMotor(
    ataque: Partial<AtaqueCriatura> = {}, criatura: Partial<Atacante> = {},
): CalculadorAtaqueCriatura {
    return new CalculadorAtaqueCriatura(
        { nivel: 7, cadencia: SINGULAR, ...criatura }, { bases: 2, dados: [], ...ataque },
    );
}

function criarDados(quantidade: number, faces: number): AtaqueCriatura["dados"] {
    return [{ quantidade, faces }];
}

/** "4D10+24", como nas tabelas do Guia. */
function escrever({ dados, fixo }: FormulaDto): string {
    return `${dados.map(({ faces, quantidade }) => `${quantidade}D${faces}`).join("+")}+${fixo}`;
}

describe("comprar o dano — Guia, Ataques e Dano", () => {
    it.each([
        [3, 20, "3D20+14"], [4, 10, "4D10+24"], [2, 10, "2D10+34"], [4, 12, "4D12+20"],
    ])("a mordida de 2 bases do Nível 7 com %iD%i é %s", (quantidade, faces, formula) => {
        const mordida = criarMotor({ dados: criarDados(quantidade, faces) });

        expect(escrever(mordida.montarFormula())).toBe(formula);
        expect(mordida.listarProblemas()).toEqual([]);
    });

    it("o ataque pronto segue a tabela A Ameaça por Nível", () => {
        GUIA_NIVEIS.forEach(([, , , , movimento, padrao], nivel) => {
            const montar = (bases: number): string =>
                escrever(criarMotor(montarAtaquePronto(bases), { nivel }).montarFormula());

            expect([montar(1), montar(2)]).toEqual([movimento, padrao]);
        });
    });

    it("o Nível é sempre dano fixo: só os 15 pontos de cada base compram dados", () => {
        expect(criarMotor({ dados: criarDados(4, 20) }).listarProblemas())
            .toEqual(["Os dados e a condição custam 40 pontos, e há 30."]);
    });

    it("avisa de um dado que o Guia não vende", () => {
        expect(criarMotor({ dados: criarDados(1, 3) }).listarProblemas())
            .toEqual(["D3 não tem preço no Guia."]);
    });

    it("conta as bases de cada ação e do golpe carregado", () => {
        const { COMPLETA, LIVRE, MOVIMENTO, PADRAO } = TipoAcaoEnum;

        expect([MOVIMENTO, PADRAO, COMPLETA, LIVRE].map((acao) => contarBases(acao)))
            .toEqual([1, 2, 3, 0]);
        expect(contarBases(PADRAO, false)).toBe(3);
        expect([1, 2].map(contarBasesCarregadas)).toEqual([4, 8]);
    });
});

describe("Dano por Cadência — Guia", () => {
    it("segue a tabela inteira", () => {
        const calculada = GUIA_CADENCIAS.map((_, nivel) =>
            [DUPLA, TRIPLICE, FRENETICA].map((cadencia) =>
                [1, 2, 3].map((bases) => criarMotor({ bases }, { nivel, cadencia })
                    .calcularPontos())));

        expect(calculada).toHaveLength(21);
        expect(calculada).toEqual(GUIA_CADENCIAS);
    });

    it("a Dupla de Nível 7 tem Garras 2D6+8 e Mordida 3D10+13", () => {
        const montar = (bases: number, quantidade: number, faces: number): string => escrever(
            criarMotor({ bases, dados: criarDados(quantidade, faces) }, { cadencia: DUPLA })
                .montarFormula(),
        );

        expect(montar(1, 2, 6)).toBe("2D6+8");
        expect(montar(2, 3, 10)).toBe("3D10+13");
    });

    it("segue os Números Prontos da Dupla, da Tríplice e do Mental", () => {
        GUIA_DANOS.forEach(([, , prontos], nivel) => {
            const montar = (
                cadencia: CadenciaEnum, bases: number, quantidade: number, faces: number,
            ): string => escrever(criarMotor(
                { bases, dados: criarDados(quantidade, faces), mental: faces === 10 },
                { nivel, cadencia },
            ).montarFormula());

            expect([
                montar(DUPLA, 1, 2, 6), montar(DUPLA, 2, 4, 6), montar(TRIPLICE, 1, 1, 6),
                montar(TRIPLICE, 2, 2, 6), montar(SINGULAR, 2, 4, 10),
            ]).toEqual(prontos);
        });
    });
});

describe("Ataques em Área — Guia", () => {
    const AREAS = Object.values(AlcanceEnum);

    it("segue a tabela inteira", () => {
        const calculada = GUIA_AREAS.map((_, nivel) => AREAS.map((area) =>
            [1, 2, 3].map((bases) => criarMotor({ bases, area }, { nivel }).calcularPontos())));

        expect(calculada).toHaveLength(21);
        expect(calculada).toEqual(GUIA_AREAS);
    });

    it("o pisão Completa em área curta é 4D10+6, sem crítico", () => {
        const pisao = criarMotor({ bases: 3, area: AlcanceEnum.CURTO, dados: criarDados(4, 10) });

        expect(escrever(pisao.montarFormula())).toBe("4D10+6");
        expect(pisao.temCritico()).toBe(false);
        expect(criarMotor().temCritico()).toBe(true);
    });

    it("num ataque reduzido, todos os pontos que sobraram compram dados", () => {
        const curta = { bases: 3, area: AlcanceEnum.CURTO };

        expect(criarMotor({ ...curta, dados: criarDados(5, 10) }).listarProblemas()).toEqual([]);
        expect(criarMotor({ ...curta, dados: criarDados(6, 10) }).listarProblemas())
            .toEqual(["Os dados e a condição custam 30 pontos, e há 26."]);
    });
});

describe("Ataques Mentais — Guia", () => {
    it("o grito Padrão do Nível 7 cai de 44 para 33: 4D10+13", () => {
        const grito = criarMotor({ mental: true, dados: criarDados(4, 10) });

        expect(grito.calcularPontos()).toBe(33);
        expect(escrever(grito.montarFormula())).toBe("4D10+13");
    });

    it("corta primeiro a Cadência, depois o Mental e por fim a área", () => {
        // Dupla: 14 × 3 = 42. Mental: 31. Área curta: 12.
        expect(criarMotor(
            { bases: 3, mental: true, area: AlcanceEnum.CURTO }, { cadencia: DUPLA },
        ).calcularPontos()).toBe(12);

        // 44 → 33 → 13. Dividir pela área antes daria 44 → 17 → 12.
        expect(criarMotor({ mental: true, area: AlcanceEnum.CURTO }).calcularPontos()).toBe(13);
    });
});

describe("Ataques com Condição — Guia", () => {
    const mordida = { dados: criarDados(4, 10) };

    it("a mordida 4D10+24 vira 4D10+21 com Sangramento e 4D10+14 com Imobilizado", () => {
        const dado = { quantidade: 1, faces: 6 };
        const montar = (condicao: AtaqueCriatura["condicao"]): string =>
            escrever(criarMotor({ ...mordida, condicao }).montarFormula());

        expect(montar({ condicao: SANGRAMENTO, dado })).toBe("4D10+21");
        expect(montar({ condicao: HESITANTE })).toBe("4D10+19");
        expect(montar({ condicao: IMOBILIZADO })).toBe("4D10+14");
        expect(montar({ condicao: CondicaoEnum.VULNERAVEL })).toBe("4D10+24");
    });

    it("em área, a condição custa o dobro, e o Imobilizado não entra", () => {
        const area = AlcanceEnum.CORPO_A_CORPO;

        // 44 ÷ 2 = 22, menos 10 dos dados e 10 do Hesitante.
        const hesitante = criarMotor({
            area, dados: criarDados(2, 10), condicao: { condicao: HESITANTE },
        });

        expect(hesitante.montarFormula().fixo).toBe(2);
        expect(hesitante.listarProblemas()).toEqual([]);
        expect(criarMotor({ area, condicao: { condicao: IMOBILIZADO } }).listarProblemas())
            .toEqual(["Imobilizado não entra em ataque em área."]);
    });

    it("avisa do dado que falta e da condição sem preço", () => {
        const conferir = (condicao: CondicaoEnum): readonly string[] =>
            criarMotor({ condicao: { condicao } }).listarProblemas();

        expect(conferir(SANGRAMENTO)).toEqual(["Falta o dado de Sangramento."]);
        expect(conferir(CondicaoEnum.FRAGIL)).toEqual(["Frágil não tem preço no Guia."]);
    });

    it("tem as 16 condições da tabela, com o preço e a duração", () => {
        const linhas = Object.entries(PRECOS_CONDICAO).map(([condicao, preco]) =>
            `${CONDICOES[condicao as CondicaoEnum].nome} ${preco.pontos ?? "dado"} ${preco.turnos}`);

        expect(linhas.sort()).toEqual([
            "Abalado 0 1", "Atordoado 0 1", "Cansado 0 1", "Caído 0 1", "Cego 0 1",
            "Corroído dado 3", "Eletrificado 0 1", "Em Chamas dado 3", "Enrijecido 0 1",
            "Envenenado dado 3", "Exposto 0 1", "Hesitante 5 1", "Imobilizado 10 1", "Lento 0 1",
            "Sangramento dado 3", "Vulnerável 0 1",
        ]);
    });
});

describe("o crítico — Guia, Montagem do Dano", () => {
    it("maximiza os dados: 74 com 3D20+14, 64 com 4D10+24 e 54 com 2D10+34", () => {
        const criticos = [[3, 20], [4, 10], [2, 10]].map(([quantidade, faces]) =>
            calcularMaximo(criarMotor({ dados: criarDados(quantidade, faces) }).montarFormula()));

        expect(criticos).toEqual([74, 64, 54]);
    });
});
