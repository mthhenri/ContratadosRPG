import { describe, expect, it } from "vitest";

import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { escreverFormula, somarFormulas } from "../comum";
import {
    AtributoEnum, ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, NumeroAgenteEnum, TipoDanoEnum,
    UsoFragmentoEnum,
} from "../enums";
import { CalculadorDoms, listarBonusAnomalia } from "./calculador-doms";
import type { Dom, FragmentoAgente } from "./fragmento-agente";
import { MODULOS } from "./fragmentos.dados";
import { LeitorDom } from "./leitor-dom";

const { VII, VI, I, ZERO } = ModuloFragmentoEnum;
const { ACOPLADO, NA_CARNE, NO_ESTOJO, SOLTO } = UsoFragmentoEnum;

const LIVRO = lerTexto("Dom");
const VITALIDADE: Dom = { molde: MoldeDomEnum.VITALIDADE };
const DANO: Dom = { molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } };

/** Um fragmento na carne, com um Dom só. O `id` é o próprio Módulo. */
function criarFragmento(
    modulo: ModuloFragmentoEnum, dom: Dom, extra: Partial<FragmentoAgente> = {},
): FragmentoAgente {
    return { id: modulo, modulo, doms: [dom], uso: NA_CARNE, ...extra };
}

/** Os dados de dano como o livro os escreve. */
function escreverDano(calculador: CalculadorDoms, itemId?: string): readonly string[] {
    return calculador.listarDano({ itemId }).map(({ origem, dados }) =>
        escreverFormula(somarFormulas([{ origem, dados, fixo: 0 }])));
}

describe("LeitorDom — livro, Dom", () => {
    it("em cada Módulo, soma o que as tabelas dizem", () => {
        const tabelas = lerTabelas(lerSecao("Dom"));
        const [dano, , , controle] = tabelas;
        const vitalidade = tabelas.find((tabela) => tabela[1][0] === "Vida máxima")!;

        MODULOS.slice(0, -1).forEach((modulo, indice) => {
            const linha = indice + 1;

            for (const desperto of [false, true]) {
                const criar = (dom: Dom) => criarFragmento(modulo, dom, { desperto });
                const doDano = new CalculadorDoms({ fragmentos: [criar(DANO)] });

                expect(escreverDano(doDano)).toEqual([dano[linha][desperto ? 2 : 1]]);

                const calculador = new CalculadorDoms({ fragmentos: [criar(VITALIDADE)] });
                const [vida, dadoVigor] = calculador.listarBonus();

                expect(`+${vida.valor}`).toBe(vitalidade[1][linha]);
                expect(Boolean(dadoVigor)).toBe(desperto);
            }

            const dom = { molde: MoldeDomEnum.CONTROLE } as const;
            const { bonusDt } = new LeitorDom({
                fragmento: criarFragmento(modulo, dom), dom, indice, desperto: false,
            }).obterNumeros();

            expect(`+${bonusDt}`).toBe(controle[linha][1]);
        });
    });

    it("Desperto, cada opção da Proteção cresce do jeito dela", () => {
        expect(LIVRO).toContain("RD ganha +1 de Defesa; Defesa ganha resistência a dano 1; "
            + "resistência Mental ganha +1 na reação Resistir");

        const crescer = (opcao: "RD" | "DEFESA" | "MENTAL") => {
            const dom = { molde: MoldeDomEnum.PROTECAO, opcao } as const;
            const fragmentos = [criarFragmento(VII, dom, { desperto: true })];

            return new CalculadorDoms({ fragmentos }).listarBonus().at(-1);
        };

        const { DEFESA, RESISTENCIA_DANO, RESISTIR } = NumeroAgenteEnum;

        expect(crescer("RD")).toMatchObject({ numero: DEFESA, valor: 1 });
        expect(crescer("DEFESA")).toMatchObject({ numero: RESISTENCIA_DANO, valor: 1 });
        expect(crescer("MENTAL")).toMatchObject({ numero: RESISTIR, valor: 1 });
    });
});

