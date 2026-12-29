import { describe, expect, it } from "vitest";

import { repetirAtributo } from "../atributos";
import { BaseAgente, type BonusDto as Bonus } from "../comum";
import { ItemEnum, NumeroAgenteEnum, PatenteEnum, TipoDanoEnum } from "../enums";
import { CalculadorDefesa } from "../defesa";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { validarItensEmUso } from "./bonus";
import { CalculadorEquipamento } from "./calculador-equipamento";
import { CalculadorInventario, estaSobrecarregado } from "./calculador-inventario";
import { calcularVendaItem } from "./calculador-preco";
import {
    calcularAplicacaoCampo, calcularCustoReparoBase, calcularMontagemExplosivo,
    calcularReparoCampo,
} from "./campo";
import type { ItemAgenteDto } from "./equipamento.dtos";
import { contarVagas } from "./item-agente";
import { ITENS } from "./itens.dados";
import {
    calcularPrecoItem, calcularTrocaModificacoes, listarModificacoesAceitas, validarItem,
} from "./modificacoes";
import { calcularPesoItem } from "./peso";
import { calcularCenasMunicao, contarUsosItem, gastarUso, OPERACIONAIS_CONSUMIVEIS } from "./usos";

const { FISICO, BALISTICO, MENTAL } = TipoDanoEnum;

describe("listarModificacoesAceitas — livro, Akimbo, Escudos, Exóticos e Armazenamento", () => {
    const aceita = (...args: Parameters<typeof listarModificacoesAceitas>): string[] =>
        Object.keys(listarModificacoesAceitas(...args));

    it("Akimbo só em item de uma mão da lista", () => {
        const comPar = Object.values(ItemEnum).filter((item) => aceita(item).includes("AKIMBO"));
        expect(comPar).toEqual([
            "ARMA_LEVE", "ARMA_MEDIANA", "PISTOLA", "SUBMETRALHADORA", "ESCUDO_LEVE",
            "ESCUDO_MEDIO",
        ]);
    });

    it("o Acessório não aceita Letal", () => {
        expect(aceita(ItemEnum.ACESSORIO_DE_COMBATE)).not.toContain("LETAL");
        expect(aceita(ItemEnum.ACESSORIO_DE_COMBATE)).toContain("REFORCADA");
    });

    it("a exótica só abre a lista de referência com a Faz Parte", () => {
        expect(aceita(ItemEnum.MOTOSSERRA)).toEqual(["FAZ_PARTE"]);
        expect(aceita(ItemEnum.MOTOSSERRA, { FAZ_PARTE: 2 })).toContain("LETAL");
        expect(aceita(ItemEnum.TORRETA, { FAZ_PARTE: 2 })).toContain("CALIBRE");
        expect(aceita(ItemEnum.BAZUCA).sort())
            .toEqual(["ALCANCE", "MIRA_DOT", "MIRA_LASER", "TATICA"]);
    });

    it("o escudo só recebe as de corpo a corpo com o Combativo", () => {
        expect(aceita(ItemEnum.ESCUDO_PESADO)).not.toContain("REFORCADA");
        expect(aceita(ItemEnum.ESCUDO_PESADO, { COMBATIVO: 1 })).toContain("REFORCADA");
        expect(aceita(ItemEnum.POCHETE)).toEqual(["BOLSO_TATICO"]);
        expect(aceita(ItemEnum.GASOLINA)).toEqual(aceita(ItemEnum.MUNICAO_9MM));
    });
});

