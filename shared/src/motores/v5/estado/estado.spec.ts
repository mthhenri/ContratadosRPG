import { describe, expect, it } from "vitest";

import { CalculadorAtributos, NOME_ATRIBUTO, repetirAtributo } from "../atributos";
import { BaseAgente, type BonusDto as Bonus } from "../comum";
import { CalculadorDefesa } from "../defesa";
import { CalculadorDeslocamento, type EntradaDeslocamento } from "../deslocamento";
import {
    AtributoEnum, ClasseEnum, CondicaoEnum, DesvantagemProteseEnum, GrauLesaoEnum,
    MagnitudeMorteEnum, ModificadorMorteEnum, NumeroAgenteEnum, PesoCenaEnum, ReacaoEnum,
    TipoProteseEnum,
} from "../enums";
import { CalculadorEnergia, CalculadorVida } from "../saude";
import { CalculadorTestes } from "../testes";
import { criarAtributos } from "../_livro/atributos";
import { lerSecao, lerTabelas, lerTexto } from "../_livro/livro";
import { CalculadorCondicoes } from "./calculador-condicoes";
import { CalculadorLesoes } from "./calculador-lesoes";
import { CalculadorSanidade } from "./calculador-sanidade";
import { CONDICOES, GRUPOS_CONDICOES } from "./condicoes.dados";
import type { LesaoDto, MarcaSanidadeDto, ProteseDto } from "./estado.dtos";
import {
    adicionarLesao, calcularCustoProtese, calcularLesaoGolpe, contarMortaisAtivas,
    listarAtributosLesao, obterEfeitoLesao,
} from "./lesoes";
import { GRAUS_LESAO, LIMITE_LESOES_MORTAIS } from "./lesoes.dados";
import { avaliarTesteMorrendo, calcularDtInicialMorrendo, calcularDtMorrendo } from "./morrendo";
import { calcularEfeitoSanidade, contarTraumasSemTratamento } from "./sanidade";
import { CUSTO_TRATAMENTO_TRAUMA, DT_MAGNITUDE_MORTE, PESOS_CENA } from "./sanidade.dados";
import { avaliarTesteMedo, calcularDtMorte, obterPesoPorDt } from "./teste-medo";

const { LEVE, GRAVE, MORTAL } = GrauLesaoEnum;
const atributos = criarAtributos({ DESTREZA: 4, VIGOR: 4, FORCA: 4 });
const dinheiro = (valor: number): string => `D$ ${valor}`;
const criarBase = (bonus: readonly Bonus[] = []): BaseAgente =>
    new BaseAgente(7, atributos, { bonus });

describe("condições — livro, Resistindo às Condições", () => {
    it("tem os grupos e os atributos do livro", () => {
        const secao = lerTexto("Resistindo às Condições");
        const listar = (rotulo: string, fim: string): readonly string[] =>
            secao.split(`${rotulo}: `)[1].split(fim)[0].split(/, | e /).sort();
        const doGrupo = (grupo: string): readonly string[] => Object.values(CONDICOES)
            .filter((condicao) => condicao.grupo === grupo).map(({ nome }) => nome).sort();
        expect(doGrupo("MENTAL")).toEqual(listar("Mentais", ". Físicas"));
        expect(doGrupo("FISICA")).toEqual(listar("Físicas", ". As outras"));

        const [tabela] = lerTabelas(lerSecao("Resistindo às Condições"));
        const semTeste = tabela.find(([nome]) => nome === "Sem teste")![1];
        for (const { nome, resiste } of Object.values(CONDICOES)) {
            const linha = tabela.find(([atributo]) => (resiste.length === 1
                ? atributo === NOME_ATRIBUTO[resiste[0]]
                : atributo === "Luta ou Força"));
            if (resiste.length > 0) expect(linha![1]).toContain(nome);
            else if (nome !== "Enlouquecido") expect(semTeste).toContain(nome);
        }
    });

    it("diz em cada efeito os dados e a Defesa que o motor tira", () => {
        for (const condicao of Object.values(CondicaoEnum)) {
            const { efeito } = CONDICOES[condicao];
            const proprios = new CalculadorCondicoes({ condicoes: [condicao] }).listarBonus()
                .filter(({ origem }) => origem === CONDICOES[condicao].nome);
            for (const { numero, valor } of proprios) {
                if (numero === NumeroAgenteEnum.DADOS_TESTE) {
                    expect(efeito).toMatch(new RegExp(`${Math.abs(valor)} dado`));
                }
                if (numero === NumeroAgenteEnum.DEFESA) {
                    expect(efeito).toContain(`${Math.abs(valor)} de Defesa`);
                }
            }
        }
    });
});