describe("CalculadorDoms — livro, Usos e Dom", () => {
    it("com o mesmo molde e a mesma opção, vale só o maior", () => {
        expect(LIVRO).toContain("o VII Desperto vence o VI Adormecido");

        const desperto = criarFragmento(VII, VITALIDADE, { desperto: true });
        const adormecido = criarFragmento(VI, VITALIDADE);

        const calculador = new CalculadorDoms({ fragmentos: [adormecido, desperto] });

        expect(calculador.listarAtivos().map(({ fragmento }) => fragmento.modulo)).toEqual([VII]);
        expect(calculador.avaliarDom(desperto, VITALIDADE)).toBe("VALE");
        expect(calculador.avaliarDom(adormecido, VITALIDADE)).toBe("REPETIDO");
    });

    it("num item, o Dom para com ele guardado ou Quebrado; solto e contido, nunca vale", () => {
        const avaliar = (uso: UsoFragmentoEnum, estado = {}) => {
            const item = criarItem(ItemEnum.PISTOLA, { id: "arma", ...estado });
            const fragmento = criarFragmento(VII, VITALIDADE, { uso, itemId: "arma" });

            return new CalculadorDoms({ fragmentos: [fragmento], itens: [item] })
                .avaliarDom(fragmento, VITALIDADE);
        };

        expect(avaliar(ACOPLADO)).toBe("VALE");
        expect(avaliar(ACOPLADO, { emUso: false })).toBe("DESLIGADO");
        expect(avaliar(ACOPLADO, { quebrado: true })).toBe("DESLIGADO");
        expect(avaliar(SOLTO)).toBe("DESLIGADO");
        expect(avaliar(NO_ESTOJO)).toBe("DESLIGADO");
    });

    it("no par Akimbo, o Dano dos dois se soma; na carne, vale em todo ataque", () => {
        expect(lerTexto("Usos")).toContain("o Dano dos dois se soma");

        const pistola = criarItem(ItemEnum.PISTOLA, { id: "par", modificacoes: { AKIMBO: 1 } });
        const noPar = { uso: ACOPLADO, itemId: "par" };

        const calculador = new CalculadorDoms({
            itens: [pistola],
            fragmentos: [
                criarFragmento(VII, DANO, { ...noPar, id: "um" }),
                criarFragmento(VII, DANO, { ...noPar, id: "dois" }),
                criarFragmento(VI, DANO),
            ],
        });

        // O par dá 2D6, que vence o 1D8 da carne. No soco, só a carne vale.
        expect(escreverDano(calculador, "par")).toEqual(["1D6", "1D6"]);
        expect(escreverDano(calculador)).toEqual(["1D8"]);
        expect(calculador.listarDano({ itemId: "outro", semNaCarne: true })).toEqual([]);
    });

    it("a Anomalia sobe um Módulo, e a Anomalia Biológica desperta todos, menos o contido", () => {
        const ativar = (modulo: ModuloFragmentoEnum, uso = NA_CARNE) => {
            const agente = { fragmentos: [], anomalia: true, emAnomaliaBiologica: true };
            const fragmento = criarFragmento(modulo, VITALIDADE, { uso });
            const ativo = new CalculadorDoms(agente).ativarDom(fragmento, VITALIDADE);

            return { linha: MODULOS[ativo.indice], desperto: ativo.desperto };
        };

        expect(ativar(VII)).toEqual({ linha: VI, desperto: true });
        expect(ativar(I)).toEqual({ linha: I, desperto: true });
        expect(ativar(ZERO)).toEqual({ linha: I, desperto: true });
        expect(ativar(VII, NO_ESTOJO)).toEqual({ linha: VI, desperto: false });
    });

    it("em Anomalia Biológica, −1 dado em cada um dos atributos", () => {
        expect(lerTexto("Anomalia Biológica e Metamorfose")).toContain("−1 dado em todos os testes");

        const bonus = listarBonusAnomalia();

        expect(bonus).toHaveLength(Object.values(AtributoEnum).length);
        expect(new Set(bonus.map(({ valor }) => valor))).toEqual(new Set([-1]));
    });
});
