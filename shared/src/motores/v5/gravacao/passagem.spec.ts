import { describe, expect, it } from "vitest";

import {
    AmplificadorEnum, AtributoEnum, CondicaoEnum, DescansoEnum, HabilidadeEnum, ItemEnum, ModificacaoEnum,
    ModuloFragmentoEnum, MoldeDomEnum, GrauLesaoEnum, UsoFragmentoEnum,
} from "../enums";
import { calcularAgente } from "../ficha";
import { conferirFicha } from "./formato";
import type { AgenteFichaDto, AgenteFragmentoDto } from "./gravacao.dtos";
import { criarFichaVazia, montarAgente } from "./montar";
import { aplicarMudancas } from "./mudancas";
import { calcularGanhoDescanso, descansar, encerrarCena } from "./passagem";

const { FORJADO, NA_CARNE } = UsoFragmentoEnum;

function criarFragmento(parcial: Partial<AgenteFragmentoDto> = {}): AgenteFragmentoDto {
    return {
        id: "f", modulo: ModuloFragmentoEnum.IV, doms: [{ molde: MoldeDomEnum.FENOMENO }],
        uso: NA_CARNE, ...parcial,
    };
}

function criarFicha(
    { escolhas, estado }: {
        readonly escolhas?: Partial<AgenteFichaDto["escolhas"]>;
        readonly estado?: Partial<AgenteFichaDto["estado"]>;
    },
): AgenteFichaDto {
    const vazia = criarFichaVazia("Agente");
    const ficha = {
        ...vazia, escolhas: { ...vazia.escolhas, ...escolhas },
        estado: { ...vazia.estado, ...estado },
    };
    expect(() => conferirFicha(ficha)).not.toThrow();
    return ficha;
}

describe("encerrarCena", () => {
    it("termina o que é da cena e deixa o resto", () => {
        const ficha = criarFicha({
            escolhas: {
                fragmentos: [
                    criarFragmento({ usosCena: 1, desperto: true }), criarFragmento({ id: "g" }),
                ],
                amplificadores: [{ id: "a", amplificador: AmplificadorEnum.VIDA, usosCena: 2 }],
            },
            estado: {
                emAnomaliaBiologica: true, sustentoMentalAtivo: true, rejeicaoBiologica: true,
                dtMorrendo: 15,
                condicoes: [
                    { id: "c1", condicao: CondicaoEnum.LENTO, ateFimDaCena: true },
                    { id: "c2", condicao: CondicaoEnum.CEGO },
                ],
            },
        });
        const depois = aplicarMudancas(ficha, encerrarCena(ficha));
        expect(depois.escolhas.fragmentos)
            .toEqual([criarFragmento({ desperto: true }), criarFragmento({ id: "g" })]);
        expect(depois.escolhas.amplificadores)
            .toEqual([{ id: "a", amplificador: AmplificadorEnum.VIDA }]);
        expect(depois.estado).toMatchObject({
            emAnomaliaBiologica: false, sustentoMentalAtivo: false, rejeicaoBiologica: true,
            dtMorrendo: null, condicoes: [{ id: "c2" }],
        });
        expect(encerrarCena(depois)).toEqual([]);
    });

    it("termina os efeitos, os usos e o que a cena deu aos itens", () => {
        const ficha = criarFicha({
            escolhas: {
                itens: [
                    {
                        id: "p", item: ItemEnum.PISTOLA, quantidade: 1, emUso: true,
                        modificacoes: { CALIBRE: 2, MIRA_DOT: 1 }, reforcado: true,
                        sobrecarregada: ModificacaoEnum.CALIBRE,
                        improvisada: { modificacao: ModificacaoEnum.MIRA_DOT, empilhamentos: 1 },
                    },
                    {
                        id: "g", item: ItemEnum.GRANADA_DE_MAO, quantidade: 1, emUso: false,
                        modificacoes: { POTENTE: 1 }, sobrecarregada: ModificacaoEnum.POTENTE,
                    },
                ],
            },
            estado: {
                emTurno: true, gastoTurno: 4, furia: 2, vidaExtra: 6, vidaAtual: 20,
                usos: [{ id: HabilidadeEnum.SACUDIR, turno: 1, cena: 1 }],
                efeitos: [{
                    id: "e", efeito: HabilidadeEnum.EXOESQUELETO, turnos: 2,
                    autor: { nivel: 0, atributos: criarFichaVazia("x").escolhas.atributos },
                }],
                itensAtivos: [
                    { id: "i", item: ItemEnum.CARGA_VITAL, turnos: 2 },
                    { id: "j", item: ItemEnum.ANESTESIA, turnos: 2, dano: 9 },
                ],
                lesoes: [{
                    id: "l", atributo: AtributoEnum.FORCA, grau: GrauLesaoEnum.LEVE,
                    suprimida: true,
                }],
            },
        });
        const depois = aplicarMudancas(ficha, encerrarCena(ficha));
        const { vidaAtual } = aplicarMudancas(ficha, []).estado;
        const maxima = calcularAgente(montarAgente(ficha)).vidaAtual;
        expect(depois.estado).toMatchObject({
            emTurno: false, gastoTurno: 0, furia: 0, vidaExtra: 0, usos: [], efeitos: [],
            itensAtivos: [], posCargaVital: true, vidaAtual: Math.min(vidaAtual, maxima) - 3,
        });
        expect(depois.estado.lesoes[0]).not.toHaveProperty("suprimida");
        expect(depois.escolhas.itens).toEqual([
            {
                id: "p", item: ItemEnum.PISTOLA, quantidade: 1, emUso: true,
                modificacoes: { CALIBRE: 2 }, desativada: ModificacaoEnum.CALIBRE,
            },
            {
                id: "g", item: ItemEnum.GRANADA_DE_MAO, quantidade: 1, emUso: false,
                modificacoes: { POTENTE: 1 },
            },
        ]);
        /** O cansaço da Carga Vital sai no fim da cena seguinte. */
        const seguinte = aplicarMudancas(depois, encerrarCena(depois));
        expect(seguinte.estado.posCargaVital).toBe(false);
        expect(encerrarCena(seguinte)).toEqual([]);
    });

    it("quem ainda está Morrendo não perde a DT", () => {
        const condicoes = [{ id: "m", condicao: CondicaoEnum.MORRENDO } as const];
        expect(encerrarCena(criarFicha({ estado: { dtMorrendo: 15, condicoes } }))).toEqual([]);
    });
});