describe("CalculadorCondicoes, bônus — livro, Condições", () => {
    const medir = (...condicoes: readonly CondicaoEnum[]) => {
        const bonus = new CalculadorCondicoes({ condicoes }).listarBonus();
        const base = criarBase(bonus);
        const dados = (atributo: AtributoEnum): number =>
            new CalculadorTestes(base).calcularDados(atributo).total;
        return { bonus, defesa: new CalculadorDefesa(base).calcularDefesa().total, dados };
    };
    const calcularMetros = (bonus: readonly Bonus[], cortes?: EntradaDeslocamento): number =>
        new CalculadorDeslocamento(criarBase(bonus)).calcularMetros(cortes).total;

    it("soma reduções diferentes, e a mesma condição não acumula", () => {
        expect(medir(CondicaoEnum.EXPOSTO).defesa).toBe(15);
        expect(medir(CondicaoEnum.EXPOSTO, CondicaoEnum.VULNERAVEL).defesa).toBe(10);
        expect(medir(CondicaoEnum.CAIDO, CondicaoEnum.SOBRECARREGADO, CondicaoEnum.EXPOSTO).defesa)
            .toBe(15);
        const { bonus } = medir(CondicaoEnum.EXPOSTO);
        expect(new CalculadorDefesa(criarBase(bonus)).calcularBloquear().total).toBe(19);
    });

    it("Sobrecarregado: Exposto, Lento e −2 dados em seis atributos", () => {
        const { bonus, dados } = medir(CondicaoEnum.SOBRECARREGADO);
        expect(bonus[0].origem).toBe("Sobrecarregado");
        expect(bonus.at(-1)!.origem).toBe("Exposto (Sobrecarregado)");
        expect([dados(AtributoEnum.DESTREZA), dados(AtributoEnum.SOCIAL)]).toEqual([1, 1]);
        const lento = new CalculadorCondicoes({ condicoes: [CondicaoEnum.SOBRECARREGADO] })
            .temCondicao(CondicaoEnum.LENTO);
        expect(calcularMetros(bonus, { lento })).toBe(4);
    });

    it("tira dados pelos grupos de atributo, e não enxergar conta uma vez", () => {
        const { DESTREZA, PONTARIA, VONTADE, SENTIDOS } = AtributoEnum;
        expect(medir(CondicaoEnum.ATORDOADO).dados(DESTREZA)).toBe(2);
        expect(medir(CondicaoEnum.ABALADO).dados(VONTADE)).toBe(0);
        expect(medir(CondicaoEnum.ABALADO).dados(DESTREZA)).toBe(3);
        expect(medir(CondicaoEnum.CANSADO).dados(DESTREZA)).toBe(2);
        expect(medir(CondicaoEnum.CANSADO, CondicaoEnum.ATORDOADO).dados(DESTREZA)).toBe(1);
        expect(medir(CondicaoEnum.BREU).dados(PONTARIA)).toBe(0);
        const cegoNoEscuro = medir(CondicaoEnum.BREU, CondicaoEnum.ESCURIDAO, CondicaoEnum.CEGO);
        expect(cegoNoEscuro.dados(SENTIDOS)).toBe(-1);
    });

    it("Enrijecido tira 2 m antes de o Lento cortar pela metade", () => {
        const { bonus } = medir(CondicaoEnum.ENRIJECIDO);
        expect(calcularMetros(bonus)).toBe(7);
        expect(calcularMetros(bonus, { lento: true })).toBe(3);
    });

    it("Morrendo traz Inconsciente e Vulnerável; acordado, Exposto e Lento", () => {
        const condicoes = [CondicaoEnum.MORRENDO];
        const listar = (acordado: boolean) =>
            new CalculadorCondicoes({ condicoes, acordado }).vigentes
                .map(({ condicao }) => condicao);
        expect(listar(false)).toEqual([
            CondicaoEnum.MORRENDO, CondicaoEnum.INCONSCIENTE, CondicaoEnum.VULNERAVEL,
        ]);
        expect(listar(true)).toEqual([
            CondicaoEnum.MORRENDO, CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO,
        ]);
    });
});

