import { describe, expect, it } from "vitest";

import { repetirAtributo } from "../atributos";
import {
    BaseAgente, escreverFormula, somarFormulas, type BonusDto as Bonus, type DadoDto,
} from "../comum";
import { CalculadorDefesa } from "../defesa";
import {
    AtributoEnum, ClasseEnum, ItemEnum, ModuloFragmentoEnum, MoldeDomEnum, NumeroAgenteEnum,
    PatenteEnum, ReacaoEnum, SubtipoDanoEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import type { ItemAgenteDto } from "../equipamento";
import { CalculadorEnergia, CalculadorVida } from "../saude";
import { CalculadorTestes } from "../testes";
import { criarAtributos } from "../_livro/atributos";
import { criarItem } from "../_livro/itens";
import { lerSecao, lerTabelas } from "../_livro/livro";
import { CalculadorDoms, listarBonusAnomalia } from "./calculador-doms";
import { CalculadorFragmentos } from "./calculador-fragmentos";
import { podeCarregarFragmento, validarFragmentos } from "./custos";
import {
    CONTROLE_DOM, CUSTO_MODULO, DANO_DOM, DEFESA_DOM, DEFESA_DOM_COM_REACAO, MERCADO_FRAGMENTO,
    MODULOS, SUSTENTO_VIDA, VITALIDADE_DOM,
} from "./fragmentos.dados";
import type { DomDto, FragmentoAgenteDto } from "./fragmentos.dtos";
import { LeitorDom } from "./leitor-dom";
import {
    calcularModuloCriatura, deixaModuloZero, extrairFragmento, podeComprarFragmento,
} from "./modulos";
import { listarFragmentosVigentes } from "./usos";

const { VII, VI, V, IV, III, II, I, ZERO } = ModuloFragmentoEnum;
const { NA_CARNE, ACOPLADO, FORJADO, SOLTO, NO_ESTOJO } = UsoFragmentoEnum;

let contador = 0;
function criarFragmento(
    modulo: ModuloFragmentoEnum, doms: readonly DomDto[],
    extra: Partial<FragmentoAgenteDto> = {},
): FragmentoAgenteDto {
    return { id: `f${contador++}`, modulo, doms, uso: NA_CARNE, ...extra };
}
const vitalidade: DomDto = { molde: MoldeDomEnum.VITALIDADE };
const defesa: DomDto = {
    molde: MoldeDomEnum.PROTECAO, opcao: "DEFESA", reacao: ReacaoEnum.ESQUIVAR,
};
const danoFisico: DomDto = { molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } };

function escreverDados(dados: readonly DadoDto[]): string {
    return escreverFormula(somarFormulas([{ origem: "", dados, fixo: 0 }]));
}

