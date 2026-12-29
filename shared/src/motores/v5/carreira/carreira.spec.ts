import { describe, expect, it } from "vitest";

import { repetirAtributo } from "../atributos";
import { BaseAgente } from "../comum";
import { CalculadorDefesa } from "../defesa";
import {
    AtributoEnum, FuncaoBaseEnum, ItemEnum, LimiteCreditoEnum, ModuloFragmentoEnum,
    NivelAmeacaEnum, NumeroAgenteEnum, PatenteEnum, PesoCenaEnum, SigiloApoioEnum,
    SituacaoNovoAgenteEnum, TipoMissaoEnum,
} from "../enums";
import { validarEquipamentoInicial } from "../equipamento";
import { CalculadorSanidade, LIMITE_LESOES_MORTAIS, PESO_POR_AMEACA } from "../estado";
import { AMEACA_POR_MODULO, calcularModuloMetamorfose } from "../fragmentos";
import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { BONUS_AMALDICOADO } from "./aposentadoria.dados";
import { CalculadorAposentadoria, conferirAposentadoria } from "./calculador-aposentadoria";
import { CalculadorCarreira, type Missao } from "./calculador-carreira";
import { calcularBonusAnalista, calcularPrecoComFuncao, obterEfeitoFuncao } from "./funcao-base";
import { calcularDadosLegado, calcularEnergiaBrasas, listarBonusLegado } from "./legados";
import { LEGADOS } from "./legados.dados";
import { PEDIDOS_APOIO } from "./missao.dados";
import {
    calcularBonusMonetario, calcularDinheiroInicial, calcularNivelNovoAgente,
    calcularPrestigioNovoAgente, DEGRAUS_HERANCA, obterDegrauHeranca,
} from "./novo-agente";
import { obterPatentePorPrestigio } from "./patentes";
import { PATENTES } from "./patentes.dados";
import {
    calcularPrecoSuprimento, calcularValorEntrega, calcularVendaIrregular,
} from "./precos-missao";

const {
    AGENTE, OPERADOR, EXPERIENTE, VETERANO, FORCA_TAREFA, OPERACOES_ESPECIAIS, LIDER_OPERACIONAL,
} = PatenteEnum;
const dinheiro = (valor: number): string => `D$ ${valor.toLocaleString("pt-BR")}`;

describe("patente — livro, Prestígio, Patentes e Agente", () => {
    it("quem cai de 23 para 19 mantém a patente por uma missão", () => {
        const cair = (prestigio: number, chanceUsada = false) =>
            new CalculadorCarreira(FORCA_TAREFA).avaliarQueda(prestigio, chanceUsada);
        expect(cair(19)).toEqual({ patente: FORCA_TAREFA, segundaChance: true });
        expect(cair(19, true)).toEqual({ patente: VETERANO, segundaChance: false });
        expect(cair(21, true)).toEqual({ patente: FORCA_TAREFA, segundaChance: false });
        expect(cair(33).patente).toBe(PatenteEnum.FORCA_TAREFA_ESPECIAL);
    });

    it("o crédito cobre a faixa da patente e as de baixo", () => {
        const { ALTO, MEDIO, ELEVADO } = LimiteCreditoEnum;
        const veterano = new CalculadorCarreira(VETERANO);
        expect([MEDIO, ALTO, ELEVADO].map((faixa) => veterano.cobreGasto(faixa)))
            .toEqual([true, true, false]);
    });
});

