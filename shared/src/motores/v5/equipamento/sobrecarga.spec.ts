import { describe, expect, it } from "vitest";

import { CalculadorAtaque } from "../dano";
import { ItemEnum, ModificacaoEnum } from "../enums";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { calcularReativacao } from "./campo";
import type { ItemAgenteDto } from "./equipamento.dtos";
import {
    contarVezes, listarModificacoesVigentes, listarSobrecarregaveis, podeSobrecarregar,
} from "./sobrecarga";

const { CALIBRE, MIRA_LASER, SANGRAMENTO } = ModificacaoEnum;

function criarPistola(parcial: Partial<ItemAgenteDto> = {}): ItemAgenteDto {
    return {
        ...criarItem(ItemEnum.PISTOLA), modificacoes: { CALIBRE: 2, MIRA_LASER: 1 }, ...parcial,
    };
}

function lerFormula(arma: ItemAgenteDto) {
    const ataque = new CalculadorAtaque({ arma, atributos: criarAtributos({}) });
    const { dados, fixo } = ataque.calcularDano().formula;
    return { dados, fixo };
}

describe("Sobrecarregar — livro, Engenheiro", () => {
    it("dobra o que a modificação dá e, desativada, ela não dá nada", () => {
        const normal = lerFormula(criarPistola());
        const semEla = lerFormula(criarPistola({ modificacoes: { MIRA_LASER: 1 } }));
        const dobrada = lerFormula(criarPistola({ sobrecarregada: CALIBRE }));
        const quatro = lerFormula(criarPistola({ modificacoes: { CALIBRE: 4, MIRA_LASER: 1 } }));
        expect(normal).not.toEqual(semEla);
        expect(dobrada).toEqual(quatro);
        expect(lerFormula(criarPistola({ desativada: CALIBRE }))).toEqual(semEla);
    });

    it("conta as vezes e tira a desativada da lista", () => {
        const item = criarPistola({ desativada: CALIBRE });
        expect(contarVezes(item, CALIBRE)).toBe(0);
        expect(contarVezes(item, MIRA_LASER)).toBe(1);
        expect(contarVezes({ sobrecarregada: CALIBRE }, CALIBRE)).toBe(2);
        expect(listarModificacoesVigentes(item).CALIBRE).toBeUndefined();
        expect(listarSobrecarregaveis(item)).toEqual([MIRA_LASER]);
    });

    it("só arma e Explosivo, e o escudo com Combativo", () => {
        expect(podeSobrecarregar(criarItem(ItemEnum.GRANADA_DE_MAO))).toBe(true);
        expect(podeSobrecarregar(criarItem(ItemEnum.ESCUDO_LEVE))).toBe(false);
        expect(podeSobrecarregar({
            ...criarItem(ItemEnum.ESCUDO_LEVE), modificacoes: { COMBATIVO: 1 },
        })).toBe(true);
        expect(listarSobrecarregaveis(criarItem(ItemEnum.KIT_MEDICO))).toEqual([]);
    });

    it("só oferece a que tem um número: a condição, a partir do 2º empilhamento", () => {
        const listar = (modificacoes: ItemAgenteDto["modificacoes"]) =>
            listarSobrecarregaveis({ ...criarItem(ItemEnum.ARMA_LEVE), modificacoes });
        expect(listar({ SANGRAMENTO: 1, POTENCIA: 1 })).toEqual([ModificacaoEnum.POTENCIA]);
        expect(listar({ SANGRAMENTO: 2 })).toEqual([SANGRAMENTO]);
        expect(listar({ AKIMBO: 1, FURTIVA: 1, FERVENTE: 1 })).toEqual([]);
    });

    it.each([[1, 22], [2, 27], [3, 35]])("reativar %i empilhamentos pede DT %i", (quantos, dt) => {
        const item = criarPistola({ modificacoes: { CALIBRE: quantos }, desativada: CALIBRE });
        expect(calcularReativacao({ item, intelecto: 3 })).toEqual({ dt, tentativas: 3 });
        expect(calcularReativacao({ item, intelecto: -1 }).tentativas).toBe(0);
    });
});