describe("tabelas — livro, Fragmentos", () => {
    const daSecao = (titulo: string, ocorrencia = 1) => lerTabelas(lerSecao(titulo, ocorrencia));

    it("Módulo pelo Nível da criatura e custo", () => {
        const [[niveis, modulos]] = daSecao("Módulos");
        niveis.slice(1).forEach((faixa, indice) => {
            for (const nivel of faixa.split("–").map(Number)) {
                expect(calcularModuloCriatura(nivel)).toBe(modulos[indice + 1]);
            }
        });
        const [[, custos]] = daSecao("Fragmentos").filter(([linha]) => linha[8] === "0");
        expect(custos.slice(1).map(Number)).toEqual(CUSTO_MODULO);
    });

    it("os números de cada molde", () => {
        const [dano, teste, protecao, controle, sustento, dominio, vida, fenomeno] = daSecao("Dom");
        dano.slice(1).forEach(([modulo, adormecido, desperto], indice) => {
            expect(modulo).toBe(MODULOS[indice]);
            expect(escreverDados(DANO_DOM[indice].adormecido)).toBe(adormecido);
            expect(escreverDados(DANO_DOM[indice].desperto)).toBe(desperto);
            expect(teste[indice + 1].slice(1)).toEqual([
                `+${indice + 1}`, `+${indice + 1} e +1 dado`,
            ]);
            const reacao = DEFESA_DOM_COM_REACAO.includes(indice) ? " e +1 em uma reação" : "";
            expect(protecao[indice + 1].slice(1)).toEqual([
                String(indice + 1), `+${DEFESA_DOM[indice]} de Defesa${reacao}`, String(indice + 1),
            ]);
            expect(controle[indice + 1][1]).toBe(`+${CONTROLE_DOM[indice]}`);
            const { adormecido: cura, desperto: curaDesperta } = SUSTENTO_VIDA[indice];
            expect(sustento[indice + 1].slice(1)).toEqual([
                `${escreverDados(cura)} · ${escreverDados(curaDesperta)}`,
                `+${indice + 1}`, `+${indice + 1}`,
            ]);
            expect(dominio[1][indice + 1]).toBe(`+${indice + 1}`);
            expect(vida[1][indice + 1]).toBe(`+${VITALIDADE_DOM[indice]}`);
            const numeros = new LeitorDom({
                fragmento: criarFragmento(VII, []), indice, desperto: false,
                dom: { molde: MoldeDomEnum.FENOMENO },
            }).obterNumeros();
            expect(fenomeno[1][indice + 1]).toBe(`${numeros.metros} m`);
            expect(fenomeno[2][indice + 1]).toBe({
                "1_TURNO": "1 turno", "1_MINUTO": "1 minuto", CENA: "até o fim da cena",
            }[numeros.duracao!]);
        });
    });

    it("compra, venda e patente mínima", () => {
        const [tabela] = lerTabelas(lerSecao("Fragmentos")).filter(([linha]) =>
            linha[3] === "Patente mínima");
        const dinheiro = (valor: number): string => `D$ ${valor.toLocaleString("pt-BR")}`;
        for (const modulo of MODULOS.slice(0, -1)) {
            const { venda, compra } = MERCADO_FRAGMENTO[modulo]!;
            expect(tabela.find(([nome]) => nome === String(modulo))!.slice(1, 3))
                .toEqual([dinheiro(venda), dinheiro(compra)]);
        }
        expect(MERCADO_FRAGMENTO.ZERO).toBeNull();
        expect(podeComprarFragmento(VII, PatenteEnum.AGENTE)).toBe(false);
        expect(podeComprarFragmento(VII, PatenteEnum.OPERADOR)).toBe(true);
        expect(podeComprarFragmento(I, PatenteEnum.OPERACOES_ESPECIAIS)).toBe(false);
        expect(podeComprarFragmento(ZERO, PatenteEnum.LIDER_OPERACIONAL)).toBe(false);
    });
});

describe("extrairFragmento — livro, Extração", () => {
    it("segue o exemplo da criatura de Nível 7", () => {
        const extrair = (resultado: number, critico = false) =>
            extrairFragmento({ nivelCriatura: 7, resultado, critico });
        expect([12, 13, 21, 22, 31, 32].map((resultado) => extrair(resultado)))
            .toEqual([null, VI, VI, V, V, IV]);
        expect(extrair(24, true)).toBe(IV);
    });

    it("não passa do I nem fica abaixo do VII; o Zero só sai da Apocalíptica", () => {
        expect(extrairFragmento({ nivelCriatura: 20, resultado: 60 })).toBe(I);
        expect(extrairFragmento({ nivelCriatura: 0, resultado: 10 })).toBe(VII);
        expect(deixaModuloZero(18, true)).toBe(true);
        expect(deixaModuloZero(17, true)).toBe(false);
        expect(deixaModuloZero(20, false)).toBe(false);
    });
});