describe("descansar", () => {
    const ficha = criarFicha({
        escolhas: {
            fragmentos: [
                criarFragmento({ desperto: true }),
                criarFragmento({ id: "g", exigenciaQuebrada: true }),
                criarFragmento({ id: "h", uso: FORJADO, itemId: "p" }),
            ],
            itens: [
                {
                    id: "p", item: ItemEnum.PISTOLA, quantidade: 1, emUso: true, forjado: true,
                    quebrado: true, modificacoes: { AKIMBO: 1, CALIBRE: 2 },
                },
                {
                    id: "q", item: ItemEnum.PISTOLA, quantidade: 1, emUso: true, quebrado: true,
                    modificacoes: { AKIMBO: 1 },
                },
            ],
        },
    });
    const { fragmentos, itens: [par, outro] } = ficha.escolhas;
    const inteiro = Object.fromEntries(
        Object.entries(par).filter(([campo]) => campo !== "quebrado"),
    );

    it("soma a Vida e a Energia do descanso, sem passar da máxima", () => {
        const cansado = criarFicha({ estado: { vidaAtual: 1, energiaAtual: 1, energeticosDia: 2 } });
        const medio = { tipo: DescansoEnum.MEDIO, confortavel: true };
        const ganho = calcularGanhoDescanso({ ficha: cansado, descanso: medio });
        /** Nível 0 e Vigor 1: 2 de Energia × 5 e 3 de Vida × 2. */
        expect(ganho).toEqual({ energia: 10, vida: 6 });
        const { energiaMaxima, vidaMaxima } = calcularAgente(montarAgente(cansado));
        const depois = aplicarMudancas(cansado, descansar({ ficha: cansado, descanso: medio }));
        expect(depois.estado).toMatchObject({
            vidaAtual: Math.min(7, vidaMaxima.total),
            energiaAtual: Math.min(11, energiaMaxima.total), energeticosDia: 2,
        });
        const longo = aplicarMudancas(
            depois, descansar({ ficha: depois, descanso: { tipo: DescansoEnum.LONGO } }),
        );
        expect(longo.estado).toMatchObject({
            energiaAtual: energiaMaxima.total, energeticosDia: 0,
        });
    });

    it("o curto só refaz o Forjado Quebrado", () => {
        const { escolhas } = aplicarMudancas(
            ficha, descansar({ ficha, descanso: { tipo: DescansoEnum.CURTO }, separar: ["p"] }),
        );
        expect(escolhas.fragmentos).toEqual(fragmentos);
        expect(escolhas.itens).toEqual([inteiro, outro]);
    });

    it("o longo adormece, devolve a Fome e separa só o par Forjado escolhido", () => {
        const { escolhas } = aplicarMudancas(
            ficha, descansar({ ficha, descanso: { tipo: DescansoEnum.LONGO }, separar: ["p", "q"] }),
        );
        expect(escolhas.fragmentos).toEqual([
            criarFragmento(), criarFragmento({ id: "g" }), fragmentos[2],
        ]);
        expect(escolhas.itens).toEqual([{ ...inteiro, modificacoes: { CALIBRE: 2 } }, outro]);
        const semSeparar = aplicarMudancas(ficha, descansar({ ficha, descanso: { tipo: DescansoEnum.LONGO } }));
        expect(semSeparar.escolhas.itens[0]).toEqual(inteiro);
    });
});
