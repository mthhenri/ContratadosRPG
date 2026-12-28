import { describe, expect, it } from "vitest";

import { CondicaoEnum, GrauLesaoEnum, HabilidadeEnum, ItemEnum } from "../enums";
import { calcularAgente } from "../ficha";
import { aplicarCura, aplicarGolpe } from "./golpe";
import type { AgenteFichaDto, MudancaDto } from "./gravacao.dtos";
import { criarFichaVazia, montarAgente } from "./montar";
import { aplicarMudancas } from "./mudancas";
import { comecarTurno, contarAteFimDoProximoTurno, terminarTurno } from "./turno";
import { cobrarUsos } from "./uso";

const { atributos } = criarFichaVazia("x").escolhas;
const autor = { nivel: 0, atributos };

function criarFicha(
    estado: Partial<AgenteFichaDto["estado"]>, escolhas: Partial<AgenteFichaDto["escolhas"]> = {},
): AgenteFichaDto {
    const vazia = criarFichaVazia("Agente");
    return {
        ...vazia, escolhas: { ...vazia.escolhas, ...escolhas },
        estado: { ...vazia.estado, vidaAtual: 10, energiaAtual: 5, ...estado },
    };
}

/** Passa turnos inteiros e devolve a ficha de cada momento. */
function criarRelogio(inicio: AgenteFichaDto) {
    let ficha = inicio;
    let codigo = 0;
    const criarCodigo = (): string => `novo-${codigo++}`;
    const mudar = (mudancas: readonly MudancaDto[]) => {
        ficha = aplicarMudancas(ficha, mudancas);
        return ficha.estado;
    };
    return {
        comecar: () => mudar(comecarTurno({ ficha, criarCodigo })),
        terminar: () => mudar(terminarTurno({ ficha, criarCodigo })),
    };
}

const cansado = [expect.objectContaining({ condicao: CondicaoEnum.CANSADO })];

describe("turno", () => {
    it("começar renova o gasto e os usos do turno, e os da cena ficam", () => {
        const relogio = criarRelogio(criarFicha({
            gastoTurno: 7, usos: [{ id: "SACUDIR", turno: 2, cena: 3 }],
        }));
        expect(relogio.comecar()).toMatchObject({
            emTurno: true, gastoTurno: 0, usos: [{ id: "SACUDIR", turno: 0, cena: 3 }],
        });
        expect(relogio.terminar().emTurno).toBe(false);
    });

    it("o Exoesqueleto dura 3 turnos e deixa Cansado por 1", () => {
        const relogio = criarRelogio(criarFicha({
            emTurno: true,
            efeitos: [{ id: "e", efeito: HabilidadeEnum.EXOESQUELETO, autor, turnos: 3 }],
        }));
        for (const faltam of [2, 1]) {
            relogio.terminar();
            expect(relogio.comecar().efeitos).toMatchObject([{ turnos: faltam }]);
        }
        relogio.terminar();
        expect(relogio.comecar()).toMatchObject({ efeitos: [], condicoes: cansado });
        expect(relogio.terminar().condicoes).toEqual([]);
    });

    it("o Adesivo dá Energia no começo de 4 turnos", () => {
        const relogio = criarRelogio(criarFicha({
            energiaAtual: -30,
            itensAtivos: [{ id: "a", item: ItemEnum.ADESIVO_DE_LIBERACAO_LENTA, turnos: 4 }],
        }));
        /** Nível 0: 2 de Energia por turno. */
        expect([1, 2, 3, 4, 5].map(() => relogio.comecar().energiaAtual))
            .toEqual([-28, -26, -24, -22, -22]);
    });

    it("a Pílula deixa Cansado por 2 turnos no fim do próximo turno", () => {
        const relogio = criarRelogio(criarFicha({
            emTurno: true,
            itensAtivos: [{ id: "p", item: ItemEnum.PILULA_DE_ADRENALINA, turnos: 2 }],
        }));
        expect(relogio.terminar().condicoes).toEqual([]);
        relogio.comecar();
        expect(relogio.terminar()).toMatchObject({ itensAtivos: [], condicoes: cansado });
        relogio.comecar();
        expect(relogio.terminar().condicoes).toEqual(cansado);
        relogio.comecar();
        expect(relogio.terminar().condicoes).toEqual([]);
    });

    it("a condição conta no fim do turno", () => {
        const relogio = criarRelogio(criarFicha({
            condicoes: [
                { id: "c", condicao: CondicaoEnum.SANGRAMENTO, turnos: 2 },
                { id: "d", condicao: CondicaoEnum.CEGO },
            ],
        }));
        expect(relogio.comecar().condicoes).toHaveLength(2);
        expect(relogio.terminar().condicoes).toMatchObject([{ turnos: 1 }, { id: "d" }]);
        expect(relogio.terminar().condicoes).toMatchObject([{ id: "d" }]);
        expect(contarAteFimDoProximoTurno({ emTurno: true })).toBe(2);
        expect(contarAteFimDoProximoTurno({ emTurno: false })).toBe(1);
    });

    it("a Insolação tira a ação do próximo turno, e só dele", () => {
        const relogio = criarRelogio(criarFicha({ acaoPadraoPerdida: "PROXIMO" }));
        expect(relogio.comecar().acaoPadraoPerdida).toBe("AGORA");
        expect(relogio.terminar().acaoPadraoPerdida).toBeNull();
    });

    it("a Anestesia segura o dano e o solta no fim", () => {
        const ficha = criarFicha({
            itensAtivos: [{ id: "a", item: ItemEnum.ANESTESIA, turnos: 1 }],
        });
        const calculado = calcularAgente(montarAgente(ficha));
        const golpe = aplicarGolpe({ estado: ficha.estado, calculado, valor: 400 });
        expect(golpe).toMatchObject({ anestesiado: true, lesao: null, vidaDepois: 10 });
        const depois = aplicarMudancas(ficha, golpe.mudancas);
        expect(depois.estado).toMatchObject({ vidaAtual: 10, itensAtivos: [{ dano: 400 }] });
        expect(criarRelogio(depois).comecar()).toMatchObject({ vidaAtual: 0, itensAtivos: [] });
    });
});

