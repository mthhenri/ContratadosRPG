import { describe, expect, it } from "vitest";

import { ATRIBUTOS } from "../atributos";
import { escreverFormula, type AjusteDto, type ContaDto } from "../comum";
import {
    AlcanceEnum, ArquetipoEnum, AtributoEnum, ClasseEnum, CondicaoEnum, DesvantagemProteseEnum,
    GrauLesaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum, ModuloFragmentoEnum, MoldeDomEnum,
    NumeroAgenteEnum, PenalidadeEnergiaEnum, PesoCenaEnum, ReacaoEnum, TipoDanoEnum,
    TipoProteseEnum, UsoFragmentoEnum,
} from "../enums";
import type { ItemAgenteDto } from "../equipamento";
import type { FragmentoAgenteDto } from "../fragmentos";
import { calcularNumerosHabilidade, type UsoHabilidadeDto } from "../habilidades";
import { criarAtributos } from "../_livro/atributos";
import { FICHAS_DE_PROVA } from "../_livro/fichas-de-prova";
import { criarItem } from "../_livro/itens";
import { calcularAgente, resumirAgente } from "./agente";
import {
    calcularAtaqueAgente, calcularAtaquePersonalizado, calcularExplosivoAgente,
} from "./ataque";
import type {
    AgenteCalculadoDto, AgenteCalcularDto, AtaqueAgenteCalculadoDto, AtaqueAgenteCalcularDto,
    ExplosivoAgenteCalcularDto,
} from "./ficha.dtos";

/** Combatente Guerreiro de Nível 7, sem equipamento e com as barras cheias. */
function criarAgente(parcial: Partial<AgenteCalcularDto> = {}): AgenteCalcularDto {
    return {
        classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.GUERREIRO, nivel: 7,
        atributos: criarAtributos({ VIGOR: 4, DESTREZA: 3, FORCA: 4, VONTADE: 2, INTELECTO: 2 }),
        habilidades: [], vidaAtual: 1000, energiaAtual: 1000, ...parcial,
    };
}

function criarFragmento(
    dom: FragmentoAgenteDto["doms"][number], modulo = ModuloFragmentoEnum.VII,
): FragmentoAgenteDto {
    return { id: `${dom.molde}-${modulo}`, modulo, doms: [dom], uso: UsoFragmentoEnum.NA_CARNE };
}

function ehConta(valor: unknown): valor is ContaDto {
    return typeof valor === "object" && valor !== null && "total" in valor && "parcelas" in valor;
}

/** Só os números da ficha: a ordem das parcelas segue a das listas, e não é resultado. */
function listarTotais(valor: unknown): unknown {
    if (ehConta(valor)) return valor.total;
    if (Array.isArray(valor)) return null;
    if (typeof valor !== "object" || valor === null) return valor;
    return Object.fromEntries(Object.entries(valor)
        .map(([chave, interno]) => [chave, listarTotais(interno)]));
}

/** Sorteio repetível: um teste que falha hoje falha igual amanhã. */
function criarSorteio(semente: number): () => number {
    let estado = semente;
    return () => {
        estado = (estado * 1103515245 + 12345) % 2147483648;
        return estado / 2147483648;
    };
}

function embaralhar<TItem>(itens: readonly TItem[], sortear: () => number): readonly TItem[] {
    const lista = [...itens];
    for (let indice = lista.length - 1; indice > 0; indice--) {
        const outro = Math.floor(sortear() * (indice + 1));
        [lista[indice], lista[outro]] = [lista[outro], lista[indice]];
    }
    return lista;
}

type Mudanca = (agente: AgenteCalcularDto) => AgenteCalcularDto;

/** Tudo que acontece com um agente ao longo da campanha, um evento por vez. */
const MUDANCAS: readonly Mudanca[] = [
    (agente) => ({ ...agente, nivel: 14 }),
    (agente) => ({ ...agente, classe: ClasseEnum.COMBATENTE, arquetipo: ArquetipoEnum.VANGUARDA }),
    (agente) => ({ ...agente, atributos: { ...agente.atributos, VIGOR: 6, FORCA: 5 } }),
    (agente) => ({ ...agente, maestria: MaestriaEnum.CASCA_GROSSA }),
    ...[
        HabilidadeEnum.AUTOPRESERVACAO, HabilidadeEnum.COURO_GROSSO, HabilidadeEnum.PAIOL,
    ].map((habilidade): Mudanca => (agente) =>
        ({ ...agente, habilidades: [...agente.habilidades, habilidade] })),
    ...[
        criarItem(ItemEnum.ARMADURA_PESADA, { modificacoes: { AJUSTADA: 3 } }),
        criarItem(ItemEnum.ESCUDO_PESADO, { modificacoes: { BLINDADA: 2 } }),
        criarItem(ItemEnum.MOCHILA_MEDIANA),
        criarItem(ItemEnum.GRANADA_DE_FRAGMENTACAO, { quantidade: 6 }),
        criarItem(ItemEnum.ARMA_GRANDE, { modificacoes: { TATICA: 1 } }),
        criarItem(ItemEnum.ANCORA_MNEMONICA),
    ].map((item): Mudanca => (agente) => ({ ...agente, itens: [...agente.itens ?? [], item] })),
    ...[
        criarFragmento({ molde: MoldeDomEnum.PROTECAO, opcao: "DEFESA" }, ModuloFragmentoEnum.V),
        criarFragmento({ molde: MoldeDomEnum.VITALIDADE }, ModuloFragmentoEnum.VI),
        criarFragmento({ molde: MoldeDomEnum.MOVIMENTO }),
    ].map((fragmento): Mudanca => (agente) =>
        ({ ...agente, fragmentos: [...agente.fragmentos ?? [], fragmento] })),
    (agente) => ({
        ...agente,
        lesoes: [...agente.lesoes ?? [], {
            id: "mortal", atributo: AtributoEnum.DESTREZA, grau: GrauLesaoEnum.MORTAL,
        }],
    }),
    (agente) => ({
        ...agente,
        lesoes: [...agente.lesoes ?? [], {
            id: "leve", atributo: AtributoEnum.LUTA, grau: GrauLesaoEnum.LEVE,
        }],
    }),
    (agente) => ({ ...agente, condicoes: [...agente.condicoes ?? [], CondicaoEnum.ABALADO] }),
    (agente) => ({ ...agente, condicoes: [...agente.condicoes ?? [], CondicaoEnum.CAIDO] }),
    (agente) => ({ ...agente, vidaAtual: 20 }),
    ...[
        { numero: NumeroAgenteEnum.VIDA_MAXIMA, diferenca: -10 },
        { numero: NumeroAgenteEnum.DEFESA, diferenca: 2 },
    ].map((ajuste): Mudanca => (agente) =>
        ({ ...agente, ajustes: [...agente.ajustes ?? [], ajuste] })),
];