describe("missão — livro, Recompensas e Pedir Apoio à Fundação", () => {
    const { DIRETA, CAMPANHA } = TipoMissaoEnum;

    it("a Campanha de 3 dias paga D$ 10.800 e 3 de Prestígio na Força Tarefa", () => {
        const pagar = (missao: Omit<Missao, "cumprida">, cumprida = true) =>
            new CalculadorCarreira(FORCA_TAREFA).calcularRecompensa({ ...missao, cumprida });
        expect(pagar({ tipo: CAMPANHA, diasPagos: 3 }))
            .toEqual({ salario: 10800, prestigio: 3 });
        expect(pagar({ tipo: DIRETA }))
            .toEqual({ salario: 3600, prestigio: 1 });
        expect(pagar({ tipo: CAMPANHA, diasPagos: 2 }, false))
            .toEqual({ salario: 7200, prestigio: 0 });
        expect(pagar({ tipo: CAMPANHA, diasPagos: 0 }).salario).toBe(0);
    });

    it("as taxas e os acessos são os do livro", () => {
        const [tabela] = lerTabelas(lerSecao("Pedir Apoio à Fundação"));
        Object.values(PEDIDOS_APOIO).forEach(({ taxa, patenteMinima }, indice) => {
            const { nome } = PATENTES.find(({ patente }) => patente === patenteMinima)!;
            expect(tabela[indice + 1].slice(2)).toEqual([dinheiro(taxa), nome]);
        });
    });

    it("o que falta vira dívida até 1 salário; passar disso nega o pedido", () => {
        const { CONFIDENCIAL, SECRETO, PUBLICO } = SigiloApoioEnum;
        const pedir = (sigilo: SigiloApoioEnum, valor: number, divida = 0) =>
            new CalculadorCarreira(EXPERIENTE).avaliarPedido({ sigilo, dinheiro: valor, divida });
        expect(pedir(CONFIDENCIAL, 1000)).toEqual({ aceito: true, pago: 600, divida: 0 });
        expect(pedir(CONFIDENCIAL, 100)).toEqual({ aceito: true, pago: 100, divida: 500 });
        expect(pedir(CONFIDENCIAL, 0, 1400)).toEqual({ aceito: true, pago: 0, divida: 2000 });
        expect(pedir(CONFIDENCIAL, 0, 1401)).toEqual({ aceito: false, motivo: "DIVIDA" });
        expect(pedir(PUBLICO, 100, 2000)).toEqual({ aceito: true, pago: 100, divida: 2000 });
        expect(pedir(SECRETO, 9999)).toEqual({ aceito: false, motivo: "PATENTE" });
    });

    it("entregar paga 75% e vender o que ficou paga 25%", () => {
        const texto = lerTexto("Retornando após uma Missão");
        expect(texto).toContain("paga 75% do valor");
        expect(texto).toContain("só paga 25% do valor");
        expect([calcularValorEntrega(500), calcularVendaIrregular(1250)]).toEqual([375, 312]);
    });
});

