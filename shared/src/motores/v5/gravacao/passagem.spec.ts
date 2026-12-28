import { describe, expect, it } from "vitest";

import {
    AmplificadorEnum, CondicaoEnum, ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, UsoFragmentoEnum,
} from "../enums";
import { conferirFicha } from "./formato";
import type { AgenteFichaDto, AgenteFragmentoDto } from "./gravacao.dtos";
import { criarFichaVazia } from "./montar";
import { aplicarMudancas } from "./mudancas";
import { descansar, encerrarCena } from "./passagem";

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

    it("o curto só refaz o Forjado Quebrado", () => {
        const { escolhas } = aplicarMudancas(
            ficha, descansar({ ficha, longo: false, separar: ["p"] }),
        );
        expect(escolhas.fragmentos).toEqual(fragmentos);
        expect(escolhas.itens).toEqual([inteiro, outro]);
    });

    it("o longo adormece, devolve a Fome e separa só o par Forjado escolhido", () => {
        const { escolhas } = aplicarMudancas(
            ficha, descansar({ ficha, longo: true, separar: ["p", "q"] }),
        );
        expect(escolhas.fragmentos).toEqual([
            criarFragmento(), criarFragmento({ id: "g" }), fragmentos[2],
        ]);
        expect(escolhas.itens).toEqual([{ ...inteiro, modificacoes: { CALIBRE: 2 } }, outro]);
        const semSeparar = aplicarMudancas(ficha, descansar({ ficha, longo: true }));
        expect(semSeparar.escolhas.itens[0]).toEqual(inteiro);
    });
});