describe("validarItem — livro, Patentes e Restrições", () => {
    const validar = (
        item: ItemEnum, modificacoes: ItemAgenteDto["modificacoes"], patente: PatenteEnum,
    ): readonly string[] => validarItem({ item: criarItem(item, { modificacoes }), patente });

    it("limita empilhamentos e vagas pela patente", () => {
        const { VETERANO, AGENTE } = PatenteEnum;
        const seis = { POTENCIA: 2, CALIBRE: 2, MIRA_DOT: 2 };
        expect(validar(ItemEnum.PISTOLA, seis, VETERANO)).toEqual([]);
        expect(validar(ItemEnum.PISTOLA, { ...seis, TATICA: 1 }, VETERANO)).toHaveLength(1);
        expect(validar(ItemEnum.PISTOLA, { CALIBRE: 3 }, VETERANO)).toHaveLength(1);
        expect(validar(ItemEnum.PISTOLA, { POTENCIA: 2 }, AGENTE)).toHaveLength(1);
        expect(contarVagas(seis)).toBe(6);
    });

    it("acusa bloqueio, modificação de outra categoria e compra incompleta", () => {
        const lider = PatenteEnum.LIDER_OPERACIONAL;
        expect(validar(ItemEnum.ARMA_GRANDE, { PESADA: 2, VELOZ: 1 }, lider)).toHaveLength(1);
        expect(validar(ItemEnum.ARMA_GRANDE, { PLASMA: 2, GALVANICA: 2 }, lider)).toHaveLength(1);
        expect(validar(ItemEnum.ARMA_GRANDE, { CALIBRE: 1 }, lider)).toHaveLength(1);
        expect(validar(ItemEnum.ARMA_GRANDE, { PESADA: 1 }, lider)).toHaveLength(1);
        const municao = { INSTAVEL: 1, POLVORA_DENSA: 1 };
        expect(validar(ItemEnum.MUNICAO_9MM, municao, lider)).toHaveLength(1);
    });

    it("o explosivo montado com sucata não olha a patente, só a lista e os bloqueios", () => {
        const conferir = (modificacoes: ItemAgenteDto["modificacoes"], montado: boolean) =>
            validarItem({
                item: criarItem(ItemEnum.GRANADA_DE_FRAGMENTACAO, { modificacoes, montado }),
                patente: PatenteEnum.AGENTE,
            });
        expect(conferir({ POTENTE: 3 }, false)).not.toEqual([]);
        expect(conferir({ POTENTE: 3 }, true)).toEqual([]);
        expect(conferir({ POSICIONAVEL: 1, ADESIVA: 1 }, true)).toHaveLength(1);
    });

    it("não limita o item de herança", () => {
        const item = criarItem(ItemEnum.PISTOLA, { modificacoes: { CALIBRE: 3 }, heranca: true });
        expect(validarItem({ item, patente: PatenteEnum.AGENTE })).toEqual([]);
    });
});

describe("calcularPrecoItem — livro, Custo, Peso e Aplicação em Campo", () => {
    const calcular = (item: ItemEnum, modificacoes = {}, forjado = false): number =>
        calcularPrecoItem({ item, modificacoes, forjado }).total;

    it("cobra por categoria, e uma vez só o que começa com 2 empilhamentos", () => {
        expect(calcular(ItemEnum.PISTOLA, { POTENCIA: 2, CALIBRE: 2 })).toBe(500 + 500 + 1000);
        expect(calcular(ItemEnum.PISTOLA, { POTENCIA: 3 })).toBe(1500);
        expect(calcular(ItemEnum.MUNICAO_9MM, { INSTAVEL: 2 })).toBe(300);
        expect(calcular(ItemEnum.MISSIL, { POTENTE: 1 })).toBe(1250);
        expect(calcular(ItemEnum.MOCHILA_MEDIANA, { CAMADAS_EXTRAS: 2 })).toBe(1350);
        expect(calcular(ItemEnum.TORRETA, { FAZ_PARTE: 2, CALIBRE: 1 })).toBe(8500);
    });

    it("o par custa mais um item e encarece as outras em 50%", () => {
        expect(calcular(ItemEnum.PISTOLA, { AKIMBO: 1 })).toBe(1000);
        expect(calcular(ItemEnum.PISTOLA, { AKIMBO: 1, CALIBRE: 2 })).toBe(2500);
    });

    it("o Forjado sai de graça, com as modificações pelo dobro; a venda é a metade", () => {
        expect(calcular(ItemEnum.ARMA_GRANDE, { REFORCADA: 1 }, true)).toBe(1000);
        expect(calcular(ItemEnum.PISTOLA, { AKIMBO: 1 }, true)).toBe(0);
        expect(calcular(ItemEnum.PISTOLA, { AKIMBO: 1, CALIBRE: 2 }, true)).toBe(2 * 1500);
        expect(calcularVendaItem(1500)).toBe(750);
    });
});