describe("calcularAgente — a ordem não muda o resultado", () => {
    it("dá os mesmos números com as mudanças em 200 ordens sorteadas", () => {
        const sortear = criarSorteio(251);
        const aplicar = (mudancas: readonly Mudanca[]): unknown => listarTotais(
            calcularAgente(mudancas.reduce((agente, mudar) => mudar(agente), criarAgente())),
        );
        const esperado = aplicar(MUDANCAS);
        expect(esperado).toMatchObject({ machucado: true, vidaAtual: 20 });
        for (let vez = 0; vez < 200; vez++) {
            expect(aplicar(embaralhar(MUDANCAS, sortear))).toEqual(esperado);
        }
    });

    it("dá a mesma Vida do Tanque em qualquer momento: 1 por Nível, em todos eles", () => {
        for (const nivel of [0, 1, 7, 20]) {
            const vida = (parcial: Partial<AgenteCalcularDto>): number =>
                calcularAgente(criarAgente({ nivel, ...parcial })).vidaMaxima.total;
            expect(vida({ arquetipo: ArquetipoEnum.VANGUARDA })).toBe(vida({}) + nivel);
        }
    });

    it("refaz a conta ao desfazer uma mudança: sair da condição devolve os números", () => {
        const agente = criarAgente();
        const antes = calcularAgente(agente);
        const caido = calcularAgente({ ...agente, condicoes: [CondicaoEnum.CAIDO] });
        expect(caido.defesa.total).toBe(antes.defesa.total - 2);
        expect(calcularAgente({ ...agente, condicoes: [] })).toEqual(antes);
    });
});

describe("calcularAgente — bônus de Defesa", () => {
    const casos: readonly (readonly [string, Partial<AgenteCalcularDto>, number])[] = [
        ["proteção", {
            itens: [criarItem(ItemEnum.COLETE_TATICO, { modificacoes: { AJUSTADA: 3 } })],
        }, 2],
        ["escudo", {
            itens: [criarItem(ItemEnum.ESCUDO_LEVE, { modificacoes: { AJUSTADA: 1 } })],
        }, 1],
        ["fragmento", {
            fragmentos: [criarFragmento({ molde: MoldeDomEnum.PROTECAO, opcao: "DEFESA" })],
        }, 1],
        ["habilidade própria", {
            habilidades: [HabilidadeEnum.AUTOPRESERVACAO], vidaAtual: 1,
        }, 2],
        ["efeito de aliado", {
            efeitos: [{
                efeito: HabilidadeEnum.INTERFERENCIA_CALCULADA,
                autor: { atributos: criarAtributos({ INTELECTO: 6 }), nivel: 7 },
            }],
        }, 3],
        ["condição", { condicoes: [CondicaoEnum.EXPOSTO] }, -2],
        ["ajuste na mão", { ajustes: [{ numero: NumeroAgenteEnum.DEFESA, diferenca: 5 }] }, 5],
    ];
    it.each(casos)("%s mexe igual nas três reações", (_, parcial, diferenca) => {
        const antes = calcularAgente(criarAgente());
        const depois = calcularAgente(criarAgente(parcial));
        expect(depois.defesa.total - antes.defesa.total).toBe(diferenca);
        for (const reacao of Object.values(ReacaoEnum)) {
            expect(depois.reacoes[reacao].total - antes.reacoes[reacao].total).toBe(diferenca);
        }
    });

    it("sobe também a reação da Maestria Aparar, que as outras fichas não têm", () => {
        const itens = [criarItem(ItemEnum.ESCUDO_LEVE, { modificacoes: { AJUSTADA: 1 } })];
        const { aparar, defesa } = calcularAgente(criarAgente({
            atributos: criarAtributos({ LUTA: 6 }), maestria: MaestriaEnum.APARAR, itens,
        }));
        expect(aparar!.total).toBe(defesa.total + 6);
        expect(calcularAgente(criarAgente({ itens })).aparar).toBeNull();
    });
});

describe("calcularAgente — pontas", () => {
    /** Os números da ficha com todos os atributos iguais, sem nada equipado. */
    const medir = (nivel: number, atributo: number): Readonly<Record<string, unknown>> => {
        const atributos = criarAtributos(
            Object.fromEntries(ATRIBUTOS.map((nome) => [nome, atributo])),
        );
        const agente = calcularAgente(criarAgente({ nivel, atributos }));
        return {
            vida: agente.vidaMaxima.total, energia: agente.energiaMaxima.total,
            piso: agente.pisoEnergia, limite: agente.limiteGasto.total,
            faixa: agente.faixaEnergiaNegativa, defesa: agente.defesa.total,
            reacoes: Object.values(agente.reacoes).map(({ total }) => total),
            dados: agente.testes.LUTA.dados.total, dt: agente.dts.LUTA.total,
            dtPersonagem: agente.dtPersonagem.total, ultimo: agente.agePorUltimo,
            passos: agente.deslocamento.total, inventario: agente.inventarioMaximo.total,
            descanso: [agente.unidadesDescanso.energia.total, agente.unidadesDescanso.vida.total],
            amplificadores: agente.limiteAmplificadores.total, traumas: agente.limiteTraumas.total,
        };
    };

    /** Conferidos à mão, pela Base 50 e 10 e pela Progressão 3 e 2 do Combatente. */
    it.each([
        [0, 0, {
            vida: 50, energia: 10, piso: 1, limite: 2, faixa: 2, defesa: 10,
            reacoes: [10, 10, 10], dados: 0, dt: 10, dtPersonagem: 10, ultimo: true, passos: 8,
            inventario: 3, descanso: [2, 0], amplificadores: 1, traumas: 1,
        }],
        [0, -1, {
            vida: 47, energia: 8, piso: 1, limite: 2, faixa: 2, defesa: 10,
            reacoes: [9, 9, 9], dados: -1, dt: 8, dtPersonagem: 10, ultimo: true, passos: 8,
            inventario: 0, descanso: [2, 0], amplificadores: 0, traumas: 0,
        }],
        [20, 0, {
            vida: 110, energia: 50, piso: 11, limite: 22, faixa: 22, defesa: 30,
            reacoes: [30, 30, 30], dados: 0, dt: 30, dtPersonagem: 40, ultimo: true, passos: 8,
            inventario: 3, descanso: [22, 20], amplificadores: 1, traumas: 1,
        }],
        [20, -1, {
            vida: 87, energia: 28, piso: 11, limite: 22, faixa: 22, defesa: 30,
            reacoes: [29, 29, 29], dados: -1, dt: 28, dtPersonagem: 40, ultimo: true, passos: 8,
            inventario: 0, descanso: [22, 17], amplificadores: 0, traumas: 0,
        }],
        [20, 6, {
            vida: 188, energia: 102, piso: 11, limite: 22, faixa: 22, defesa: 30,
            reacoes: [36, 36, 36], dados: 4, dt: 42, dtPersonagem: 40, ultimo: false, passos: 10,
            inventario: 30, descanso: [22, 38], amplificadores: 4, traumas: 7,
        }],
    ])("Nível %i com todos os atributos em %i", (nivel, atributo, esperado) => {
        expect(medir(nivel, atributo)).toEqual(esperado);
    });
});