describe("CalculadorCondicoes, restrições — livro, Condições", () => {
    const { ESQUIVAR, BLOQUEAR, RESISTIR } = ReacaoEnum;
    const ver = (...condicoes: readonly CondicaoEnum[]) =>
        new CalculadorCondicoes({ condicoes }).obterRestricoes();

    it("corta as reações de cada condição", () => {
        expect(ver().reacoes).toEqual([ESQUIVAR, BLOQUEAR, RESISTIR]);
        expect(ver(CondicaoEnum.ELETRIFICADO).reacoes).toEqual([BLOQUEAR, RESISTIR]);
        expect(ver(CondicaoEnum.ENLOUQUECIDO).reacoes).toEqual([ESQUIVAR]);
        expect(ver(CondicaoEnum.AGARRADO).reacoes).toHaveLength(3);
        for (const condicao of [
            CondicaoEnum.VULNERAVEL, CondicaoEnum.IMOBILIZADO, CondicaoEnum.HESITANTE,
            CondicaoEnum.INCONSCIENTE, CondicaoEnum.MORRENDO,
        ]) expect(ver(condicao).reacoes).toEqual([]);
    });

    it("corta ataque, deslocamento, mira e ações", () => {
        expect(ver(CondicaoEnum.VULNERAVEL)).toMatchObject({ podeAtacar: true, acoes: 2 });
        expect(ver(CondicaoEnum.CEGO)).toMatchObject({ podeAtacar: true, podeMirar: false });
        expect(ver(CondicaoEnum.AGARRADO)).toMatchObject({
            podeAtacar: false, podeSeDeslocar: false, acoes: 1,
        });
        expect(ver(CondicaoEnum.HESITANTE)).toMatchObject({ podeAtacar: true, acoes: 1 });
        expect(ver(CondicaoEnum.MORRENDO)).toMatchObject({ podeAtacar: false, acoes: 0 });
        const acordado = { condicoes: [CondicaoEnum.MORRENDO], acordado: true };
        expect(new CalculadorCondicoes(acordado).obterRestricoes())
            .toMatchObject({ podeAtacar: true, acoes: 2, reacoes: [ESQUIVAR, BLOQUEAR, RESISTIR] });
    });
});