describe("calcularTrocaModificacoes — livro, Custo, Peso e Aplicação em Campo", () => {
    const trocar = (
        antes: ItemAgenteDto["modificacoes"], depois: ItemAgenteDto["modificacoes"],
    ) => calcularTrocaModificacoes({
        item: { item: ItemEnum.PISTOLA, modificacoes: antes }, modificacoes: depois,
    });

    it("cobra o que entra e soma à parte o que sai", () => {
        const { custo, retirado } = trocar(
            { CALIBRE: 2, MIRA_LASER: 1 }, { CALIBRE: 3, POTENCIA: 2 },
        );
        expect(custo).toEqual({
            total: 1000,
            parcelas: [{ origem: "Calibre", valor: 500 }, { origem: "Potência", valor: 500 }],
        });
        expect(retirado).toBe(500);
        expect(trocar({ CALIBRE: 2 }, { CALIBRE: 2 }))
            .toMatchObject({ custo: { total: 0 }, retirado: 0 });
    });

    it("o Akimbo depois das outras custa o mesmo que antes", () => {
        const depois = trocar({}, { CALIBRE: 2 }).custo.total
            + trocar({ CALIBRE: 2 }, { CALIBRE: 2, AKIMBO: 1 }).custo.total;
        const antes = trocar({}, { AKIMBO: 1 }).custo.total
            + trocar({ AKIMBO: 1 }, { AKIMBO: 1, CALIBRE: 2 }).custo.total;
        expect(depois).toBe(antes);
        expect(antes).toBe(500 + 2 * 750);
    });
});

describe("usos — livro, Munições, Consumíveis e Kits", () => {
    const usos = (item: ItemEnum, modificacoes = {}) => contarUsosItem({ item, modificacoes });

    it("a munição dura cenas, e a Munição Extra soma 1 e 2", () => {
        expect(usos(ItemEnum.MUNICAO_9MM)).toBe(3);
        expect(calcularCenasMunicao({
            item: ItemEnum.GASOLINA, modificacoes: { MUNICAO_EXTRA: 2 },
        })).toBe(3);
        expect(usos(ItemEnum.GASOLINA, { MUNICAO_EXTRA: 3 })).toBe(4);
    });

    it("os Consumíveis são os do livro, e o Lockpick tem 3 usos", () => {
        const doLivro = lerTabelas(lerSecao("Consumíveis"))[0].slice(1).map(([nome]) => nome);
        expect(OPERACIONAIS_CONSUMIVEIS.map((item) => ITENS[item].nome)).toEqual(doLivro);
        expect(usos(ItemEnum.LOCKPICK)).toBe(3);
        expect(lerTexto("Kits e Ferramentas")).toContain("3 usos; falhar gasta um uso");
        expect([ItemEnum.BANDAGEM, ItemEnum.MOLOTOV, ItemEnum.REFEICAO].map((item) => usos(item)))
            .toEqual([1, 1, 1]);
        expect([ItemEnum.DESFIBRILADOR, ItemEnum.KIT_DE_REPARO, ItemEnum.PISTOLA]
            .map((item) => usos(item))).toEqual([null, null, null]);
    });

    it.each([
        [{ quantidade: 2, gastos: 0, usos: 3, gasto: 1 }, { quantidade: 2, gastos: 1 }],
        [{ quantidade: 2, gastos: 2, usos: 3, gasto: 1 }, { quantidade: 1, gastos: 0 }],
        [{ quantidade: 2, gastos: 2, usos: 3, gasto: 2 }, { quantidade: 1, gastos: 1 }],
        [{ quantidade: 1, gastos: 2, usos: 3, gasto: 2 }, { quantidade: 0, gastos: 0 }],
        [{ quantidade: 5, gastos: 0, usos: 1, gasto: 1 }, { quantidade: 4, gastos: 0 }],
    ])("gasta %o e sobra %o", (dto, sobra) => expect(gastarUso(dto)).toEqual(sobra));
});