describe("calcularAgente — ajuste na mão", () => {
    const { VIDA_MAXIMA, DEFESA, DADOS_TESTE, RESISTENCIA_TIPO, INVENTARIO } = NumeroAgenteEnum;
    const ajustes: readonly AjusteDto[] = [
        { numero: VIDA_MAXIMA, diferenca: -10 },
        { numero: DEFESA, diferenca: 3 },
        { numero: DADOS_TESTE, atributo: AtributoEnum.LUTA, diferenca: 1 },
        { numero: RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.QUIMICO, diferenca: 4 },
        { numero: INVENTARIO, diferenca: 2 },
    ];
    const medir = (agente: AgenteCalculadoDto): readonly number[] => [
        agente.vidaMaxima, agente.defesa, agente.testes.LUTA.dados,
        agente.resistencias.tipos.QUIMICO, agente.inventarioMaximo,
    ].map(({ total }) => total);

    it.each<readonly [string, Partial<AgenteCalcularDto>]>([
        ["nada muda", {}],
        ["troca de classe", {
            classe: ClasseEnum.SUPORTE, arquetipo: ArquetipoEnum.PARAMEDICO,
        }],
        ["sobe de Nível", { nivel: 20 }],
        ["troca os itens", {
            itens: [
                criarItem(ItemEnum.ROUPA_ANTI_QUIMICO), criarItem(ItemEnum.MOCHILA_CARGUEIRA),
            ],
        }],
        ["ganha uma lesão Mortal", {
            lesoes: [{ id: "a", atributo: AtributoEnum.VIGOR, grau: GrauLesaoEnum.MORTAL }],
        }],
    ])("guarda só a diferença e continua valendo quando %s", (_, parcial) => {
        const regra = medir(calcularAgente(criarAgente(parcial)));
        const ajustado = medir(calcularAgente(criarAgente({ ...parcial, ajustes })));
        expect(ajustado.map((valor, indice) => valor - regra[indice])).toEqual([-10, 3, 1, 4, 2]);
    });
});