describe("novo agente — livro, Iniciando um Novo Agente", () => {
    const { MORTE_OU_INICIO, APOSENTADORIA, CONTENCAO } = SituacaoNovoAgenteEnum;
    const calcular = (
        media: number, situacao: SituacaoNovoAgenteEnum, ehExperimento = false,
    ): number => calcularPrestigioNovoAgente({ prestigios: [media], situacao, ehExperimento });

    it("Nível: a média ao inteiro mais próximo, menos 1", () => {
        expect(calcularNivelNovoAgente([4, 4, 5, 7])).toBe(4);
        expect(calcularNivelNovoAgente([4, 5])).toBe(4);
        expect(calcularNivelNovoAgente([4, 4, 5])).toBe(3);
        expect([calcularNivelNovoAgente([0, 0]), calcularNivelNovoAgente([])]).toEqual([0, 0]);
    });

    it("Prestígio: os cinco exemplos com média 28", () => {
        expect(calcular(28, MORTE_OU_INICIO)).toBe(24);
        expect(calcular(28, APOSENTADORIA)).toBe(26);
        expect(calcular(28, MORTE_OU_INICIO, true)).toBe(23);
        expect(calcular(28, CONTENCAO)).toBe(23);
        expect(calcular(28, CONTENCAO, true)).toBe(19);
    });

    it("não passa do mínimo da patente da média; com Experimento, cai uma", () => {
        expect(calcular(22, MORTE_OU_INICIO)).toBe(21);
        expect(calcular(22, MORTE_OU_INICIO, true)).toBe(18);
        expect(calcular(12, CONTENCAO)).toBe(10);
        expect(calcular(68, CONTENCAO, true)).toBe(48);
        expect(calcular(66, MORTE_OU_INICIO)).toBe(66);
    });

    it("com média 0 ou negativa, o Experimento começa em −1, e ainda é Agente", () => {
        expect([calcular(0, MORTE_OU_INICIO), calcular(0, MORTE_OU_INICIO, true)]).toEqual([0, -1]);
        expect(obterPatentePorPrestigio(-1).patente).toBe(AGENTE);
        expect([calcular(-3, CONTENCAO), calcular(-3, CONTENCAO, true)]).toEqual([0, -1]);
        expect(calcularPrestigioNovoAgente({
            prestigios: [1, 0], situacao: MORTE_OU_INICIO, ehExperimento: true,
        })).toBe(0);
    });

    it("bônus monetário: D$ 36.000 com Prestígio 24, e nada no Nível 0", () => {
        expect(calcularBonusMonetario({ nivel: 7, prestigio: 24 })).toBe(36000);
        expect(calcularBonusMonetario({ nivel: 0, prestigio: 24 })).toBe(0);
        const [tabela] = lerTabelas(lerSecao("Bônus Monetário"));
        PATENTES.forEach(({ prestigioMinimo }, indice) => {
            const prestigio = Math.max(1, prestigioMinimo);
            const vezes = Number(tabela[indice + 1][1].replace("×", "").replace(",", "."));
            expect(calcularBonusMonetario({ nivel: 1, prestigio })).toBe(prestigio * 500 * vezes);
        });
    });

    it("dinheiro inicial de D$ 2.000 a D$ 5.000", () => {
        expect(calcularDinheiroInicial([1, 1, 1, 1])).toBe(2000);
        expect(calcularDinheiroInicial([4, 4, 4, 4])).toBe(5000);
    });

    it("equipamento inicial: até D$ 2.500 e 5 de peso, sem modificação", () => {
        const kit = criarItem(ItemEnum.KIT_MEDICO);
        expect(validarEquipamentoInicial([{ ...kit, quantidade: 2 }])).toEqual([]);
        expect(validarEquipamentoInicial([{ ...kit, quantidade: 3 }])).toHaveLength(2);
        const pistola = criarItem(ItemEnum.PISTOLA, { modificacoes: { CALIBRE: 1 } });
        expect(validarEquipamentoInicial([pistola])).toHaveLength(1);
    });
});

describe("herança — livro, Herança", () => {
    it("os degraus são os do livro, pelo Nível de quem carrega", () => {
        const tabela = lerTabelas(lerSecao("Herança"))[0];
        expect(DEGRAUS_HERANCA.map(({ degrau, nivelMinimo, custoMaximo }) =>
            [`${degrau}º`, String(nivelMinimo), `${custoMaximo} E`])).toEqual(tabela.slice(1));
        expect([0, 6, 7, 13, 14, 20].map((nivel) => obterDegrauHeranca(nivel).degrau))
            .toEqual([1, 1, 2, 2, 3, 3]);
    });
});

