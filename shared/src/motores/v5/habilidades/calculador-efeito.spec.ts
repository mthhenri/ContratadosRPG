import { describe, expect, it } from "vitest";

import { criarAtributos } from "../_livro/atributos";
import { lerTexto } from "../_livro/livro";
import { HabilidadeEnum, MaestriaEnum, NumeroAgenteEnum, ReacaoEnum, TipoDanoEnum } from "../enums";
import { CalculadorEfeito, type EfeitoAtivo } from "./calculador-efeito";
import { CalculadorPassivas } from "./calculador-passivas";
import { EFEITOS_COM_TEMPO } from "./efeitos.dados";

const {
    DEFESA, DESLOCAMENTO, LIMITE_GASTO, RESISTENCIA_DANO, RESISTENCIA_TIPO, RESISTIR,
    VIDA_POR_NIVEL,
} = NumeroAgenteEnum;

const ATRIBUTOS = criarAtributos({ VIGOR: 4, INTELECTO: 5, MEDICINA: 3, VONTADE: 7 });

/** Um efeito usado por alguém com estes atributos. */
function criarEfeito(
    efeito: EfeitoAtivo["efeito"], extra: Partial<EfeitoAtivo> = {},
): CalculadorEfeito {
    return new CalculadorEfeito({ efeito, autor: { atributos: ATRIBUTOS, nivel: 7 }, ...extra });
}

describe("CalculadorPassivas — livro, passivas e Maestrias", () => {
    it("soma o Tanque, a Autopreservação de quem está Machucado e a Maestria", () => {
        expect(lerTexto("Maestrias")).toContain("Você tem resistência a dano igual ao seu Vigor");

        const passivas = new CalculadorPassivas(ATRIBUTOS, {
            habilidades: [HabilidadeEnum.TANQUE, HabilidadeEnum.AUTOPRESERVACAO],
            maestria: MaestriaEnum.CASCA_GROSSA,
        });

        const tanque = { origem: "Tanque", valor: 1, numero: VIDA_POR_NIVEL };
        const vontade = { origem: "Autopreservação", valor: 7, numero: DEFESA };
        const casca = { origem: "Casca Grossa", valor: 4, numero: RESISTENCIA_DANO };

        expect(passivas.listarBonus()).toEqual([tanque, casca]);
        expect(passivas.listarBonus(true)).toEqual([tanque, vontade, casca]);
        expect(passivas.listarResistenciaItens()).toEqual([{ origem: "Tanque", valor: 1 }]);
    });

    it("a Força Interior aumenta o limite de gasto em metade da Vontade", () => {
        expect(lerTexto("Maestrias")).toContain("limite de gasto aumenta em metade da sua Vontade");

        const passivas = new CalculadorPassivas(ATRIBUTOS, {
            habilidades: [], maestria: MaestriaEnum.FORCA_INTERIOR,
        });

        expect(passivas.listarBonus()).toEqual([
            { origem: "Força Interior", valor: 3, numero: LIMITE_GASTO },
        ]);
    });
});

describe("CalculadorEfeito — livro, a descrição de cada habilidade", () => {
    it("usa os atributos de quem usou e diz o nome da habilidade ou da Maestria", () => {
        const { FISICO, BALISTICO } = TipoDanoEnum;
        const origem = "Exoesqueleto";

        expect(criarEfeito(HabilidadeEnum.EXOESQUELETO).listarBonus()).toEqual([
            { origem, numero: RESISTENCIA_TIPO, tipoDano: FISICO, valor: 6 },
            { origem, numero: RESISTENCIA_TIPO, tipoDano: BALISTICO, valor: 6 },
        ]);
        expect(criarEfeito(MaestriaEnum.CURATIVO_REFORCADO).listarBonus()).toEqual([
            { origem: "Curativo Reforçado", numero: RESISTENCIA_DANO, valor: 3 },
        ]);
    });

    it("segue a escolha feita na hora", () => {
        const somar = (efeito: HabilidadeEnum, extra: Partial<EfeitoAtivo>) =>
            criarEfeito(efeito, extra).listarBonus().map(({ numero, valor }) => [numero, valor]);

        const {
            EXTRAIR_POTENCIAL, GUARDA, MUSCULATURA_DE_IMPACTO, RESISTIR_A_DOR,
        } = HabilidadeEnum;

        expect(somar(GUARDA, { reacao: ReacaoEnum.RESISTIR })).toEqual([[RESISTIR, 2]]);
        expect(somar(RESISTIR_A_DOR, { machucado: true })).toEqual([[RESISTENCIA_DANO, 8]]);

        expect(somar(MUSCULATURA_DE_IMPACTO, {
            furia: { uso: "RESISTENCIA", pontos: 2 }, tiposDano: [TipoDanoEnum.FISICO],
        })).toEqual([[RESISTENCIA_TIPO, 6]]);

        expect(somar(MUSCULATURA_DE_IMPACTO, { furia: { uso: "DEFESA", pontos: 4 } }))
            .toEqual([[DEFESA, 2]]);

        expect(somar(EXTRAIR_POTENCIAL, { potencial: { tipo: "DESLOCAMENTO" } }))
            .toEqual([[DESLOCAMENTO, 1]]);
        expect(somar(EXTRAIR_POTENCIAL, { potencial: { tipo: "DADO_DE_DANO" } })).toEqual([]);
    });

    it("dura o que o livro diz, e nunca menos de 1 turno", () => {
        const durar = (efeito: EfeitoAtivo["efeito"]) => criarEfeito(efeito).calcularDuracao();

        expect(durar(HabilidadeEnum.EXOESQUELETO)).toEqual({ turnos: 3, cansado: 1 });
        expect(durar(HabilidadeEnum.RESISTIR_A_DOR)).toEqual({ turnos: 4, cansado: 0 });
        expect(durar(HabilidadeEnum.ANALISE_TATICA)).toEqual({ turnos: 5, cansado: 0 });
        expect(durar(HabilidadeEnum.REFORCO)).toEqual({ turnos: null, cansado: 0 });
        expect(durar(MaestriaEnum.FOGO_DE_COBERTURA)).toEqual({ turnos: 1, cansado: 0 });

        for (const efeito of EFEITOS_COM_TEMPO) {
            const autor = { atributos: criarAtributos({ VIGOR: -1, INTELECTO: 0 }), nivel: 0 };
            const { turnos } = new CalculadorEfeito({ efeito, autor }).calcularDuracao();

            expect(turnos ?? 1).toBeGreaterThanOrEqual(1);
        }
    });
});