describe("calcularAgente — o que a própria ficha causa", () => {
    const {
        MACHUCADO, SOBRECARREGADO, EXPOSTO, LENTO, SURDO, MORRENDO, INCONSCIENTE,
    } = CondicaoEnum;
    const listar = (parcial: Partial<AgenteCalcularDto>): readonly CondicaoEnum[] =>
        calcularAgente(criarAgente(parcial)).condicoes.map(({ condicao }) => condicao);

    it("fica Sobrecarregado ao passar do limite por 0,1, e não ao lotar", () => {
        const comPeso = (parcial: Partial<AgenteCalcularDto>): AgenteCalculadoDto =>
            calcularAgente(criarAgente({
                atributos: criarAtributos({ FORCA: 1, DESTREZA: 1 }), ...parcial,
            }));
        const lotado = comPeso({ itens: [criarItem(ItemEnum.ARMA_PESADA)] });
        expect(lotado).toMatchObject({ pesoCarregado: 5, sobrecarregado: false });
        const passou = comPeso({
            itens: [criarItem(ItemEnum.ARMA_PESADA), criarItem(ItemEnum.ANCORA_MNEMONICA)],
        });
        expect(passou).toMatchObject({ pesoCarregado: 5.2, sobrecarregado: true });
        expect(passou.condicoes.map(({ condicao }) => condicao))
            .toEqual([SOBRECARREGADO, EXPOSTO, LENTO]);
        expect(passou.defesa.total).toBe(lotado.defesa.total - 2);
        expect(passou.deslocamento.total).toBe(4);
        expect(passou.testes.LUTA.dados.total).toBe(lotado.testes.LUTA.dados.total - 2);
        expect(passou.testes.VONTADE.dados.total).toBe(lotado.testes.VONTADE.dados.total);
    });

    it("pesa o fragmento solto, a prótese Pesada e nada do que está no Estojo", () => {
        const { SOLTO, NO_ESTOJO } = UsoFragmentoEnum;
        const fragmento = criarFragmento({ molde: MoldeDomEnum.FENOMENO });
        const { pesoCarregado } = calcularAgente(criarAgente({
            itens: [criarItem(ItemEnum.ESTOJO_DE_CONTENCAO)],
            fragmentos: [
                { ...fragmento, id: "a", uso: SOLTO },
                { ...fragmento, id: "b", uso: NO_ESTOJO, itemId: ItemEnum.ESTOJO_DE_CONTENCAO },
            ],
            lesoes: [{
                id: "grave", atributo: AtributoEnum.LUTA, grau: GrauLesaoEnum.GRAVE,
                protese: {
                    tipo: TipoProteseEnum.CONVERSAO, desvantagem: DesvantagemProteseEnum.PESADA,
                },
            }],
        }));
        expect(pesoCarregado).toBe(1 + 1 + 2);
    });

    it("calcula Machucado e Sobrecarregado, sem ler o que veio marcado", () => {
        expect(listar({ condicoes: [MACHUCADO, SOBRECARREGADO] })).toEqual([]);
        expect(listar({ vidaAtual: 1 })).toEqual([MACHUCADO]);
        const { vidaMaxima } = calcularAgente(criarAgente());
        const metade = Math.ceil(vidaMaxima.total / 2);
        expect(listar({ vidaAtual: metade })).toEqual([]);
        expect(listar({ vidaAtual: metade - 1 })).toEqual([MACHUCADO]);
    });

    it("dobra o Resistir à Dor de quem está Machucado", () => {
        const agente = criarAgente();
        const efeitos = [{
            efeito: HabilidadeEnum.RESISTIR_A_DOR, autor: { atributos: agente.atributos, nivel: 7 },
        }];
        const medir = (vidaAtual: number): number =>
            calcularAgente({ ...agente, efeitos, vidaAtual }).resistencias.dano.total;
        expect([medir(1000), medir(1)]).toEqual([4, 8]);
    });

    it("deixa Surdo quem usa os Fones, só enquanto usa", () => {
        const fones = criarItem(ItemEnum.FONES_DE_RUIDO_BRANCO);
        expect(listar({ itens: [fones] })).toEqual([SURDO]);
        expect(listar({ itens: [{ ...fones, emUso: false }] })).toEqual([]);
    });

    it("mantém de pé quem tem a Maestria De Pé: Morrendo não traz mais nada", () => {
        const condicoes = [MORRENDO];
        expect(listar({ condicoes })).toContain(INCONSCIENTE);
        expect(listar({ condicoes, acordado: true })).toEqual([MORRENDO, EXPOSTO, LENTO]);
        const dePe = calcularAgente(criarAgente({ condicoes, maestria: MaestriaEnum.DE_PE }));
        expect(dePe.condicoes).toEqual([{ condicao: MORRENDO }]);
        expect(dePe.restricoes).toMatchObject({ podeAtacar: true, acoes: 2 });
    });

    it("em Anomalia Biológica, tira 1 dado de tudo e não acumula com outro Exposto", () => {
        const antes = calcularAgente(criarAgente({ condicoes: [EXPOSTO] }));
        const depois = calcularAgente(criarAgente({
            condicoes: [EXPOSTO], emAnomaliaBiologica: true,
        }));
        expect(depois.defesa.total).toBe(antes.defesa.total);
        for (const atributo of ATRIBUTOS) {
            expect(depois.testes[atributo].dados.total)
                .toBe(antes.testes[atributo].dados.total - 1);
        }
    });

    it("leva a lesão Mortal a tudo que usa o atributo, e a barra desce com a máxima", () => {
        const lesoes = [
            { id: "vig", atributo: AtributoEnum.VIGOR, grau: GrauLesaoEnum.MORTAL },
            { id: "for", atributo: AtributoEnum.FORCA, grau: GrauLesaoEnum.MORTAL },
        ];
        const antes = calcularAgente(criarAgente());
        const cheio = criarAgente({ vidaAtual: antes.vidaMaxima.total, lesoes });
        const depois = calcularAgente(cheio);
        // Vigor 4 → 2: 2 × 3 a menos, e 1 a menos em cada um dos 7 Níveis.
        expect(depois.vidaMaxima.total).toBe(antes.vidaMaxima.total - 6 - 7);
        expect(depois.vidaAtual).toBe(depois.vidaMaxima.total);
        expect(depois.inventarioMaximo.total).toBe(antes.inventarioMaximo.total - 10);
        expect(depois.reacoes.BLOQUEAR.total).toBe(antes.reacoes.BLOQUEAR.total - 2);
        expect(depois.unidadesDescanso.vida.total).toBe(antes.unidadesDescanso.vida.total - 6);
        expect(resumirAgente(cheio)).toEqual({
            nivel: 7, vidaAtual: depois.vidaMaxima.total, vidaMaxima: depois.vidaMaxima.total,
            energiaAtual: depois.energiaMaxima.total, energiaMaxima: depois.energiaMaxima.total,
            defesa: 17,
        });
    });

    it("junta Trauma e Fobia: 2 dados a menos em tudo, e o corte só do Trauma", () => {
        const antes = calcularAgente(criarAgente());
        const depois = calcularAgente(criarAgente({
            fobiaPresente: true,
            marcasSanidade: [{
                id: "t", tipo: "TRAUMA", gatilho: "teste", peso: PesoCenaEnum.DEVASTADORA,
                presente: true,
            }],
        }));
        expect(depois.testes.LUTA.dados.total).toBe(antes.testes.LUTA.dados.total - 2);
        expect(depois.limiteGasto.total).toBe(antes.limiteGasto.total - 2);
    });
});