describe("a morte — livro, A Morte", () => {
    it("rola os dados de Vontade em D12, no mínimo 1", () => {
        const [dados] = lerTabelas(lerSecao("O que Sobrou da Vontade"));
        expect([1, 3, 5, 6].map((vontade) => {
            const { quantidade, faces } = calcularDadosLegado(vontade);
            return `${quantidade}D${faces}`;
        })).toEqual(dados[1].slice(1));
        expect(calcularDadosLegado(-2).quantidade).toBe(1);
    });

    it("os doze legados são os do livro", () => {
        const [, tabela] = lerTabelas(lerSecao("O que Sobrou da Vontade"));
        LEGADOS.forEach((legado, indice) => {
            const [numero, nome, efeito] = tabela[indice + 1];
            expect([numero, nome]).toEqual([String(indice + 1), legado.nome]);
            const numeros = [
                legado.resistirCondicoes, legado.testeAtaque, legado.danoAtaque, legado.defesa,
                legado.resistenciaDano, legado.limiteGasto, legado.testes?.valor, legado.iniciativa,
                legado.dadosMorrendo,
            ].filter((valor) => valor !== undefined);
            for (const valor of numeros) expect(efeito).toContain(String(valor));
        });
        const herdeiro = new BaseAgente(7, repetirAtributo(0), { bonus: listarBonusLegado(3) });
        expect(new CalculadorDefesa(herdeiro).calcularDefesa().total).toBe(19);
        expect([4, 5, 6, 9, 11].map((dado) => listarBonusLegado(dado).length))
            .toEqual([1, 3, 1, 2, 0]);
        const n = NumeroAgenteEnum;
        const { INTELECTO, MEDICINA, SENTIDOS, SOCIAL } = AtributoEnum;
        const listar = (dado: number): readonly unknown[] =>
            listarBonusLegado(dado).map(({ numero, atributo, valor }) => [numero, atributo, valor]);
        expect(listar(4)).toEqual([[n.RESISTENCIA_DANO, undefined, 2]]);
        expect(listar(5)).toEqual([INTELECTO, MEDICINA, SOCIAL]
            .map((atributo) => [n.VALOR_TESTE, atributo, 2]));
        expect(listar(6)).toEqual([[n.LIMITE_GASTO, undefined, 2]]);
        expect(listar(9)).toEqual([
            [n.VALOR_INICIATIVA, undefined, 3], [n.VALOR_TESTE, SENTIDOS, 2],
        ]);
        expect(() => listarBonusLegado(13)).toThrow(RangeError);
    });

    it("a Metamorfose segue o exemplo: Nível 13 com dois motivos é Módulo I", () => {
        const transformar = (
            nivel: number, fragmentosNaCarne = 0, fragmentosEmItens = 0,
            amplificadoresNoLimite = false,
        ) => calcularModuloMetamorfose({
            nivel, fragmentosNaCarne, fragmentosEmItens, amplificadoresNoLimite,
        });
        const { I, II, III, VII, ZERO } = ModuloFragmentoEnum;
        expect(transformar(13, 4, 0, true)).toBe(I);
        expect(AMEACA_POR_MODULO[I]).toBe(NivelAmeacaEnum.CATASTROFICA);
        expect([transformar(0), transformar(13), transformar(13, 2, 3)]).toEqual([VII, III, II]);
        expect([transformar(18, 3, 3, true), transformar(17, 3, 3, true), transformar(18, 3, 3)])
            .toEqual([ZERO, I, I]);
    });

    it("o Nível de Ameaça dá o peso padrão do Teste de Medo", () => {
        expect(Object.values(PESO_POR_AMEACA)).toEqual([null, ...Object.values(PesoCenaEnum)]);
    });
});