describe("custo, piso e Anomalia Biológica — livro, Custo e Anomalia Biológica", () => {
    type FragmentoCusto = Pick<FragmentoAgenteDto, "modulo" | "uso" | "formaNatural">;
    const custarUm = (fragmento: FragmentoCusto, anomalia = false): number =>
        new CalculadorFragmentos({ fragmentos: [], anomalia }).calcularCusto(fragmento);

    it("cobra o Módulo anterior na forma natural, dobra na Anomalia e zera no Estojo", () => {
        const custo = (modulo: ModuloFragmentoEnum, formaNatural = false, anomalia = false) =>
            custarUm({ modulo, uso: NA_CARNE, formaNatural }, anomalia);
        expect([custo(IV), custo(IV, true), custo(VII, true), custo(ZERO, true)])
            .toEqual([7, 5, 1, 18]);
        expect([custo(IV, false, true), custo(IV, true, true)]).toEqual([14, 10]);
        expect(custarUm({ modulo: I, uso: NO_ESTOJO })).toBe(0);
        expect(custarUm({ modulo: V, uso: SOLTO })).toBe(5);
    });

    it("a forma natural só dá desconto imposto: solto, ele custa o do próprio Módulo", () => {
        const custo = (uso: UsoFragmentoEnum, modulo = V) =>
            custarUm({ modulo, uso, formaNatural: true });
        expect([NA_CARNE, ACOPLADO, FORJADO].map((uso) => custo(uso))).toEqual([3, 3, 3]);
        expect([custo(SOLTO), custo(SOLTO, VII), custo(NO_ESTOJO)]).toEqual([5, 2, 0]);
    });

    it("o Forjado num par Akimbo custa 50% a mais de Energia máxima, para baixo", () => {
        const par = criarItem(ItemEnum.PISTOLA, { forjado: true, modificacoes: { AKIMBO: 1 } });
        const uma = { ...par, modificacoes: {} };
        const custar = (
            fragmento: Partial<FragmentoAgenteDto>, item = par, anomalia = false,
        ): number => new CalculadorFragmentos({
            fragmentos: [criarFragmento(V, [], { uso: FORJADO, itemId: par.id, ...fragmento })],
            itens: [item], anomalia,
        }).calcularTotal().total;
        expect(MODULOS.map((modulo) => custar({ modulo }))).toEqual([3, 4, 7, 10, 15, 19, 27, 37]);
        expect(MODULOS.map((modulo) => custar({ modulo }, uma))).toEqual(CUSTO_MODULO);
        expect(custar({ uso: ACOPLADO })).toBe(5);
        expect(custar({ itemId: "outro" })).toBe(5);
        /** O arredondamento vem antes de a Anomalia dobrar. */
        expect(custar({}, par, true)).toBe(14);
    });

    it("compara com a Energia sem fragmentos: metade exata já permite", () => {
        const dois = new CalculadorFragmentos({
            fragmentos: [criarFragmento(IV, []), criarFragmento(VI, [])],
        });
        expect(dois.calcularTotal().total).toBe(10);
        expect(dois.permiteAnomalia(20)).toBe(true);
        expect(dois.permiteAnomalia(21)).toBe(false);
        expect(new CalculadorFragmentos({ fragmentos: [] }).permiteAnomalia(0)).toBe(false);
    });

    it("recusa o fragmento que passaria do piso, e aceita o do Estojo", () => {
        const energia = new CalculadorEnergia(
            new BaseAgente(7, repetirAtributo(1)), ClasseEnum.COMBATENTE,
        );
        const energiaSemFragmentos = energia.calcularSemFragmentos();
        expect(energiaSemFragmentos).toBe(26);
        const carregar = (modulo: ModuloFragmentoEnum, uso = NA_CARNE): boolean =>
            podeCarregarFragmento({
                fragmentos: [criarFragmento(IV, [])], novo: criarFragmento(modulo, [], { uso }),
                nivel: 7, energiaSemFragmentos,
            });
        expect(carregar(II)).toBe(true);
        expect(carregar(I)).toBe(false);
        expect(carregar(I, NO_ESTOJO)).toBe(true);
        expect(energia.calcularMaxima(13).total).toBe(13);
    });
});