describe("ataque e habilidade com os números da ficha", () => {
    it("leva o Dom de Domínio à DT da habilidade e à da arma", () => {
        const agente = criarAgente({
            classe: ClasseEnum.EXPERIMENTO_ARTIFICIAL, arquetipo: undefined,
            habilidades: [HabilidadeEnum.PANE],
            itens: [criarItem(ItemEnum.ARMA_LEVE, { modificacoes: { VENENOSA: 1 } })],
            fragmentos: [criarFragmento(
                { molde: MoldeDomEnum.DOMINIO, atributo: AtributoEnum.INTELECTO },
                ModuloFragmentoEnum.V,
            )],
        });
        const calculado = calcularAgente(agente);
        const { atributos, bonus, dts } = calculado;
        // 10 + 7 + 2 × 2, mais 3 do Módulo V.
        expect(dts.INTELECTO.total).toBe(24);
        const [{ valor }] = calcularNumerosHabilidade({
            habilidade: HabilidadeEnum.PANE, atributos, nivel: 7, bonus,
        });
        expect((valor as ContaDto).total).toBe(24);
        const { condicoes } = calcularAtaqueAgente({
            agente, calculado, armaId: ItemEnum.ARMA_LEVE,
        });
        expect(condicoes).toMatchObject([
            { condicao: CondicaoEnum.ENVENENADO, dt: 24, turnos: 3, maximoAcumulos: 2 },
        ]);
    });

    it("usa a Força no Sangramento de quem tem Dilacerar, na DT e nos acúmulos", () => {
        const itens = [criarItem(ItemEnum.ARMA_MEDIANA, { modificacoes: { SANGRAMENTO: 1 } })];
        const atacar = (parcial: Partial<AgenteCalcularDto>) => {
            const agente = criarAgente({ itens, ...parcial });
            const calculado = calcularAgente(agente);
            return calcularAtaqueAgente({ agente, calculado, armaId: ItemEnum.ARMA_MEDIANA })
                .condicoes[0];
        };
        expect(atacar({})).toMatchObject({ dt: 21, maximoAcumulos: 2, turnos: 3 });
        expect(atacar({ habilidades: [HabilidadeEnum.DILACERAR] }))
            .toMatchObject({ dt: 25, maximoAcumulos: 4 });
        expect(atacar({ maestria: MaestriaEnum.DOSE_CERTA }))
            .toMatchObject({ dt: null, turnos: 4 });
    });

    it("não acumula condição de controle", () => {
        const agente = criarAgente({
            itens: [criarItem(ItemEnum.ARMA_LEVE, { modificacoes: { ATORDOANTE: 1 } })],
        });
        const { condicoes } = calcularAtaqueAgente({
            agente, calculado: calcularAgente(agente), armaId: ItemEnum.ARMA_LEVE,
        });
        expect(condicoes).toMatchObject([{ turnos: 1, maximoAcumulos: null }]);
    });

    it("dispara o Míssil com as modificações da Bazuca e só usa munição que existe", () => {
        const agente = criarAgente({
            itens: [
                criarItem(ItemEnum.MISSIL),
                criarItem(ItemEnum.BAZUCA, { modificacoes: { MIRA_LASER: 1, MIRA_DOT: 2 } }),
                criarItem(ItemEnum.PISTOLA),
                criarItem(ItemEnum.MUNICAO_9MM, {
                    modificacoes: { INSTAVEL: 1 }, armaId: ItemEnum.PISTOLA,
                }),
            ],
        });
        const calculado = calcularAgente(agente);
        const { teste, danoCritico } = calcularExplosivoAgente({
            agente, calculado, explosivoId: ItemEnum.MISSIL, lancadorId: ItemEnum.BAZUCA,
        });
        expect([teste.dados.total, teste.valor.total]).toEqual([2, 7 + 4]);
        expect(danoCritico).toEqual([{ dano: 48, tipo: { tipo: TipoDanoEnum.EXPLOSAO } }]);

        const medir = (quantidade: number): number => calcularAtaqueAgente({
            agente: {
                ...agente,
                itens: agente.itens!.map((item) =>
                    (item.item === ItemEnum.MUNICAO_9MM ? { ...item, quantidade } : item)),
            },
            calculado, armaId: ItemEnum.PISTOLA,
        }).dano.formula.fixo;
        expect([medir(1), medir(0)]).toEqual([6, 0]);
    });

    it("a munição Quebrada não conta, e o Dilacerar não vale em arma de fogo", () => {
        const municao = criarItem(ItemEnum.MUNICAO_9MM, {
            modificacoes: { PONTA_OCA: 1 }, armaId: ItemEnum.PISTOLA,
        });
        const atacar = (quebrado: boolean) => {
            const agente = criarAgente({
                classe: ClasseEnum.EXPERIMENTO_BESTIAL, arquetipo: undefined,
                habilidades: [HabilidadeEnum.DILACERAR],
                itens: [criarItem(ItemEnum.PISTOLA), { ...municao, quebrado }],
            });
            return calcularAtaqueAgente({
                agente, calculado: calcularAgente(agente), armaId: ItemEnum.PISTOLA,
            }).condicoes;
        };
        expect(atacar(false)).toMatchObject([{ dt: 21, maximoAcumulos: 2 }]);
        expect(atacar(true)).toEqual([]);
    });

    it.each<readonly [string, Partial<ItemAgenteDto>]>([
        ["Quebrada", { quebrado: true }], ["solta", { emUso: false }], ["gasta", { quantidade: 0 }],
    ])("a arma %s não ataca", (_, estado) => {
        const agente = criarAgente({ itens: [criarItem(ItemEnum.PISTOLA, estado)] });
        const calculado = calcularAgente(agente);
        expect(() => calcularAtaqueAgente({ agente, calculado, armaId: ItemEnum.PISTOLA }))
            .toThrow(RangeError);
    });

    it("recusa atacar com um item que o agente não tem", () => {
        const agente = criarAgente();
        const calculado = calcularAgente(agente);
        expect(() => calcularAtaqueAgente({ agente, calculado, armaId: "nada" }))
            .toThrow(RangeError);
    });
});