describe("peso — livro, Custo, Peso, Akimbo e Armazenamento", () => {
    const pesar = (item: ItemAgenteDto, itens: ItemAgenteDto[] = [], paiol = false): number =>
        calcularPesoItem({ item, itens, paiol }).total;
    const comModificacoes = (
        item: ItemEnum, modificacoes: ItemAgenteDto["modificacoes"],
    ): number => pesar(criarItem(item, { modificacoes }));

    it("soma 0,2 por empilhamento, e 0,5 na Blindada e na Pesada", () => {
        expect(comModificacoes(ItemEnum.PISTOLA, { CALIBRE: 3 })).toBe(1.6);
        expect(comModificacoes(ItemEnum.ARMA_GRANDE, { PESADA: 3, LETAL: 1 })).toBe(4.7);
        expect(comModificacoes(ItemEnum.COLETE_DE_KEVLAR, { BLINDADA: 2 })).toBe(3);
    });

    it("no par, só a arma dobra; as modificações contam uma vez", () => {
        expect(comModificacoes(ItemEnum.PISTOLA, { AKIMBO: 1, CALIBRE: 2 })).toBe(2.4);
        expect(comModificacoes(ItemEnum.ESCUDO_MEDIO, { AKIMBO: 1 })).toBe(4);
    });

    it("alivia até 1, sem nunca aumentar quem já pesava menos", () => {
        expect(comModificacoes(ItemEnum.ARMADURA_PESADA, { CAMUFLADA: 2 })).toBe(2);
        expect(comModificacoes(ItemEnum.COLETE_DE_KEVLAR, { CAMUFLADA: 3 })).toBe(1);
        expect(comModificacoes(ItemEnum.COLETE_LEVE, { CAMUFLADA: 1 })).toBe(0.5);
        expect(comModificacoes(ItemEnum.FUZIL_DE_ASSALTO, { FURTIVA: 2, CALIBRE: 1 })).toBe(1.2);
        expect(comModificacoes(ItemEnum.ESCUDO_MEDIO, { AKIMBO: 1, DISFARCADA: 2 })).toBe(2);
    });

    it("corta pela metade com o Paiol e com o Compartimento, com mínimo de 0,5", () => {
        const granada = criarItem(ItemEnum.GRANADA_DE_MAO);
        expect(pesar(granada, [], true)).toBe(0.5);
        expect(pesar(criarItem(ItemEnum.MOLOTOV), [], true)).toBe(0.5);
        expect(pesar(criarItem(ItemEnum.SUCATA_DE_EXPLOSIVOS), [], true)).toBe(0.5);
        expect(pesar(criarItem(ItemEnum.MISSIL), [], true)).toBe(3);
        const kit = criarItem(ItemEnum.KIT_MEDICO);
        const mochila = criarItem(ItemEnum.MOCHILA_MEDIANA, {
            modificacoes: { COMPARTIMENTO_MEDICO: 2 }, alvos: [ItemEnum.KIT_MEDICO],
        });
        expect(pesar(kit, [mochila])).toBe(1);
        expect(pesar(kit, [{ ...mochila, emUso: false }])).toBe(2);
        expect(pesar(criarItem(ItemEnum.REANIMADOR), [mochila])).toBe(3);
        const trocada = { ...mochila, alvos: [ItemEnum.REANIMADOR] };
        expect(pesar(criarItem(ItemEnum.REANIMADOR), [trocada])).toBe(1);
    });

    it("a mochila vestida não pesa, nem as modificações dela; guardada, pesa", () => {
        const mochila = criarItem(ItemEnum.MOCHILA_CARGUEIRA, {
            modificacoes: { CAMADAS_EXTRAS: 2 },
        });
        expect(pesar(mochila)).toBe(0);
        expect(pesar({ ...mochila, emUso: false })).toBe(1.4);
    });

    it("soma as unidades, tira as da Pochete e conta 1 por fragmento solto", () => {
        const itens = [
            criarItem(ItemEnum.BANDAGEM, { quantidade: 3 }),
            criarItem(ItemEnum.GRANADA_DE_MAO, { quantidade: 5, naPochete: 4 }),
            criarItem(ItemEnum.POCHETE),
        ];
        expect(new CalculadorInventario({ itens, fragmentosSoltos: 2 }).calcularPesoCarregado())
            .toBe(3.6);
    });

    it.each([[-1, 0], [0, 3], [1, 5], [6, 30]])("Força %i carrega %i", (forca, total) => {
        const agente = new BaseAgente(0, repetirAtributo(forca));
        expect(new CalculadorInventario({ itens: [] }).calcularMaximo(agente).total).toBe(total);
    });

    it("lotado não é Sobrecarregado; 0,1 a mais já é", () => {
        expect(estaSobrecarregado(5, 5)).toBe(false);
        expect(estaSobrecarregado(5.1, 5)).toBe(true);
        expect(estaSobrecarregado(0.1 + 0.2, 0.3)).toBe(false);
    });
});

