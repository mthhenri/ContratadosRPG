import { describe, expect, it } from "vitest";

import { escreverFormula } from "../comum";
import {
    ArquetipoEnum, AtributoEnum, ClasseEnum, HabilidadeEnum, ItemEnum, ModuloFragmentoEnum,
    MoldeDomEnum, ReacaoEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import { MODULOS, type DomDto, type FragmentoAgenteDto } from "../fragmentos";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { calcularAgente } from "./agente";
import type { NumeroItem } from "./calculador-numeros-item";
import type { AgenteCalcularDto } from "./ficha.dtos";
import { calcularNumerosFragmento } from "./fragmento";

const { ACOPLADO, FORJADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;
const { III, V, VI, VII } = ModuloFragmentoEnum;

const defesa: DomDto = {
    molde: MoldeDomEnum.PROTECAO, opcao: "DEFESA", reacao: ReacaoEnum.ESQUIVAR,
};
const dano: DomDto = { molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } };

function criarAgente(parcial: Partial<AgenteCalcularDto> = {}): AgenteCalcularDto {
    return {
        classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO, nivel: 8,
        atributos: criarAtributos({ DESTREZA: 3, INTELECTO: 4 }), habilidades: [],
        vidaAtual: 50, energiaAtual: 20, ...parcial,
    };
}

function criarFragmento(parcial: Partial<FragmentoAgenteDto> = {}): FragmentoAgenteDto {
    return { id: "f", modulo: VI, doms: [defesa], uso: NA_CARNE, ...parcial };
}

function calcular(fragmento: FragmentoAgenteDto, parcial: Partial<AgenteCalcularDto> = {}) {
    const agente = criarAgente(parcial);
    const calculado = calcularAgente(agente);
    return { calculado, ...calcularNumerosFragmento({ agente, calculado, fragmento }) };
}

const ler = (numeros: readonly NumeroItem[]) => numeros.map(({ rotulo, valor }) =>
    [rotulo, "total" in valor ? valor.total : escreverFormula(valor)]);

describe("calcularNumerosFragmento", () => {
    it("mostra o que o Dom soma, e é o mesmo que entra na ficha", () => {
        const fragmento = criarFragmento({ desperto: true });
        const { custo, doms: [dom] } = calcular(fragmento);
        expect(custo).toBe(3);
        expect(ler(dom.numeros))
            .toEqual([["Defesa", 1], ["Esquivar", 1], ["Resistência a dano", 1]]);
        expect(dom).toMatchObject({ situacao: "VALE", desperto: true });
        const [sem, com] = [criarAgente(), criarAgente({ fragmentos: [fragmento] })]
            .map(calcularAgente);
        expect(com.defesa.total - sem.defesa.total).toBe(1);
        expect(com.reacoes.ESQUIVAR.total - sem.reacoes.ESQUIVAR.total).toBe(2);
    });

    it("todos os moldes, em todos os Módulos, têm o que mostrar", () => {
        const doms: readonly DomDto[] = [
            dano, { molde: MoldeDomEnum.TESTE, atributo: AtributoEnum.LUTA }, defesa,
            { molde: MoldeDomEnum.PROTECAO, opcao: "RD" },
            { molde: MoldeDomEnum.PROTECAO, opcao: "MENTAL" },
            { molde: MoldeDomEnum.CONTROLE }, { molde: MoldeDomEnum.PERCEPCAO },
            { molde: MoldeDomEnum.MOVIMENTO }, { molde: MoldeDomEnum.SUSTENTO, opcao: "VIDA" },
            { molde: MoldeDomEnum.SUSTENTO, opcao: "ENERGIA" },
            { molde: MoldeDomEnum.SUSTENTO, opcao: "MENTAL" },
            { molde: MoldeDomEnum.DOMINIO, atributo: null }, { molde: MoldeDomEnum.VITALIDADE },
            { molde: MoldeDomEnum.FENOMENO },
        ];
        for (const modulo of MODULOS) {
            for (const { numeros, outros } of calcular(criarFragmento({ modulo, doms })).doms) {
                expect(numeros.length + Object.keys(outros).length).toBeGreaterThan(0);
            }
        }
    });

    it("a DT do Controle soma na de personagem, e o dano sai em dados", () => {
        const controle = calcular(criarFragmento({ doms: [{ molde: MoldeDomEnum.CONTROLE }] }));
        expect(ler(controle.doms[0].numeros))
            .toEqual([["DT", controle.calculado.dtPersonagem.total + 3]]);
        expect(ler(calcular(criarFragmento({ doms: [dano], desperto: true })).doms[0].numeros))
            .toEqual([["Soma no dano", "2D8"]]);
    });

    it("solto, contido, guardado e Quebrado não valem", () => {
        const situar = (
            parcial: Partial<FragmentoAgenteDto>, itens = [criarItem(ItemEnum.PISTOLA)],
        ) => {
            const { doms: [{ situacao }], uso } = calcular(criarFragmento(parcial), { itens });
            return [uso, situacao];
        };
        const noItem = { uso: ACOPLADO, itemId: ItemEnum.PISTOLA };
        const estojo = criarItem(ItemEnum.ESTOJO_DE_CONTENCAO);
        const noEstojo = { uso: NO_ESTOJO, itemId: estojo.id };
        expect(situar({ uso: SOLTO })).toEqual([SOLTO, "DESLIGADO"]);
        expect(situar(noItem)).toEqual([ACOPLADO, "VALE"]);
        const guardado = criarItem(ItemEnum.PISTOLA, { emUso: false });
        expect(situar(noItem, [guardado])[1]).toBe("DESLIGADO");
        expect(situar(noItem, [criarItem(ItemEnum.PISTOLA, { quebrado: true })])[1])
            .toBe("DESLIGADO");
        expect(situar(noEstojo, [estojo])).toEqual([NO_ESTOJO, "DESLIGADO"]);
        expect(situar(noEstojo, [{ ...estojo, quebrado: true }])).toEqual([SOLTO, "DESLIGADO"]);
    });

    it("entre dois iguais só vale o maior, no dano e no resto", () => {
        const situar = (doms: readonly DomDto[]) => {
            const fraco = criarFragmento({ id: "a", modulo: VII, doms });
            const forte = criarFragmento({ id: "b", modulo: V, doms });
            return [fraco, forte].map((fragmento) =>
                calcular(fragmento, { fragmentos: [fraco, forte] }).doms[0].situacao);
        };
        expect(situar([defesa])).toEqual(["REPETIDO", "VALE"]);
        expect(situar([dano])).toEqual(["REPETIDO", "VALE"]);
    });

    it("os dois de um par somam, e um da carne disputa com eles", () => {
        const itens = [criarItem(ItemEnum.PISTOLA, { modificacoes: { AKIMBO: 1 } })];
        const noPar = { modulo: V, doms: [dano], uso: ACOPLADO, itemId: itens[0].id };
        const [a, b] = ["a", "b"].map((id) => criarFragmento({ ...noPar, id }));
        const carne = criarFragmento({ id: "c", modulo: III, doms: [dano, defesa] });
        const situar = (modulo: ModuloFragmentoEnum) => {
            const fragmentos = [a, b, { ...carne, modulo }];
            return fragmentos.map((fragmento) =>
                calcular(fragmento, { fragmentos, itens }).doms[0].situacao);
        };
        expect(situar(III)).toEqual(["VALE", "VALE", "VALE"]);
        expect(situar(ModuloFragmentoEnum.I)).toEqual(["REPETIDO", "REPETIDO", "VALE"]);
    });

    it("o custo segue a forma natural, o par Forjado, a Anomalia e o Estojo", () => {
        const par = criarItem(ItemEnum.PISTOLA, { forjado: true, modificacoes: { AKIMBO: 1 } });
        const forjado = criarFragmento({ modulo: V, uso: FORJADO, itemId: par.id });
        expect(calcular(criarFragmento({ modulo: V, formaNatural: true })).custo).toBe(3);
        expect(calcular(forjado, { itens: [par] }).custo).toBe(7);
        expect(calcular(forjado, {
            itens: [par], habilidades: [HabilidadeEnum.ANOMALIA],
        }).custo).toBe(14);
    });

    it("no Estojo, não desperta nem na Anomalia Biológica", () => {
        const itens = [criarItem(ItemEnum.ESTOJO_DE_CONTENCAO, { id: "e" })];
        const contido = criarFragmento({ uso: NO_ESTOJO, itemId: "e", desperto: true });
        const { doms: [dom] } = calcular(contido, { itens, emAnomaliaBiologica: true });
        expect(dom.desperto).toBe(false);
    });
});