describe("CalculadorDoms, bônus — livro, Dom", () => {
    const atributos = criarAtributos({ DESTREZA: 4 });
    const criarBase = (bonus: readonly Bonus[], nivel = 7): BaseAgente =>
        new BaseAgente(nivel, atributos, { bonus });

    it("o fragmento de Defesa sobe as três reações, e a reação escolhida mais uma vez", () => {
        const fragmentos = [criarFragmento(IV, [defesa])];
        const protegido = new CalculadorDefesa(
            criarBase(new CalculadorDoms({ fragmentos }).listarBonus()),
        );
        expect(protegido.calcularDefesa().total).toBe(19);
        expect(protegido.calcularEsquivar().total).toBe(19 + 4 + 1);
        expect(protegido.calcularBloquear().total).toBe(19 + 1);
        const desperto = new CalculadorDoms({ fragmentos, emAnomaliaBiologica: true });
        expect(new CalculadorDefesa(criarBase(desperto.listarBonus()))
            .calcularResistencias().dano.total).toBe(1);
    });

    it("em Teste e Vitalidade, o Desperto passa de um Módulo acima, e não de dois", () => {
        const teste: DomDto = { molde: MoldeDomEnum.TESTE, atributo: AtributoEnum.LUTA };
        for (const dom of [teste, { molde: MoldeDomEnum.VITALIDADE } as const]) {
            const escolher = (modulo: ModuloFragmentoEnum) => new CalculadorDoms({ fragmentos: [
                criarFragmento(modulo, [dom]), criarFragmento(VII, [dom], { desperto: true }),
            ] }).listarAtivos().map(({ fragmento }) => fragmento.modulo);
            expect([escolher(VI), escolher(V)]).toEqual([[VII], [V]]);
        }
    });

    it("só o maior vale com o mesmo molde e a mesma opção; opções diferentes somam", () => {
        const rd: DomDto = { molde: MoldeDomEnum.PROTECAO, opcao: "RD" };
        const fragmentos = [criarFragmento(VI, [rd]), criarFragmento(IV, [rd])];
        const resistir = (lista: readonly FragmentoAgenteDto[]): number => {
            const bonus = new CalculadorDoms({ fragmentos: lista }).listarBonus();
            return new CalculadorDefesa(criarBase(bonus)).calcularResistencias().dano.total;
        };
        expect(resistir(fragmentos)).toBe(4);
        expect(resistir([...fragmentos].reverse())).toBe(4);
        const comDefesa = [...fragmentos, criarFragmento(VII, [defesa])];
        expect(new CalculadorDoms({ fragmentos: comDefesa }).listarAtivos())
            .toHaveLength(2);
    });

    it("na cura do Sustento, o maior é o de maior média: V Desperto passa de IV Adormecido", () => {
        const vida: DomDto = { molde: MoldeDomEnum.SUSTENTO, opcao: "VIDA" };
        const curar = (...fragmentos: readonly FragmentoAgenteDto[]) =>
            new CalculadorDoms({ fragmentos }).listarAtivos()
                .map((ativo) => new LeitorDom(ativo).obterNumeros().cura);
        const [quinto, quarto] = [criarFragmento(V, [vida], { desperto: true }),
            criarFragmento(IV, [vida])];
        const esperado = [[{ quantidade: 2, faces: 8 }]];
        expect(curar(quinto, quarto)).toEqual(esperado);
        expect(curar(quarto, quinto)).toEqual(esperado);
    });

    it("Percepção, Movimento, Controle e Fenômeno Despertos dão o que o livro diz", () => {
        const { CONTROLE, FENOMENO, MOVIMENTO, PERCEPCAO } = MoldeDomEnum;
        const ler = (molde: typeof CONTROLE | typeof FENOMENO | typeof MOVIMENTO | typeof PERCEPCAO,
            desperto: boolean) => {
            const fragmentos = [criarFragmento(V, [{ molde }], { desperto })];
            const [ativo] = new CalculadorDoms({ fragmentos }).listarAtivos();
            return new LeitorDom(ativo).obterNumeros(13);
        };
        expect(ler(PERCEPCAO, false)).toEqual({ metros: 9, dadosSentidos: 0 });
        expect(ler(PERCEPCAO, true)).toEqual({ metros: 9, dadosSentidos: 1 });
        expect(ler(MOVIMENTO, false)).toEqual({});
        expect(ler(MOVIMENTO, true)).toEqual({ metrosNoModo: 4 });
        expect(ler(CONTROLE, false)).toEqual({ bonusDt: 4, dadosAlvo: 0 });
        expect(ler(CONTROLE, true)).toEqual({ bonusDt: 4, dadosAlvo: -1 });
        expect([ler(FENOMENO, false), ler(FENOMENO, true)].map(({ usosPorCena }) => usosPorCena))
            .toEqual([1, 2]);
    });

    it("sem um Estojo inteiro só para ele, o fragmento guardado fica solto", () => {
        const estojo = criarItem(ItemEnum.ESTOJO_DE_CONTENCAO);
        const guardar = (id: string): FragmentoAgenteDto => ({
            ...criarFragmento(IV, [vitalidade]), id, uso: UsoFragmentoEnum.NO_ESTOJO,
            itemId: estojo.id,
        });
        const usos = (itens: readonly ItemAgenteDto[], ...ids: readonly string[]) =>
            listarFragmentosVigentes(ids.map(guardar), itens).map(({ uso }) => uso);
        const { NO_ESTOJO, SOLTO } = UsoFragmentoEnum;
        expect(usos([estojo], "a")).toEqual([NO_ESTOJO]);
        expect(usos([{ ...estojo, quebrado: true }], "a")).toEqual([SOLTO]);
        expect(usos([], "a")).toEqual([SOLTO]);
        expect(usos([estojo], "a", "b")).toEqual([NO_ESTOJO, SOLTO]);
        expect(usos([{ ...estojo, quantidade: 2 }], "a", "b")).toEqual([NO_ESTOJO, NO_ESTOJO]);
        const semMolde = [{ ...guardar("a"), doms: [vitalidade, defesa].slice(0, 1) }];
        expect(validarFragmentos(semMolde, [estojo])).toEqual([]);
        expect(validarFragmentos(semMolde, [])).toHaveLength(1);
    });

    it("cada molde cai no número certo, Adormecido e Desperto", () => {
        const n = NumeroAgenteEnum;
        const listar = (dom: DomDto, desperto = false, sustentoMentalAtivo = false) =>
            new CalculadorDoms({
                fragmentos: [criarFragmento(V, [dom], { desperto })],
            }).listarBonus(sustentoMentalAtivo).map(({ numero, valor }) => [numero, valor]);
        const teste: DomDto = { molde: MoldeDomEnum.TESTE, atributo: AtributoEnum.LUTA };
        expect(listar(teste)).toEqual([[n.VALOR_TESTE, 3]]);
        expect(listar(teste, true)).toEqual([[n.VALOR_TESTE, 3], [n.DADOS_TESTE, 1]]);
        expect(listar(vitalidade, true)).toEqual([[n.VIDA_MAXIMA, 9], [n.DADOS_TESTE, 1]]);
        expect(listar({ molde: MoldeDomEnum.PROTECAO, opcao: "RD" }, true))
            .toEqual([[n.RESISTENCIA_DANO, 3], [n.DEFESA, 1]]);
        expect(listar({ molde: MoldeDomEnum.PROTECAO, opcao: "MENTAL" }, true))
            .toEqual([[n.RESISTENCIA_TIPO, 3], [n.RESISTIR, 1]]);
        expect(listar({ molde: MoldeDomEnum.MOVIMENTO })).toEqual([[n.DESLOCAMENTO, 3]]);
        const energia: DomDto = { molde: MoldeDomEnum.SUSTENTO, opcao: "ENERGIA" };
        expect(listar(energia)).toEqual([[n.LIMITE_GASTO, 3]]);
        expect(listar(energia, true)).toEqual([[n.LIMITE_GASTO, 3], [n.UNIDADE_ENERGIA, 3]]);
        const mental: DomDto = { molde: MoldeDomEnum.SUSTENTO, opcao: "MENTAL" };
        expect(listar(mental)).toEqual([]);
        expect(listar(mental, false, true)).toEqual([[n.RESISTIR, 3]]);
        expect(listar({ molde: MoldeDomEnum.DOMINIO, atributo: AtributoEnum.INTELECTO }))
            .toEqual([[n.DT_ATRIBUTO, 3]]);
        expect(listar({ molde: MoldeDomEnum.DOMINIO, atributo: null }))
            .toEqual([[n.DT_PERSONAGEM, 3]]);
        expect(listar({ molde: MoldeDomEnum.FENOMENO })).toEqual([]);
    });

    it("chega na Vida, no limite de gasto, no teste e na DT", () => {
        const bonus = new CalculadorDoms({
            fragmentos: [
                criarFragmento(III, [
                    vitalidade, { molde: MoldeDomEnum.SUSTENTO, opcao: "ENERGIA" },
                ]),
                criarFragmento(ZERO, [
                    { molde: MoldeDomEnum.TESTE, atributo: AtributoEnum.LUTA },
                    { molde: MoldeDomEnum.DOMINIO, atributo: null },
                ]),
            ],
        }).listarBonus();
        const { COMBATENTE } = ClasseEnum;
        const base = criarBase(bonus);
        const vigoroso = new BaseAgente(7, repetirAtributo(4), { bonus });
        expect(new CalculadorVida(vigoroso, COMBATENTE).calcularMaxima().total).toBe(97 + 18);
        expect(new CalculadorEnergia(base, COMBATENTE).calcularLimiteGasto().total).toBe(14);
        const testes = new CalculadorTestes(base);
        expect(testes.calcularValorFixo(AtributoEnum.LUTA).total).toBe(14);
        expect(testes.calcularDtPersonagem().total).toBe(27);
    });

    it("a habilidade Anomalia usa o Módulo acima; o I e o Zero ficam na última linha", () => {
        const vida = (modulo: ModuloFragmentoEnum): number => new CalculadorDoms({
            fragmentos: [criarFragmento(modulo, [vitalidade])], anomalia: true,
        }).listarBonus()[0].valor;
        expect([vida(VII), vida(II), vida(I), vida(ZERO)]).toEqual([6, 30, 30, 30]);
    });

    it("o Dom de um item só vale com ele em uso e inteiro; solto e no Estojo, nunca", () => {
        const colete = criarItem(ItemEnum.COLETE_LEVE);
        const contar = (uso: UsoFragmentoEnum, item = colete): number => new CalculadorDoms({
            fragmentos: [criarFragmento(V, [vitalidade], { uso, itemId: colete.id })],
            itens: [item],
        }).listarBonus().length;
        expect([contar(ACOPLADO), contar(FORJADO), contar(SOLTO), contar(NO_ESTOJO)])
            .toEqual([1, 1, 0, 0]);
        expect(contar(ACOPLADO, { ...colete, emUso: false })).toBe(0);
        expect(contar(ACOPLADO, { ...colete, quebrado: true })).toBe(0);
    });

    it("em Anomalia Biológica, todo teste perde um dado", () => {
        const dados = new CalculadorTestes(criarBase(listarBonusAnomalia(), 0))
            .calcularDados(AtributoEnum.VIGOR);
        expect(dados.total).toBe(0);
    });
});