describe("CalculadorEquipamento — livro, Proteções e Escudos", () => {
    const calcularTipos = (bonus: readonly Bonus[]) =>
        new CalculadorDefesa(new BaseAgente(0, repetirAtributo(0), { bonus }))
            .calcularResistencias().tipos;
    const resistir = (itens: readonly ItemAgenteDto[], tanque = 0) => {
        const equipamento = new CalculadorEquipamento({
            itens, resistenciaPorItem: tanque ? [{ origem: "Tanque", valor: tanque }] : [],
        });
        const tipos = calcularTipos(equipamento.listarBonus());
        return [FISICO, BALISTICO].map((tipo) => tipos[tipo].total);
    };

    it("dá 14 no exemplo do livro: Armadura com Blindada 2 e Escudo-Barreira", () => {
        const armadura = criarItem(ItemEnum.ARMADURA_PESADA, { modificacoes: { BLINDADA: 2 } });
        expect(resistir([armadura, criarItem(ItemEnum.ESCUDO_BARREIRA_MOVEL)])).toEqual([14, 14]);
    });

    it("o Tanque soma também no escudo: 7 + 4 = 11", () => {
        const itens = [criarItem(ItemEnum.ARMADURA_PESADA), criarItem(ItemEnum.ESCUDO_PESADO)];
        expect(resistir(itens, 1)).toEqual([11, 11]);
    });

    it("o par dobra só a base do escudo", () => {
        const par = criarItem(ItemEnum.ESCUDO_MEDIO, { modificacoes: { AKIMBO: 1, REVESTIDA: 2 } });
        expect(resistir([par])).toEqual([6, 6]);
    });

    it("Camuflada não leva a resistência abaixo de 0 nem cria outra", () => {
        const colete = criarItem(ItemEnum.COLETE_LEVE, { modificacoes: { CAMUFLADA: 3 } });
        expect(resistir([colete])).toEqual([0, 0]);
    });

    it("conta um item de cada lugar, só em uso e inteiro", () => {
        const kevlar = criarItem(ItemEnum.COLETE_DE_KEVLAR);
        const armadura = criarItem(ItemEnum.ARMADURA_PESADA);
        expect(resistir([kevlar, armadura])).toEqual([6, 6]);
        expect(resistir([kevlar, { ...armadura, emUso: false }])).toEqual([3, 3]);
        expect(resistir([kevlar, { ...armadura, quebrado: true }])).toEqual([3, 3]);
        expect(validarItensEmUso({ itens: [kevlar, armadura] })).toHaveLength(1);
    });

    it("Ajustada, Sintonizador, penalidades, mochila e Tática caem no número certo", () => {
        const bonus = new CalculadorEquipamento({
            itens: [
                criarItem(ItemEnum.ARMADURA_PESADA, {
                    modificacoes: { AJUSTADA: 3, SINTONIZADOR_NEURAL: 2 },
                }),
                criarItem(ItemEnum.ESCUDO_LEVE, { modificacoes: { AJUSTADA: 2 } }),
                criarItem(ItemEnum.MOCHILA_PEQUENA, {
                    modificacoes: { COMPARTIMENTOS_EXTRAS: 2, CAMADAS_EXTRAS: 1 },
                }),
                criarItem(ItemEnum.PISTOLA, { modificacoes: { TATICA: 1 }, emUso: false }),
                criarItem(ItemEnum.ARMA_LEVE, { modificacoes: { TATICA: 1 } }),
            ],
        }).listarBonus();
        const somar = (numero: NumeroAgenteEnum): number => bonus
            .filter((item) => item.numero === numero)
            .reduce((total, { valor }) => total + valor, 0);
        expect(somar(NumeroAgenteEnum.DEFESA)).toBe(3);
        expect(somar(NumeroAgenteEnum.RESISTIR)).toBe(2);
        expect(somar(NumeroAgenteEnum.ESQUIVAR)).toBe(-2);
        expect(somar(NumeroAgenteEnum.DADOS_TESTE)).toBe(-1);
        expect(somar(NumeroAgenteEnum.INVENTARIO)).toBe(7);
        expect(somar(NumeroAgenteEnum.DADOS_INICIATIVA)).toBe(1);
        const mental = new CalculadorEquipamento({
            itens: [criarItem(ItemEnum.FONES_DE_RUIDO_BRANCO, { quantidade: 2 })],
        });
        expect(calcularTipos(mental.listarBonus())[MENTAL].total).toBe(2);
    });
});