describe("lesões — livro, Lesões", () => {
    function criarLesao(
        grau: GrauLesaoEnum, protese?: ProteseDto, atributo = AtributoEnum.VIGOR,
    ): LesaoDto {
        return { id: `${grau}-${atributo}`, atributo, grau, ...(protese && { protese }) };
    }
    const converter = (desvantagem: DesvantagemProteseEnum, quebrada = false): ProteseDto =>
        ({ tipo: TipoProteseEnum.CONVERSAO, desvantagem, quebrada });
    const calcularVigor = (lesoes: readonly LesaoDto[]): number =>
        new CalculadorAtributos({ pontos: atributos, lesoes }).calcularValor(AtributoEnum.VIGOR)
            .total;
    const reparo: ProteseDto = { tipo: TipoProteseEnum.REPARO };

    it("segue o exemplo do livro: 170 de dano contra 110 de Vida é Grave", () => {
        const golpear = (dano: number, vidaMaxima = 110) =>
            calcularLesaoGolpe({ dano, vidaMaxima });
        expect(golpear(170)).toBe(GRAVE);
        expect([109, 110, 164, 165, 219, 220].map((dano) => golpear(dano)))
            .toEqual([null, LEVE, LEVE, GRAVE, GRAVE, MORTAL]);
        expect([145, 146].map((dano) => golpear(dano, 97))).toEqual([LEVE, GRAVE]);
    });

    it("escolhe entre os físicos, ou entre os mentais no dano Mental", () => {
        expect(listarAtributosLesao(false)).toContain(AtributoEnum.PONTARIA);
        expect(listarAtributosLesao(true)).toContain(AtributoEnum.MEDICINA);
        expect(listarAtributosLesao(true)).toHaveLength(5);
    });

    it("Leve tira 1 dado, Grave tira 3 do resultado, e as duas convivem", () => {
        const lesoes = new CalculadorLesoes([criarLesao(LEVE), criarLesao(GRAVE)]);
        const testes = new CalculadorTestes(criarBase(lesoes.listarBonus()));
        expect(testes.calcularDados(AtributoEnum.VIGOR).total).toBe(2);
        expect(testes.calcularValorFixo(AtributoEnum.VIGOR).total).toBe(4);
        expect(calcularVigor([criarLesao(GRAVE)])).toBe(4);
    });

    it("a Mortal tira 2 pontos e refaz tudo o que usa o atributo", () => {
        const vida = (lesoes: readonly LesaoDto[]): number => new CalculadorVida(
            new BaseAgente(7, repetirAtributo(calcularVigor(lesoes))), ClasseEnum.COMBATENTE,
        ).calcularMaxima().total;
        expect(vida([])).toBe(97);
        expect(vida([criarLesao(MORTAL)])).toBe(84);
        expect(vida([criarLesao(MORTAL), criarLesao(MORTAL)])).toBe(71);
        expect(atributos.VIGOR).toBe(4);
    });

    it("próteses: o Reparo desce um grau, a Conversão apaga o efeito", () => {
        expect(obterEfeitoLesao(criarLesao(GRAVE, reparo))).toMatchObject({ dados: -1, valor: 0 });
        expect(obterEfeitoLesao(criarLesao(MORTAL, reparo)))
            .toMatchObject({ pontos: -2, perda: false });
        const { PESADA, EXIGENTE, QUEBRADICA } = DesvantagemProteseEnum;
        const exigente = criarLesao(MORTAL, converter(EXIGENTE));
        expect(obterEfeitoLesao(exigente)).toMatchObject({ pontos: 0, perda: false });
        const comExigente = criarBase(new CalculadorLesoes([exigente]).listarBonus());
        expect(new CalculadorEnergia(comExigente, ClasseEnum.COMBATENTE)
            .calcularLimiteGasto().total).toBe(8);
        const pesadas = GRAUS_LESAO.map((grau) => criarLesao(grau, converter(PESADA)));
        expect(pesadas.map((lesao) => new CalculadorLesoes([lesao]).calcularPesoProteses()))
            .toEqual([1, 2, 3]);
        expect(new CalculadorLesoes([...pesadas, exigente]).calcularPesoProteses()).toBe(6);
        expect(obterEfeitoLesao(criarLesao(GRAVE, converter(QUEBRADICA))).valor).toBe(0);
        expect(obterEfeitoLesao(criarLesao(GRAVE, converter(QUEBRADICA, true))).valor).toBe(-3);
    });

    it("suprimir tira o efeito, mas os 2 pontos da Mortal continuam", () => {
        expect(obterEfeitoLesao({ ...criarLesao(LEVE), suprimida: true }).dados).toBe(0);
        expect(obterEfeitoLesao({ ...criarLesao(MORTAL), suprimida: true }))
            .toEqual({ dados: 0, valor: 0, pontos: -2, perda: false });
    });

    it("duas do mesmo grau sobem, em cadeia, e a Mortal é o fim", () => {
        const receber = (lesoes: readonly LesaoDto[], ...graus: readonly GrauLesaoEnum[]) =>
            graus.reduce(
                (atuais, grau, indice) => adicionarLesao(atuais, {
                    id: `n${indice}`, grau, atributo: AtributoEnum.VIGOR,
                }), lesoes,
            );
        const graus = (lesoes: readonly LesaoDto[]) => lesoes.map(({ grau }) => grau);
        expect(graus(receber([], LEVE, GRAVE))).toEqual([LEVE, GRAVE]);
        expect(graus(receber([], LEVE, LEVE))).toEqual([GRAVE]);
        expect(graus(receber([], GRAVE, LEVE, LEVE))).toEqual([MORTAL]);
        expect(graus(receber([], MORTAL, MORTAL))).toEqual([MORTAL, MORTAL]);
        const outroAtributo = criarLesao(LEVE, undefined, AtributoEnum.LUTA);
        expect(graus(receber([outroAtributo], LEVE))).toEqual([LEVE, LEVE]);
        const comProtese = criarLesao(LEVE, converter(DesvantagemProteseEnum.PESADA));
        const [evoluida] = receber([comProtese], LEVE);
        expect(evoluida).toEqual({ id: "n0", atributo: AtributoEnum.VIGOR, grau: GRAVE });
        /** A Grave com Reparo tem o efeito de Leve, mas segue Grave: só outra Grave se junta. */
        const reparada = criarLesao(GRAVE, reparo);
        expect(graus(receber([reparada], LEVE))).toEqual([GRAVE, LEVE]);
        expect(receber([reparada], GRAVE)).toEqual([{ ...evoluida, grau: MORTAL }]);
    });

    it("conta as Mortais ativas: Reparo conta, Conversão não, até a Quebradiça quebrar", () => {
        const { PESADA, QUEBRADICA } = DesvantagemProteseEnum;
        const contar = (...proteses: readonly (ProteseDto | undefined)[]) =>
            contarMortaisAtivas(proteses.map((protese) => criarLesao(MORTAL, protese)));
        expect(contar(undefined, reparo, converter(PESADA))).toBe(2);
        expect(contar(undefined, reparo, converter(QUEBRADICA, true))).toBe(LIMITE_LESOES_MORTAIS);
    });

    it("os preços são os do livro, com o Cirurgião Privado", () => {
        const [tabela] = lerTabelas(lerSecao("Próteses e Neuropróteses"));
        Object.values(TipoProteseEnum).forEach((tipo, linha) => {
            const custos = GRAUS_LESAO.map((grau) => calcularCustoProtese({ grau, tipo }));
            expect(custos.map((custo) => (custo === null ? "—" : dinheiro(custo))))
                .toEqual(tabela[linha + 1].slice(1));
        });
        const { CONVERSAO } = TipoProteseEnum;
        expect(calcularCustoProtese({ grau: LEVE, tipo: CONVERSAO, nivelCirurgiao: 5 })).toBe(500);
    });
});