describe("CalculadorDoms, dano — livro, Usos e Dom", () => {
    const par = criarItem(ItemEnum.PISTOLA, { modificacoes: { AKIMBO: 1 } });
    const fogo: DomDto = {
        molde: MoldeDomEnum.DANO,
        tipo: { tipo: TipoDanoEnum.QUIMICO, subtipo: SubtipoDanoEnum.FOGO },
    };
    const rolar = (fragmentos: readonly FragmentoAgenteDto[], itemId?: string): string[] =>
        new CalculadorDoms({ fragmentos, itens: [par] }).listarDano({ itemId })
            .map(({ dados }) => escreverDados(dados));
    const noPar = { uso: ACOPLADO, itemId: par.id };

    it("na carne vale em todo ataque; no item, só com ele", () => {
        expect(rolar([criarFragmento(V, [danoFisico])])).toEqual(["1D10"]);
        const acoplado = criarFragmento(V, [danoFisico], noPar);
        expect(rolar([acoplado], par.id)).toEqual(["1D10"]);
        expect(rolar([acoplado], "outro")).toEqual([]);
        expect(rolar([acoplado])).toEqual([]);
    });

    it("do mesmo tipo vale o maior, tipos diferentes somam, e o par soma os dois", () => {
        const naCarne = criarFragmento(IV, [danoFisico]);
        expect(rolar([naCarne, criarFragmento(VI, [danoFisico])])).toEqual(["1D12"]);
        expect(rolar([naCarne, criarFragmento(VI, [fogo])])).toEqual(["1D12", "1D8"]);
        const dois = [V, VI].map((modulo) => criarFragmento(modulo, [danoFisico], noPar));
        expect(rolar(dois, par.id)).toEqual(["1D10", "1D8"]);
        expect(rolar([...dois, naCarne], par.id)).toEqual(["1D10", "1D8"]);
        const forjado = criarFragmento(V, [danoFisico], { ...noPar, uso: FORJADO });
        expect(rolar([forjado], par.id)).toEqual(["1D10"]);
    });

    it("compara o dano, não o Módulo: um VII Desperto passa de um VI Adormecido", () => {
        const fragmentos = [
            criarFragmento(VI, [danoFisico]), criarFragmento(VII, [danoFisico], { desperto: true }),
        ];
        expect(rolar(fragmentos)).toEqual(["2D6"]);
        const [ativo] = [{
            fragmento: fragmentos[0], dom: danoFisico, indice: 5, desperto: true,
        }];
        expect(escreverDados(new LeitorDom(ativo).obterDadosDano())).toBe("1D20 + 2D10");
    });
});