describe("ataque — a situação e o estado de quem ataca", () => {
    /** Força 4 e Vigor 4: a Arma Grande dá 2D8 + 4, e o soco, 1D8. */
    const atacar = (
        armaId: ItemEnum | undefined, parcial: Partial<AgenteCalcularDto> = {},
        situacao: Partial<AtaqueAgenteCalcularDto> = {},
    ): AtaqueAgenteCalculadoDto => {
        const agente = criarAgente({ itens: armaId && [criarItem(armaId)], ...parcial });
        return calcularAtaqueAgente({
            agente, calculado: calcularAgente(agente), armaId, ...situacao,
        });
    };
    const escrever = (...dto: Parameters<typeof atacar>): string =>
        escreverFormula(atacar(...dto).dano.formula);
    const { ARMA_GRANDE, PISTOLA } = ItemEnum;

    it("Flanqueando soma 1 dado da base no corpo a corpo, e o alvo Frágil, em todo golpe", () => {
        const flanco = { condicoes: [CondicaoEnum.FLANQUEANDO] };
        expect(escrever(ARMA_GRANDE)).toBe("2D8 + 4");
        expect(escrever(ARMA_GRANDE, flanco)).toBe("3D8 + 4");
        expect(escrever(PISTOLA, flanco)).toBe(escrever(PISTOLA));
        expect(escrever(ARMA_GRANDE, flanco, { alvoFragil: true })).toBe("4D8 + 4");
        expect(escrever(PISTOLA)).toBe("1D6");
        expect(escrever(PISTOLA, {}, { alvoFragil: true })).toBe("2D6");
    });

    it("Braços Pesados tira 1 dado por vez, sem passar de 0", () => {
        const pesar = (vezes: number): string => escrever(ARMA_GRANDE, {
            penalidadesEnergia: Array(vezes).fill(PenalidadeEnergiaEnum.BRACOS_PESADOS),
        });
        expect([pesar(1), pesar(2), pesar(3)]).toEqual(["1D8 + 4", "4", "4"]);
    });

    it("a Adrenalina sobe um degrau no corpo a corpo, sem mexer na base nem na arma de fogo", () => {
        const itensAtivos = [ItemEnum.ADRENALINA];
        expect(escrever(ARMA_GRANDE, { itensAtivos })).toBe("2D10 + 4");
        const calibrada = criarItem(ARMA_GRANDE, { modificacoes: { REFORCADA: 1 } });
        expect(escrever(ARMA_GRANDE, { itensAtivos, itens: [calibrada] }))
            .toBe("2D10 + 1D8 + 4");
        expect(escrever(PISTOLA, { itensAtivos })).toBe("1D6");
        const soco = atacar(undefined).dano.formula.dados[0].faces;
        expect(atacar(undefined, { itensAtivos }).dano.formula.dados[0].faces).toBe(soco + 2);
    });

    it("a Torreta dispara sem as habilidades do dono", () => {
        const usadas = [{ habilidade: HabilidadeEnum.ABRIR_CABECAS }];
        const habilidades = [HabilidadeEnum.QUEIMA_ROUPA, HabilidadeEnum.INSTINTO_ASSASSINO];
        const situacao = { usadas, adjacente: true };
        const torreta = atacar(ItemEnum.TORRETA, { habilidades }, situacao);
        expect(escreverFormula(torreta.dano.formula)).toBe("1D12");
        expect(torreta.danoFurtivo.dado).toEqual({ quantidade: 1, faces: 6 });
        expect(escrever(PISTOLA, { habilidades }, situacao)).toBe("3D6");
    });

    it("a Torreta usa a Pontaria e a Proficiência do dono, e nenhum bônus dele", () => {
        const naCarne: Partial<AgenteCalcularDto> = {
            maestria: MaestriaEnum.TIRO_LIMPO, legados: [2, 10],
            fragmentos: [{
                id: "f", modulo: ModuloFragmentoEnum.V, uso: UsoFragmentoEnum.NA_CARNE,
                doms: [
                    { molde: MoldeDomEnum.DANO, tipo: { tipo: TipoDanoEnum.FISICO } },
                    { molde: MoldeDomEnum.TESTE, atributo: AtributoEnum.PONTARIA },
                ],
            }],
        };
        const listar = (item: ItemEnum) => {
            const { danoFragmentos, resistenciaIgnorada } = atacar(item, naCarne);
            return [danoFragmentos.length, resistenciaIgnorada.parcelas
                .filter(({ origem }) => origem === "Tiro Limpo").length];
        };
        expect([listar(PISTOLA), listar(ItemEnum.TORRETA)]).toEqual([[1, 1], [0, 0]]);
        const { teste, dano } = atacar(ItemEnum.TORRETA, naCarne);
        expect(teste).toEqual(atacar(ItemEnum.TORRETA).teste);
        expect(atacar(PISTOLA, naCarne).teste.valor.total).toBeGreaterThan(teste.valor.total);
        expect(escreverFormula(dano.formula)).toBe("1D12");
    });

    it("os Braços Pesados do dono tiram dado do ataque dele, e não da Torreta", () => {
        const penalidadesEnergia = [PenalidadeEnergiaEnum.BRACOS_PESADOS];
        const escreverDano = (item: ItemEnum) =>
            escreverFormula(atacar(item, { penalidadesEnergia }).dano.formula);
        expect([escreverDano(ARMA_GRANDE), escreverDano(ItemEnum.TORRETA)])
            .toEqual(["1D8 + 4", "1D12"]);
    });

    it("os legados somam 2 no teste e 2 no dano de todo ataque", () => {
        const { teste, dano } = atacar(ARMA_GRANDE, { legados: [2, 10] });
        expect(teste.valor.total).toBe(7 + 2);
        expect(escreverFormula(dano.formula)).toBe("2D8 + 6");
    });

    it("Ver Sem Olhos devolve 1 dado contra um alvo em até alcance curto", () => {
        const cego = {
            condicoes: [CondicaoEnum.CEGO, CondicaoEnum.SURDO],
            maestria: MaestriaEnum.VER_SEM_OLHOS,
        };
        const contar = (parcial: Partial<AgenteCalcularDto>, alvoEmCurto = true): number =>
            atacar(ARMA_GRANDE, parcial, { alvoEmCurto }).teste.dados.total;
        expect([contar({}), contar(cego, false), contar(cego)]).toEqual([1, -1, 0]);
        expect(contar({ ...cego, condicoes: [CondicaoEnum.BREU] })).toBe(1);
        expect(contar({ ...cego, maestria: undefined })).toBe(-1);
    });

    it("o explosivo leva as habilidades, o alvo Frágil e os legados", () => {
        const { GRANADA_DE_FRAGMENTACAO } = ItemEnum;
        const agente = criarAgente({
            maestria: MaestriaEnum.TIRO_LIMPO, legados: [10],
            itens: [criarItem(GRANADA_DE_FRAGMENTACAO, {
                emUso: false, modificacoes: { POSICIONAVEL: 2 },
            })],
        });
        const calculado = calcularAgente(agente);
        const arremessar = (situacao: Partial<ExplosivoAgenteCalcularDto> = {}) =>
            calcularExplosivoAgente({
                agente, calculado, explosivoId: GRANADA_DE_FRAGMENTACAO, ...situacao,
            });
        const simples = arremessar();
        expect(escreverFormula(simples.explosivo.dano!.formula)).toBe("3D12 + 2");
        expect(simples).toMatchObject({ margemCritico: 1, dtPerceber: 23 });
        const { ESTILO_LIVRE, GOLPE_CRITICO, MARCAR_ALVO, REFORCO } = HabilidadeEnum;
        const { explosivo, teste, margemCritico, danoCritico } = arremessar({
            usadas: [ESTILO_LIVRE, GOLPE_CRITICO, MARCAR_ALVO, REFORCO]
                .map((habilidade) => ({ habilidade })),
            alvoFragil: true,
        });
        expect(escreverFormula(explosivo.dano!.formula)).toBe("5D12 + 2");
        expect(danoCritico[0].dano).toBe(62);
        expect([teste.atributo, teste.dados.total, margemCritico])
            .toEqual([AtributoEnum.DESTREZA, 3, 2]);
        const itens = agente.itens!.map((item) => ({ ...item, quantidade: 0 }));
        const gasta = { ...agente, itens };
        expect(() => arremessar({ agente: gasta })).toThrow(RangeError);
    });

    it("Olho Fixo só põe na mira o alvo à distância", () => {
        const maestria = MaestriaEnum.OLHO_FIXO;
        const usadas = [{ habilidade: HabilidadeEnum.TREINAMENTO_AVANCADO }];
        expect(atacar(PISTOLA, { maestria }, { usadas }).margemCritico).toBe(2);
        expect(atacar(ARMA_GRANDE, { maestria }, { usadas }).margemCritico).toBe(1);
        expect(atacar(ARMA_GRANDE, { maestria }, { usadas, naMira: true }).margemCritico).toBe(2);
    });

    it("Planejamento Tático e Esforço Extra somam no teste", () => {
        const usar = (uso: UsoHabilidadeDto): readonly number[] => {
            const { dados, valor } = atacar(ARMA_GRANDE, {}, { usadas: [uso] }).teste;
            return [dados.total, valor.total];
        };
        const { ESFORCO_EXTRA, PLANEJAMENTO_TATICO } = HabilidadeEnum;
        expect(usar({ habilidade: PLANEJAMENTO_TATICO })).toEqual([2, 7]);
        expect(usar({ habilidade: PLANEJAMENTO_TATICO, escolha: "VALOR" })).toEqual([1, 10]);
        expect(usar({ habilidade: ESFORCO_EXTRA, pontos: 3 })).toEqual([1, 10]);
    });
});