describe("Sanidade — livro, Sanidade", () => {
    const { TRAUMATICA, DEVASTADORA, INCONCEBIVEL, INQUIETANTE } = PesoCenaEnum;
    const criarMarca = (
        peso: PesoCenaEnum, extra: Partial<MarcaSanidadeDto> = {},
    ): MarcaSanidadeDto => ({
        id: peso, tipo: "MEDO", gatilho: "água escura", peso, presente: true, ...extra,
    });

    it("as tabelas de peso e de magnitude são as do livro", () => {
        const [pesos] = lerTabelas(lerSecao("Teste de Medo"));
        expect(Object.values(PESOS_CENA).map(({ dt, corte }) => [
            String(dt), corte ? `−${corte}` : "—",
        ])).toEqual(pesos.slice(1).map((linha) => linha.slice(1)));
        const [mortes] = lerTabelas(lerSecao("Lidando com a Morte"));
        expect(Object.values(DT_MAGNITUDE_MORTE).map(String))
            .toEqual(mortes.slice(1).map((linha) => linha[2]));
        expect(lerTexto("Trauma")).toContain(`por ${dinheiro(CUSTO_TRATAMENTO_TRAUMA)}`);
    });

    it("soma os modificadores da morte, até DT 40, e o corte segue a DT final", () => {
        const { BRUTAL, CULPADO, SACRIFICIO_HEROICO } = ModificadorMorteEnum;
        const { PERIFERICA, IMPORTANTE, IRRELEVANTE } = MagnitudeMorteEnum;
        expect(calcularDtMorte({ magnitude: PERIFERICA, modificadores: [BRUTAL] })).toBe(25);
        expect(calcularDtMorte({ magnitude: IMPORTANTE, modificadores: [CULPADO] })).toBe(40);
        const leve = calcularDtMorte({
            magnitude: IRRELEVANTE, modificadores: [SACRIFICIO_HEROICO],
        });
        expect([leve, obterPesoPorDt(leve)]).toEqual([10, INQUIETANTE]);
        expect([25, 40].map(obterPesoPorDt)).toEqual([TRAUMATICA, INCONCEBIVEL]);
    });

    it("segue o exemplo: DT 25, com 15 ou menos ganha um Trauma direto", () => {
        const testar = (resultado: number, extra = {}) =>
            avaliarTesteMedo({ resultado, dt: 25, ...extra });
        expect([25, 24, 16, 15].map((resultado) => testar(resultado)))
            .toEqual([null, "MEDO", "MEDO", "TRAUMA"]);
        expect(testar(24, { jaTemMedo: true })).toBe("TRAUMA");
        expect(testar(24, { falhaViraTrauma: true })).toBe("TRAUMA");
    });

    it("com dois gatilhos, −2 dados e só o maior corte", () => {
        const marcas = [criarMarca(TRAUMATICA), criarMarca(DEVASTADORA), criarMarca(INQUIETANTE)];
        const medir = calcularEfeitoSanidade;
        expect(medir({ marcas: marcas.slice(0, 1) })).toEqual({ dados: -1, corte: 1 });
        expect(medir({ marcas })).toEqual({ dados: -2, corte: 2 });
        expect(medir({ marcas, ehExperimento: true })).toEqual({ dados: -3, corte: 2 });
        expect(calcularEfeitoSanidade({
            marcas: [criarMarca(INCONCEBIVEL, { presente: false })], ehExperimento: true,
        })).toEqual({ dados: 0, corte: 0 });
    });

    it("tratamento e remédios tiram só a parte deles", () => {
        const medir = (extra: Partial<MarcaSanidadeDto>) =>
            calcularEfeitoSanidade({ marcas: [criarMarca(DEVASTADORA, extra)] });
        expect(medir({ tipo: "TRAUMA", tratado: true })).toEqual({ dados: -1, corte: 0 });
        expect(medir({ suprimido: "DADO" })).toEqual({ dados: 0, corte: 2 });
        expect(medir({ suprimido: "TUDO" })).toEqual({ dados: 0, corte: 0 });
    });

    it("a Fobia da Cicatriz conta como gatilho, sem corte", () => {
        const marcas = [criarMarca(TRAUMATICA)];
        const medir = (dto: object) =>
            calcularEfeitoSanidade({ marcas, fobiaPresente: true, ...dto });
        expect(medir({ marcas: [] })).toEqual({ dados: -1, corte: 0 });
        expect(medir({ marcas: [], ehExperimento: true }).dados).toBe(-1);
        expect(medir({})).toEqual({ dados: -2, corte: 1 });
        expect(new CalculadorSanidade({ marcas }).listarBonus()).toHaveLength(10);
        expect(new CalculadorSanidade({ marcas: [] }).listarBonus()).toEqual([]);
    });

    it("o limite de Traumas é Vontade + 1, e − 1 no Experimento, sem ficar negativo", () => {
        const limitar = (
            vontade: number, ehExperimento = false, bonus: readonly Bonus[] = [],
        ): number => new CalculadorSanidade({ marcas: [], ehExperimento })
            .calcularLimiteTraumas(new BaseAgente(0, repetirAtributo(vontade), { bonus })).total;
        expect([limitar(4), limitar(4, true), limitar(1, true), limitar(-1, true)])
            .toEqual([5, 3, 0, 0]);
        const bonus = [{ numero: NumeroAgenteEnum.LIMITE_TRAUMAS, origem: "Conselheiro", valor: 2 }];
        expect(limitar(4, false, bonus)).toBe(7);
        expect(contarTraumasSemTratamento([
            criarMarca(TRAUMATICA), criarMarca(TRAUMATICA, { tipo: "TRAUMA" }),
            criarMarca(TRAUMATICA, { tipo: "TRAUMA", tratado: true }),
        ])).toBe(1);
    });
});