describe("validarFragmentos — livro, Extração e Usos", () => {
    const pistola = criarItem(ItemEnum.PISTOLA);
    const par = criarItem(ItemEnum.PISTOLA, { modificacoes: { AKIMBO: 1 } });
    const em = (uso: UsoFragmentoEnum) =>
        criarFragmento(V, [danoFisico], { uso, itemId: pistola.id });

    it("confere moldes, dano sem tipo e o que o item aceita", () => {
        expect(validarFragmentos([criarFragmento(V, [vitalidade])], [])).toEqual([]);
        expect(validarFragmentos([criarFragmento(III, [vitalidade])], [])).toHaveLength(1);
        expect(validarFragmentos([criarFragmento(III, [vitalidade, vitalidade])], []))
            .toHaveLength(1);
        const semTipo: DomDto = { molde: MoldeDomEnum.DANO, tipo: null };
        expect(validarFragmentos([criarFragmento(V, [semTipo])], [])).toHaveLength(1);
        expect(validarFragmentos([criarFragmento(I, [semTipo, vitalidade])], [])).toEqual([]);
        expect(validarFragmentos([em(ACOPLADO)], [])).toHaveLength(1);
        expect(validarFragmentos([em(ACOPLADO)], [pistola])).toEqual([]);
        expect(validarFragmentos([em(ACOPLADO), em(ACOPLADO)], [pistola])).toHaveLength(1);
        expect(validarFragmentos([em(ACOPLADO), em(ACOPLADO)], [par])).toEqual([]);
        expect(validarFragmentos([em(FORJADO), em(ACOPLADO)], [pistola])).toHaveLength(1);
        const kit = criarItem(ItemEnum.KIT_MEDICO);
        const forjado = criarFragmento(V, [danoFisico], { uso: FORJADO, itemId: kit.id });
        expect(validarFragmentos([forjado], [kit])).toHaveLength(1);
    });
});