describe("aposentadoria — livro, Aposentadoria", () => {
    const aposentar = (patente: PatenteEnum, prestigio = 0) =>
        new CalculadorAposentadoria({ patente, prestigio });

    it("vem com 3 Mortais ativas ou com mais Traumas do que o limite", () => {
        const avaliar = (mortaisAtivas: number, traumasSemTratamento: number) =>
            conferirAposentadoria({ mortaisAtivas, traumasSemTratamento, limiteTraumas: 3 });
        expect(avaliar(2, 3)).toEqual({ corpo: false, mente: false });
        expect(avaliar(LIMITE_LESOES_MORTAIS, 4)).toEqual({ corpo: true, mente: true });
    });

    it("o funcionário deixa Prestígio × D$ 250 e tem o nível da patente", () => {
        expect([24, -1].map((prestigio) => aposentar(AGENTE, prestigio).calcularDinheiro()))
            .toEqual([6000, 0]);
        const [tabela] = lerTabelas(lerSecao("Tornar-se Funcionário"));
        for (const [nome, nivel] of tabela.slice(1)) {
            const { patente } = PATENTES.find((linha) => linha.nome === nome)!;
            expect(String(aposentar(patente).calcularNivelFuncao())).toBe(nivel);
        }
        expect(aposentar(EXPERIENTE).calcularNivelFuncao()).toBe(0);
    });

    it("cada função dá o número do livro", () => {
        const niveis = (funcao: FuncaoBaseEnum): readonly number[] =>
            [0, 1, 2, 3, 4, 5].map((nivel) => obterEfeitoFuncao(funcao, nivel));
        expect(niveis(FuncaoBaseEnum.TECNICO_AVANCADO)).toEqual([0, 2, 4, 7, 10, 15]);
        expect(niveis(FuncaoBaseEnum.INSTRUTOR_DE_ESQUADRAO)).toEqual([0, 1, 1, 2, 2, 3]);
        expect(niveis(FuncaoBaseEnum.VETERANO_DE_COMBATE)).toEqual([0, 7, 6, 5, 4, 3]);
        expect(niveis(FuncaoBaseEnum.CONSULTOR_DE_ARMAMENTO)).toEqual([0, 10, 20, 30, 40, 50]);
        expect(niveis(FuncaoBaseEnum.CIRURGIAO_PRIVADO)[5]).toBe(500);
    });

    it("quem sai treina o sucessor pela patente", () => {
        const [tabela] = lerTabelas(lerSecao("Sair da Fundação"));
        for (const [nomes, pontos] of tabela.slice(1)) {
            for (const nome of nomes.split(" e ")) {
                const { patente } = PATENTES.find((linha) => linha.nome === nome)!;
                expect(String(aposentar(patente).obterPontosTreinamento())).toBe(pontos);
            }
        }
        expect(aposentar(OPERADOR).obterPontosTreinamento()).toBe(0);
    });

    it("as funções no preço e nos testes, as Brasas e o Suprimento", () => {
        const { CONSULTOR_DE_ARMAMENTO, FORNECEDOR_ESPECIALIZADO } = FuncaoBaseEnum;
        expect(calcularPrecoComFuncao(1500, FORNECEDOR_ESPECIALIZADO, 3)).toBe(1050);
        expect(calcularPrecoComFuncao(250, CONSULTOR_DE_ARMAMENTO, 5)).toBe(125);
        expect(calcularPrecoComFuncao(250, CONSULTOR_DE_ARMAMENTO, 0)).toBe(250);
        expect([1, 2, 5].map(calcularBonusAnalista)).toEqual([
            { teste: 1, ataqueOuReacao: 0 }, { teste: 2, ataqueOuReacao: 1 },
            { teste: 5, ataqueOuReacao: 2 },
        ]);
        expect(calcularEnergiaBrasas(7)).toBe(9);
        expect(calcularPrecoSuprimento(350)).toBe(700);
    });

    it("o Experimento deixa um fragmento pela patente e a maldição ao sucessor", () => {
        const [tabela] = lerTabelas(lerSecao("Contido ou Exterminado"));
        for (const [nome, modulo] of tabela.slice(2)) {
            const { patente } = PATENTES.find((linha) => linha.nome === nome)!;
            expect(aposentar(patente).obterModuloCarne()).toBe(modulo);
        }
        expect([AGENTE, EXPERIENTE].map((patente) => aposentar(patente).obterModuloCarne()))
            .toEqual([ModuloFragmentoEnum.VII, ModuloFragmentoEnum.VII]);
        expect(aposentar(OPERACOES_ESPECIAIS).obterModuloCarne())
            .toBe(ModuloFragmentoEnum.III);
        expect(aposentar(LIDER_OPERACIONAL).obterModuloCarne()).toBe(ModuloFragmentoEnum.II);
        const sucessor = new BaseAgente(0, repetirAtributo(4), { bonus: BONUS_AMALDICOADO });
        expect(new CalculadorSanidade({ marcas: [] }).calcularLimiteTraumas(sucessor).total)
            .toBe(7);
    });
});