describe("Morrendo — livro, Zerando a Vida e Morrendo", () => {
    it("a DT inicial é a da tabela e sobe 5 por turno", () => {
        const [tabela] = lerTabelas(lerSecao("Zerando a Vida e Morrendo"));
        [null, ...GRAUS_LESAO].forEach((lesao, indice) => {
            const inicial = calcularDtInicialMorrendo({ lesao });
            expect(String(inicial)).toBe(tabela[indice + 1][1].split(" ")[0]);
            expect([2, 3, 4].map((turno) => calcularDtMorrendo(inicial, turno)).join(", "))
                .toBe(tabela[indice + 1][2].replace("…", ""));
        });
    });

    it("segue o exemplo: Grave dá 15 e 20; caindo de novo, recomeça em 25", () => {
        const inicial = calcularDtInicialMorrendo({ lesao: GRAVE });
        expect([1, 2].map((turno) => calcularDtMorrendo(inicial, turno))).toEqual([15, 20]);
        const proximaDt = calcularDtMorrendo(inicial, 3);
        expect(calcularDtInicialMorrendo({ proximaDt })).toBe(25);
        expect(calcularDtInicialMorrendo({ proximaDt, lesao: LEVE })).toBe(30);
    });

    it("passar segura, falhar mata, e o crítico só acorda quem alcança a DT", () => {
        const testar = (total: number, critico = false) =>
            avaliarTesteMorrendo({ total, critico, dt: 15 });
        expect([testar(15), testar(14)]).toEqual(["RESISTE", "MORRE"]);
        expect([testar(24, true), testar(14, true)]).toEqual(["ACORDA", "MORRE"]);
    });
});

describe("GRUPOS_CONDICOES", () => {
    it("põe cada condição em um grupo, uma vez", () => {
        const agrupadas = GRUPOS_CONDICOES.flatMap((grupo) => grupo.condicoes);
        expect([...agrupadas].sort()).toEqual(Object.values(CondicaoEnum).sort());
    });
});