describe("calcularAgente — efeitos que mudam a ficha por um tempo", () => {
    it("Furtivo corta o deslocamento, menos com Passos Furtivos, e soma com o Lento", () => {
        const { FURTIVO, LENTO } = CondicaoEnum;
        const mover = (
            condicoes: readonly CondicaoEnum[], ...habilidades: readonly HabilidadeEnum[]
        ): number => calcularAgente(criarAgente({ condicoes, habilidades })).deslocamento.total;
        expect([mover([]), mover([FURTIVO]), mover([FURTIVO, LENTO])]).toEqual([9, 4, 2]);
        expect(mover([FURTIVO], HabilidadeEnum.PASSOS_FURTIVOS)).toBe(9);
    });

    it("cada penalidade de Energia negativa cai no seu número, e as de valor se acumulam", () => {
        const {
            CAIMBRA, FRAGIL, GUARDA_BAIXA, MAOS_TREMENDO, OFEGANTE, VISAO_TURVA, ZONZO,
        } = PenalidadeEnergiaEnum;
        const antes = calcularAgente(criarAgente());
        const cansar = (...penalidadesEnergia: readonly PenalidadeEnergiaEnum[]) => {
            const depois = calcularAgente(criarAgente({ penalidadesEnergia }));
            return {
                dados: Object.fromEntries(ATRIBUTOS.map((atributo) => [
                    atributo,
                    depois.testes[atributo].dados.total - antes.testes[atributo].dados.total,
                ] as const).filter(([, dados]) => dados !== 0)),
                limite: depois.limiteGasto.total - antes.limiteGasto.total,
                defesa: depois.defesa.total - antes.defesa.total,
                condicoes: depois.condicoes.map(({ condicao }) => condicao),
            };
        };
        expect(cansar(CAIMBRA, CAIMBRA).dados).toEqual({ FORCA: -2, LUTA: -2 });
        expect(cansar(MAOS_TREMENDO).dados).toEqual({ LUTA: -1, PONTARIA: -1, MEDICINA: -1 });
        expect(cansar(VISAO_TURVA).dados).toEqual({ SENTIDOS: -1, PONTARIA: -1 });
        expect(cansar(OFEGANTE, OFEGANTE)).toMatchObject({ dados: {}, limite: -2 });
        expect(cansar(GUARDA_BAIXA)).toMatchObject({
            defesa: -2, condicoes: [CondicaoEnum.EXPOSTO],
        });
        expect(cansar(FRAGIL, ZONZO).condicoes)
            .toEqual([CondicaoEnum.FRAGIL, CondicaoEnum.ABALADO]);
    });

    it("Corroído tira da resistência ao tipo do golpe, até 0", () => {
        const resistir = (acumulos: number): readonly number[] => {
            const { tipos } = calcularAgente(criarAgente({
                itens: [criarItem(ItemEnum.COLETE_DE_KEVLAR)], corroido: { FISICO: acumulos },
            })).resistencias;
            return [tipos.FISICO.total, tipos.BALISTICO.total];
        };
        expect([resistir(0), resistir(2), resistir(5)]).toEqual([[3, 3], [1, 3], [0, 3]]);
    });

    it("no fim da Carga Vital, 1 dado a menos em Destreza e Força", () => {
        const contar = (posCargaVital: boolean): readonly number[] => {
            const { DESTREZA, FORCA, LUTA } = calcularAgente(criarAgente({ posCargaVital })).testes;
            return [DESTREZA, FORCA, LUTA].map(({ dados }) => dados.total);
        };
        expect([contar(false), contar(true)]).toEqual([[2, 3, 1], [1, 2, 1]]);
    });

    it("o Técnico de Emergência tira o Machucado sem mexer na Vida", () => {
        const habilidades = [HabilidadeEnum.AUTOPRESERVACAO];
        const defender = (machucadoRemovido: boolean): readonly unknown[] => {
            const agente = calcularAgente(criarAgente({
                habilidades, vidaAtual: 20, machucadoRemovido,
            }));
            return [agente.vidaAtual, agente.machucado, agente.defesa.total];
        };
        expect([defender(false), defender(true)]).toEqual([[20, true, 19], [20, false, 17]]);
    });

    it("Amaldiçoado pelo Passado: 1 dado só no Teste de Medo e 2 no limite de Traumas", () => {
        const antes = calcularAgente(criarAgente());
        const depois = calcularAgente(criarAgente({ amaldicoado: true }));
        expect(antes.testeMedo).toEqual(antes.testes.VONTADE);
        expect(depois.testes.VONTADE).toEqual(antes.testes.VONTADE);
        expect(depois.testeMedo.dados.total).toBe(antes.testeMedo.dados.total + 1);
        expect(depois.limiteTraumas.total).toBe(antes.limiteTraumas.total + 2);
    });

    it("os legados chegam à Defesa, ao limite de gasto e à Iniciativa", () => {
        const { defesa, limiteGasto, valorIniciativa } = calcularAgente(criarAgente({
            legados: [3, 6, 9],
        }));
        expect([defesa, limiteGasto, valorIniciativa].map(({ total }) => total))
            .toEqual([19, 11, 3]);
    });

    it("Ver Sem Olhos percebe em alcance curto mesmo Cego e Surdo", () => {
        const condicoes = [CondicaoEnum.CEGO, CondicaoEnum.SURDO];
        const perceber = (maestria?: MaestriaEnum): AlcanceEnum =>
            calcularAgente(criarAgente({ condicoes, maestria })).percepcao.area;
        expect(perceber()).toBe(AlcanceEnum.CORPO_A_CORPO);
        expect(perceber(MaestriaEnum.VER_SEM_OLHOS)).toBe(AlcanceEnum.CURTO);
    });

    it("o fragmento do Estojo Quebrado volta a custar Energia máxima", () => {
        const fragmento = {
            ...criarFragmento({ molde: MoldeDomEnum.FENOMENO }, ModuloFragmentoEnum.IV),
            uso: UsoFragmentoEnum.NO_ESTOJO, itemId: ItemEnum.ESTOJO_DE_CONTENCAO,
        };
        const medir = (quebrado: boolean): number => calcularAgente(criarAgente({
            fragmentos: [fragmento],
            itens: [criarItem(ItemEnum.ESTOJO_DE_CONTENCAO, { quebrado })],
        })).energiaMaxima.total;
        expect([medir(false), medir(true)]).toEqual([37, 30]);
    });

    it("o fragmento Forjado em par tira mais Energia máxima e volta quando o par se desfaz", () => {
        const fragmento = {
            ...criarFragmento({ molde: MoldeDomEnum.FENOMENO }, ModuloFragmentoEnum.IV),
            uso: UsoFragmentoEnum.FORJADO, itemId: ItemEnum.PISTOLA,
        };
        const medir = (modificacoes: ItemAgenteDto["modificacoes"]): number =>
            calcularAgente(criarAgente({
                fragmentos: [fragmento],
                itens: [criarItem(ItemEnum.PISTOLA, { forjado: true, modificacoes })],
            })).energiaMaxima.total;
        expect([medir({}), medir({ AKIMBO: 1 })]).toEqual([30, 27]);
    });

    it("com o atributo negativo, um benefício vale 0 e não vira penalidade", () => {
        const autor = { atributos: criarAtributos({ INTELECTO: -1, VIGOR: -1 }), nivel: 7 };
        const { INTERFERENCIA_CALCULADA, REFORCO, RESISTIR_A_DOR } = HabilidadeEnum;
        const { defesa, resistencias } = calcularAgente(criarAgente({
            efeitos: [
                { efeito: INTERFERENCIA_CALCULADA, autor }, { efeito: RESISTIR_A_DOR, autor },
                { efeito: REFORCO, autor, tiposDano: [TipoDanoEnum.FISICO] },
            ],
            itens: [criarItem(ItemEnum.COLETE_DE_KEVLAR)],
        }));
        expect([defesa.total, resistencias.dano.total, resistencias.tipos.FISICO.total])
            .toEqual([17, 0, 3]);
        const hibrido = calcularAgente(criarAgente({
            classe: ClasseEnum.EXPERIMENTO_HIBRIDO, arquetipo: undefined,
            habilidades: [HabilidadeEnum.MUTAVEL], atributos: criarAtributos({ VIGOR: -1 }),
            mutacoes: [{ tipo: "CORPO", ganho: TipoDanoEnum.FISICO, perda: TipoDanoEnum.QUIMICO }],
        }));
        expect(hibrido.resistencias.tipos.FISICO.total).toBe(0);
        expect(hibrido.fraquezas.QUIMICO).toBe(0);
    });
});