describe("validarItensEmUso — livro, Armazenamento", () => {
    it("confere a Pochete: 4 itens de até 1 de peso", () => {
        const pochete = criarItem(ItemEnum.POCHETE);
        const bandagens = criarItem(ItemEnum.BANDAGEM, { quantidade: 5, naPochete: 4 });
        expect(validarItensEmUso({ itens: [pochete, bandagens] })).toEqual([]);
        expect(validarItensEmUso({ itens: [bandagens] })).toHaveLength(1);
        const cheia = { ...bandagens, naPochete: 5 };
        expect(validarItensEmUso({ itens: [pochete, cheia] })).toHaveLength(1);
        const kit = criarItem(ItemEnum.KIT_MEDICO, { naPochete: 1 });
        expect(validarItensEmUso({ itens: [pochete, kit] })).toHaveLength(1);
        const granada = criarItem(ItemEnum.GRANADA_DE_FRAGMENTACAO, {
            modificacoes: { POTENTE: 1 }, naPochete: 1, emUso: false,
        });
        expect(validarItensEmUso({ itens: [pochete, granada] })).toHaveLength(1);
        expect(validarItensEmUso({ itens: [pochete, granada], paiol: true })).toEqual([]);
    });

    it("a Pochete só tira peso do inventário em uso e inteira", () => {
        const granadas = criarItem(ItemEnum.GRANADA_DE_FRAGMENTACAO, {
            quantidade: 4, naPochete: 4, emUso: false,
        });
        const pesar = (pochete: Partial<ItemAgenteDto>): number => new CalculadorInventario({
            itens: [granadas, criarItem(ItemEnum.POCHETE, pochete)],
        }).calcularPesoCarregado();
        expect([pesar({}), pesar({ quebrado: true }), pesar({ emUso: false })])
            .toEqual([0, 4, 4.2]);
        expect(new CalculadorInventario({ itens: [granadas] }).calcularPesoCarregado()).toBe(4);
    });

    it("confere as mãos: duas no total, e uma na arma da Mão Pesada", () => {
        const { ARMA_GRANDE, ESCUDO_LEVE, PISTOLA, ESCUDO_BARREIRA_MOVEL } = ItemEnum;
        const conferir = (
            itens: readonly ItemEnum[], extra: Partial<ItemAgenteDto> = {}, maoPesada = false,
        ): number => validarItensEmUso({
            itens: itens.map((item) => criarItem(item, extra)), maoPesada,
        }).length;
        expect(conferir([PISTOLA, ESCUDO_LEVE])).toBe(0);
        expect(conferir([ARMA_GRANDE])).toBe(0);
        expect(conferir([ARMA_GRANDE, ESCUDO_LEVE])).toBe(1);
        expect(conferir([ARMA_GRANDE, ESCUDO_LEVE], {}, true)).toBe(0);
        expect(conferir([ItemEnum.FUZIL_DE_ASSALTO, ESCUDO_LEVE], {}, true)).toBe(1);
        expect(conferir([ItemEnum.FUZIL_DE_ASSALTO, ESCUDO_BARREIRA_MOVEL])).toBe(1);
        expect(conferir([ItemEnum.FUZIL_DE_ASSALTO, ESCUDO_BARREIRA_MOVEL], { emUso: false }))
            .toBe(0);
        expect(conferir([PISTOLA], { modificacoes: { AKIMBO: 1 } })).toBe(0);
        expect(conferir([PISTOLA, ItemEnum.ANCORA_MNEMONICA], { modificacoes: { AKIMBO: 1 } }))
            .toBe(1);
    });

    it("cada Compartimento vale para um item só", () => {
        const mochila = criarItem(ItemEnum.MOCHILA_MEDIANA, {
            modificacoes: { COMPARTIMENTO_MEDICO: 2 },
            alvos: [ItemEnum.KIT_MEDICO, ItemEnum.REANIMADOR],
        });
        const kit = criarItem(ItemEnum.KIT_MEDICO);
        const reanimador = criarItem(ItemEnum.REANIMADOR);
        const itens = [mochila, kit, reanimador];
        expect(calcularPesoItem({ item: kit, itens }).total)
            .toBeLessThan(calcularPesoItem({ item: kit, itens: [] }).total);
        expect(calcularPesoItem({ item: reanimador, itens }))
            .toEqual(calcularPesoItem({ item: reanimador, itens: [] }));
        expect(validarItensEmUso({ itens })).toHaveLength(1);
        expect(validarItensEmUso({ itens: [{ ...mochila, alvos: undefined }, kit] }))
            .toEqual(["Falta escolher o item do Compartimento Médico."]);
    });
});