describe("golpe e cura", () => {
    const bestial = { habilidades: [{ id: "h", habilidade: HabilidadeEnum.CARAPACA_EXCESSIVA }] };

    it("a Vida extra sai primeiro", () => {
        const { estado, ...resto } = criarFicha({ vidaExtra: 4 });
        const calculado = calcularAgente(montarAgente({ estado, ...resto }));
        const golpe = aplicarGolpe({ estado, calculado, valor: 7 });
        expect(golpe).toMatchObject({ daVidaExtra: 4, vidaDepois: 7, lesao: null });
        const depois = aplicarMudancas({ estado, ...resto }, golpe.mudancas);
        expect(depois.estado).toMatchObject({ vidaExtra: 0, vidaAtual: 7 });
        const enorme = calculado.vidaMaxima.total * 2;
        expect(aplicarGolpe({ estado, calculado, valor: enorme }).lesao).toBe(GrauLesaoEnum.MORTAL);
    });

    it("o que passa da máxima vira Vida extra, até Vigor × 5, só na Carapaça", () => {
        const ficha = criarFicha({ vidaAtual: 1 }, bestial);
        const calculado = calcularAgente(montarAgente(ficha));
        const falta = calculado.vidaMaxima.total - 1;
        const curar = (valor: number, dono = calculado) =>
            aplicarCura({ estado: ficha.estado, calculado: dono, valor });
        expect(curar(falta).vidaExtra).toBe(0);
        expect(curar(falta + 3).vidaExtra).toBe(3);
        expect(curar(falta + 90).vidaExtra).toBe(5);
        const semEla = calcularAgente(montarAgente(criarFicha({ vidaAtual: 1 })));
        expect(curar(falta + 90, semEla).vidaExtra).toBe(0);
    });
});

describe("cobrarUsos", () => {
    it("soma a Energia, deixa a Personalidade fora do limite e conta as vezes", () => {
        const ficha = criarFicha({ usos: [{ id: "MIMADO", turno: 1, cena: 4 }] });
        const { estado } = aplicarMudancas(ficha, cobrarUsos(ficha.estado, [
            { codigo: "MIMADO", custo: 1 }, { codigo: "MIMADO", custo: 1 },
            { codigo: "PERSONALIDADE", custo: 3, foraDoLimite: true },
            { codigo: "REFLEXO", custo: 0 },
        ]));
        expect(estado).toMatchObject({
            energiaAtual: 0, gastoTurno: 2,
            usos: [
                { id: "MIMADO", turno: 3, cena: 6 }, { id: "PERSONALIDADE", turno: 1, cena: 1 },
                { id: "REFLEXO", turno: 1, cena: 1 },
            ],
        });
    });
});