describe("calcularAgente — tempo", () => {
    it("calcula a ficha de prova mais pesada em até 1 milésimo de segundo", () => {
        const medir = (agente: AgenteCalcularDto, vezes: number): number => {
            const tempos: number[] = [];
            for (let vez = 0; vez < vezes; vez++) {
                const inicio = performance.now();
                calcularAgente(agente);
                tempos.push(performance.now() - inicio);
            }
            /** A do meio: uma pausa da máquina durante o teste não conta como lentidão da conta. */
            return tempos.sort((primeiro, segundo) => primeiro - segundo)[Math.floor(vezes / 2)];
        };
        for (const { agente } of FICHAS_DE_PROVA) medir(agente, 50);
        const maisPesada = Math.max(...FICHAS_DE_PROVA.map(({ agente }) => medir(agente, 101)));
        expect(maisPesada).toBeLessThanOrEqual(1);
    });
});

describe("calcularAtaquePersonalizado — item inventado na mesa", () => {
    const { FISICO } = TipoDanoEnum;
    const ataque = {
        atributo: AtributoEnum.LUTA, alcance: AlcanceEnum.CORPO_A_CORPO,
        dano: { dados: [{ quantidade: 2, faces: 6 }], fixo: 3 }, tipo: { tipo: FISICO },
    };
    const atacar = (parcial: Partial<AgenteCalcularDto> = {}, usadas: UsoHabilidadeDto[] = []) => {
        const agente = criarAgente(parcial);
        const calculado = calcularAgente(agente);
        return {
            calculado,
            pronto: calcularAtaquePersonalizado({ agente, calculado, nome: "Garra", ataque, usadas }),
        };
    };

    it("usa o que a mesa escreveu e soma as habilidades com o dado dele", () => {
        const { calculado, pronto } = atacar({}, [
            { habilidade: HabilidadeEnum.ABRIR_CABECAS }, { habilidade: HabilidadeEnum.FORCA_BRUTA },
        ]);
        expect(escreverFormula(pronto.dano.formula)).toBe("3D6 + 11");
        expect(pronto.teste.dados.total).toBe(calculado.testes.LUTA.dados.total);
        expect(pronto.danoCritico).toEqual([{ dano: 29, tipo: { tipo: FISICO } }]);
    });

    it("sem dado escrito, a habilidade que soma dado não inventa um", () => {
        const agente = criarAgente();
        const pronto = calcularAtaquePersonalizado({
            agente, calculado: calcularAgente(agente), nome: "Garra",
            ataque: { ...ataque, dano: { dados: [], fixo: 4 }, tipo: null },
            usadas: [{ habilidade: HabilidadeEnum.ABRIR_CABECAS }],
        });
        expect(escreverFormula(pronto.dano.formula)).toBe("4");
        expect(pronto.dano.tipo).toBeNull();
    });
});