describe("em campo — livro, Aplicação em Campo, Reparo e Montar Explosivo", () => {
    it("aplica com DT 10, 20 e 30, até Intelecto vezes", () => {
        expect([1, 2, 3].map((empilhamento) =>
            calcularAplicacaoCampo({ empilhamento, intelecto: 2 }).dt)).toEqual([10, 20, 30]);
        expect(calcularAplicacaoCampo({ empilhamento: 1, intelecto: -1 }).tentativas).toBe(0);
    });

    it("repara pelo maior empilhamento, e na base pelo peso", () => {
        const dts = [{}, { CALIBRE: 1 }, { CALIBRE: 1, MIRA_DOT: 2 }, { CALIBRE: 3 }]
            .map((modificacoes) => calcularReparoCampo({
                item: criarItem(ItemEnum.PISTOLA, { modificacoes }), intelecto: 3,
            }).dt);
        expect(dts).toEqual([10, 15, 25, 35]);
        expect(calcularCustoReparoBase(2.4)).toBe(120);
    });

    it("monta com a DT do explosivo, e +10 sem o Explosivo Caseiro", () => {
        const base = {
            explosivo: ItemEnum.GRANADA_DE_FRAGMENTACAO,
            atributos: criarAtributos({ INTELECTO: 4 }),
        };
        expect(calcularMontagemExplosivo({ ...base, resultado: 32, explosivoCaseiro: true }))
            .toEqual({
                dt: 20, sucesso: true, empilhamentos: 2, modificacoesDiferentes: 3, defeitos: 0,
            });
        expect(calcularMontagemExplosivo({ ...base, resultado: 19 }))
            .toMatchObject({ dt: 30, sucesso: false, defeitos: 3 });
        expect(() => calcularMontagemExplosivo({
            ...base, explosivo: ItemEnum.GRANADA_DE_IMPACTO, resultado: 30,
        })).toThrow(RangeError);
    });
});
