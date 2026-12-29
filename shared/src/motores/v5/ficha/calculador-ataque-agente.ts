import { ATRIBUTOS } from "../atributos";
import { LEGADOS } from "../carreira";
import {
    BaseAgente, calcularMaximo, criarParcelaFixa, montarContaLivre, somarFormulas,
    type ContaDto as Conta, type ParcelaDto as Parcela, type ParcelaFormulaDto as ParcelaFormula,
} from "../comum";
import {
    CalculadorAtaque, CalculadorExplosivo, calcularDanoCritico, calcularDanoFurtivo,
    calcularDanoSoco, calcularMaximoAcumulos, ehCondicaoDano, obterReferenciaArma, repartirDano,
    type AtaqueArma, type CondicaoAtaque, type DanoAtaque, type TesteItem,
} from "../dano";
import {
    AlcanceEnum, CategoriaItemEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
    PenalidadeEnergiaEnum, UsoFragmentoEnum, type AtributoEnum,
} from "../enums";
import { estaFuncionando, ITENS, type ItemAgente } from "../equipamento";
import { CalculadorCondicoes } from "../estado";
import { CalculadorDoms, type DanoFragmento } from "../fragmentos";
import {
    CalculadorEfeitosAtaque, type EfeitosAtaque, type EntradaEfeitosAtaque, type UsoHabilidade,
} from "../habilidades";
import { contarPenalidade } from "../saude";
import { CalculadorTestes } from "../testes";
import type {
    AtaqueAgente, AtaquePersonalizado, CondicaoAgente, ExplosivoAgente, SituacaoAtaque,
    TesteAtaque, UsoArma, UsoExplosivo,
} from "./ataque-agente";
import type {
    AgenteCalculadoDto as AgenteCalculado, AgenteCalcularDto as Agente,
} from "./ficha.dtos";

// O golpe pronto, antes de juntar os Fragmentos e o crítico.
interface GolpePronto {
    readonly efeitos: EfeitosAtaque;
    readonly teste?: TesteItem;
    readonly alcance: AlcanceEnum;
    readonly dano: DanoAtaque;
    readonly resistenciaIgnorada: Conta;
    readonly condicoes: readonly CondicaoAgente[];

    // O item que ataca, para os Fragmentos que estão nele.
    readonly itemId?: string;
}

// Calcula um ataque do agente: junta o item, a ficha, as habilidades usadas e os Fragmentos. A
// repetição do ataque, o acerto e o que o alvo faz ficam com quem rola.
//
// Livro: "Combate", "Dano", "Dano Furtivo", "Exóticos", "Explosivos", "Maestrias", "Usos" e a
// descrição de cada habilidade.
export class CalculadorAtaqueAgente {
    constructor(
        private readonly agente: Agente,

        // Os números já calculados da ficha do mesmo agente.
        private readonly calculado: AgenteCalculado,

        private readonly situacao: SituacaoAtaque = {},
    ) {}

    /** Um ataque com um item em mãos. A Torreta dispara sozinha, sem os bônus do dono. */
    calcularArma(uso: UsoArma): AtaqueAgente {
        const arma = this.empunharItem(uso.armaId);
        const ehTorreta = arma.item === ItemEnum.TORRETA;
        const quemAtaca = ehTorreta ? this.prepararTorreta() : this;

        return quemAtaca.atacarComArma(arma, uso);
    }

    /** O soco: só o dano do Corpo, com o teste de Luta. */
    calcularSoco(adjacente?: boolean): AtaqueAgente {
        const degraus = this.contarDegraus();
        const efeitos = this.calcularEfeitos({ adjacente, degrausSoco: degraus });

        return this.montarAtaque({
            efeitos,
            alcance: AlcanceEnum.CORPO_A_CORPO,
            dano: calcularDanoSoco({
                atributos: this.calculado.atributos,
                parcelasDano: this.listarDanoExtra(efeitos),
                degraus,
            }),
            resistenciaIgnorada: montarContaLivre(efeitos.resistenciaIgnorada),
            condicoes: [],
        });
    }

    /** O ataque de um item inventado na mesa. A ficha entra nele como nos outros. */
    calcularPersonalizado(ataque: AtaquePersonalizado, adjacente?: boolean): AtaqueAgente {
        const { alcance, atributo, dano, nome, tipo } = ataque;
        const [base] = dano.dados;

        const efeitos = this.calcularEfeitos({
            adjacente,
            avulso: {
                faces: base?.faces, corpoACorpo: alcance === AlcanceEnum.CORPO_A_CORPO, atributo,
            },
        });

        return this.montarAtaque({
            efeitos,
            alcance,
            dano: {
                formula: somarFormulas([
                    { origem: nome, ...dano }, ...this.listarDanoExtra(efeitos),
                ]),
                tipo,
                troca: null,
                base: base ?? { quantidade: 0, faces: 0 },
            },
            resistenciaIgnorada: montarContaLivre(efeitos.resistenciaIgnorada),
            condicoes: [],
        });
    }

    /** Um explosivo arremessado, ou o Míssil disparado pela Bazuca. Também é um ataque. */
    calcularExplosivo({ explosivoId, lancadorId }: UsoExplosivo): ExplosivoAgente {
        // O explosivo sai da mochila para o arremesso. O lançador tem de estar em mãos.
        const item = this.empunharItem(explosivoId, true);
        const lancador = lancadorId === undefined ? undefined : this.empunharItem(lancadorId);

        const calculador = new CalculadorExplosivo(item, lancador);
        const efeitos = this.calcularEfeitos({ explosivo: calculador.calcular() }, item);
        const explosivo = calculador.calcular(this.listarDanoExtra(efeitos));

        const { bonusDtPerceber, dano, teste } = explosivo;
        const dtIntelecto = this.calculado.dts.INTELECTO.total;

        return {
            explosivo,
            teste: this.montarTeste(efeitos, teste),
            margemCritico: efeitos.margemCritico,
            resistenciaIgnorada: montarContaLivre(efeitos.resistenciaIgnorada),
            dtPerceber: bonusDtPerceber === null ? null : dtIntelecto + bonusDtPerceber,
            danoCritico: dano ? repartirDano(calcularDanoCritico(dano), dano) : [],
            condicoes: this.completarCondicoes(calculador.listarCondicoes(dtIntelecto)),
        };
    }

    private atacarComArma(arma: ItemAgente, uso: UsoArma): AtaqueAgente {
        const { atributos, dts } = this.calculado;
        const { adjacente, arremesso } = uso;

        const ehCorpoACorpo = !arremesso
            && obterReferenciaArma(arma.item) === CategoriaItemEnum.CORPO_A_CORPO;

        const ataque: AtaqueArma = {
            arma,
            municao: this.obterMunicao(arma.id),
            atributos,
            arremesso,

            // A Adrenalina só sobe o dano corpo a corpo.
            degraus: ehCorpoACorpo ? this.contarDegraus() : 0,
        };

        const calculador = new CalculadorAtaque(ataque);
        const efeitos = this.calcularEfeitos({ ataque, adjacente }, arma);
        const dilacera = ehCorpoACorpo && this.temHabilidade(HabilidadeEnum.DILACERAR);

        const condicoes = calculador.listarCondicoes({
            intelecto: dts.INTELECTO.total,
            forcaSangramento: dilacera ? dts.FORCA.total : undefined,
        });

        return this.montarAtaque({
            efeitos,
            itemId: arma.id,
            teste: calculador.calcularTeste(),
            alcance: calculador.calcularAlcance(),
            dano: calculador.calcularDano(this.listarDanoExtra(efeitos)),
            resistenciaIgnorada:
                calculador.calcularResistenciaIgnorada(efeitos.resistenciaIgnorada),
            condicoes: this.completarCondicoes(condicoes, dilacera),
        });
    }

    /** O dono da Torreta sem nada que some no ataque dela: ficam os atributos e a Proficiência. */
    private prepararTorreta(): CalculadorAtaqueAgente {
        const { agente, calculado, situacao } = this;
        const { atributos, habilidades } = calculado;
        const semBonus = new CalculadorTestes(new BaseAgente(agente.nivel, atributos));

        const testes = Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, {
            dados: semBonus.calcularDados(atributo),
            valor: semBonus.calcularValorFixo(atributo),
        }])) as AgenteCalculado["testes"];

        return new CalculadorAtaqueAgente(
            {
                ...agente,
                maestria: undefined,
                legados: [],
                penalidadesEnergia: [],
                fragmentos: agente.fragmentos?.filter(({ uso }) =>
                    uso !== UsoFragmentoEnum.NA_CARNE),
            },
            {
                ...calculado,
                testes,

                // A Anomalia muda o Fragmento que está na própria Torreta, e por isso fica.
                habilidades: habilidades.filter((nome) => nome === HabilidadeEnum.ANOMALIA),
            },
            { ...situacao, usadas: [] },
        );
    }

    /** Junta ao golpe os Fragmentos, o crítico e o dano furtivo. */
    private montarAtaque(golpe: GolpePronto): AtaqueAgente {
        const { alcance, condicoes, dano, efeitos, itemId, resistenciaIgnorada, teste } = golpe;
        const danoFragmentos = this.listarDanoFragmentos(itemId);

        const criticoFragmentos = danoFragmentos.map(({ dados, tipo }) =>
            ({ dano: calcularMaximo({ dados, fixo: 0 }), tipo }));

        const instintoAssassino = this.temHabilidade(HabilidadeEnum.INSTINTO_ASSASSINO);

        return {
            teste: this.montarTeste(efeitos, teste),
            margemCritico: efeitos.margemCritico,
            alcance,
            dano,
            danoFragmentos,
            danoCritico: [
                ...repartirDano(calcularDanoCritico(dano), dano), ...criticoFragmentos,
            ],
            danoFurtivo: {
                dado: calcularDanoFurtivo(this.agente.nivel, instintoAssassino), tipo: dano.tipo,
            },
            resistenciaIgnorada,
            condicoes,
        };
    }

    /** O teste da ficha + o item + as habilidades + a Ver Sem Olhos + os legados. */
    private montarTeste(efeitos: EfeitosAtaque, item?: TesteItem): TesteAtaque {
        const { atributoTeste, dadosTeste, valorTeste } = efeitos;
        const daFicha = this.calculado.testes[atributoTeste];

        return {
            atributo: atributoTeste,
            dados: montarContaLivre([
                ...daFicha.dados.parcelas,
                ...(item?.dados ?? []),
                ...dadosTeste,
                ...this.listarDadosDevolvidos(atributoTeste),
            ]),
            valor: montarContaLivre([
                ...daFicha.valor.parcelas,
                ...(item?.valor ?? []),
                ...valorTeste,
                ...this.listarLegados("testeAtaque"),
            ]),
        };
    }

    /** O que as habilidades usadas, a Maestria e a situação mudam neste golpe. */
    private calcularEfeitos(
        golpe: Pick<
            EntradaEfeitosAtaque, "adjacente" | "ataque" | "avulso" | "degrausSoco" | "explosivo"
        >,
        item?: ItemAgente,
    ): EfeitosAtaque {
        const { maestria, penalidadesEnergia = [] } = this.agente;
        const { atributos, condicoes, habilidades } = this.calculado;
        const { alvoFragil, flanqueando, intelectoPontoFraco, naMira } = this.situacao;

        const flanqueiaNaFicha = condicoes.some(({ condicao }) =>
            condicao === CondicaoEnum.FLANQUEANDO);

        return new CalculadorEfeitosAtaque({
            ...golpe,
            atributos,
            conhecidas: habilidades,
            usadas: this.listarUsadas(item),
            maestria,
            naMira,
            flanqueando: flanqueando ?? flanqueiaNaFicha,
            alvoFragil,
            intelectoPontoFraco,
            bracosPesados: contarPenalidade(
                penalidadesEnergia, PenalidadeEnergiaEnum.BRACOS_PESADOS,
            ),
        }).calcular();
    }

    /** As habilidades usadas. O Reforço que já está no item entra sem pagar de novo. */
    private listarUsadas(item?: ItemAgente): readonly UsoHabilidade[] {
        const { REFORCO } = HabilidadeEnum;
        const { usadas = [] } = this.situacao;
        const jaUsou = usadas.some(({ habilidade }) => habilidade === REFORCO);

        return item?.reforcado && !jaUsou ? [...usadas, { habilidade: REFORCO }] : usadas;
    }

    /** O dano que não vem do item: o das habilidades e o dos legados. */
    private listarDanoExtra({ parcelasDano }: EfeitosAtaque): readonly ParcelaFormula[] {
        const legados = this.listarLegados("danoAtaque")
            .map(({ origem, valor }) => criarParcelaFixa(origem, valor));

        return [...parcelasDano, ...legados];
    }

    /** Os legados que só agem no ataque: +2 no teste ou +2 de dano. */
    private listarLegados(qual: "testeAtaque" | "danoAtaque"): readonly Parcela[] {
        const { legados = [] } = this.agente;

        return legados
            .map((d12) => LEGADOS[d12 - 1])
            .map((legado) => ({ origem: legado.nome, valor: legado[qual] ?? 0 }))
            .filter(({ valor }) => valor > 0);
    }

    /** O dado que a Maestria Ver Sem Olhos devolve contra um alvo em até alcance curto. */
    private listarDadosDevolvidos(atributo: AtributoEnum): readonly Parcela[] {
        const temMaestria = this.agente.maestria === MaestriaEnum.VER_SEM_OLHOS;

        if (!temMaestria || !this.situacao.alvoEmCurto) return [];

        const condicoes = this.calculado.condicoes.map(({ condicao }) => condicao);
        const valor = new CalculadorCondicoes({ condicoes }).calcularDadoDevolvido(atributo);

        return valor > 0 ? [{ origem: "Ver Sem Olhos", valor }] : [];
    }

    /** O dano dos Fragmentos na carne e no item que ataca. */
    private listarDanoFragmentos(itemId?: string): readonly DanoFragmento[] {
        const { emAnomaliaBiologica, fragmentos = [], itens = [] } = this.agente;
        const anomalia = this.temHabilidade(HabilidadeEnum.ANOMALIA);

        return new CalculadorDoms({ fragmentos, itens, anomalia, emAnomaliaBiologica })
            .listarDano({ itemId });
    }

    /**
     * Põe o limite de acúmulos nas condições de dano: o Intelecto ou, com o Dilacerar, a Força. A
     * Dose Certa tira o teste e dá 1 turno a mais.
     */
    private completarCondicoes(
        condicoes: readonly CondicaoAtaque[], dilacera = false,
    ): readonly CondicaoAgente[] {
        const { FORCA, INTELECTO } = this.calculado.atributos;
        const temDoseCerta = this.agente.maestria === MaestriaEnum.DOSE_CERTA;

        return condicoes.map((causada) => {
            const { condicao, dt, turnos } = causada;

            if (!ehCondicaoDano(condicao)) return { ...causada, maximoAcumulos: null };

            const usaForca = dilacera && condicao === CondicaoEnum.SANGRAMENTO;

            return {
                ...causada,
                dt: temDoseCerta ? null : dt,
                turnos: temDoseCerta ? turnos + 1 : turnos,
                maximoAcumulos: calcularMaximoAcumulos(usaForca ? FORCA : INTELECTO),
            };
        });
    }

    /** O item que ataca agora: em mãos e inteiro. O explosivo pode vir da mochila. */
    private empunharItem(id: string, daMochila = false): ItemAgente {
        const item = this.agente.itens?.find((candidato) => candidato.id === id);

        if (!item) throw new RangeError(`O agente não tem o item "${id}".`);

        const { nome } = ITENS[item.item];
        const pronto = daMochila ? { ...item, emUso: true } : item;

        if (!estaFuncionando(pronto)) {
            throw new RangeError(`${nome} não ataca: está solto, Quebrado ou acabou.`);
        }

        return pronto;
    }

    /** A munição que aponta para a arma, inteira e com pelo menos uma unidade. */
    private obterMunicao(armaId: string): ItemAgente | undefined {
        return this.agente.itens?.find((item) =>
            item.armaId === armaId && !item.quebrado && item.quantidade > 0);
    }

    /** A Adrenalina sobe o dado um degrau. */
    private contarDegraus(): number {
        return this.agente.itensAtivos?.includes(ItemEnum.ADRENALINA) ? 1 : 0;
    }

    private temHabilidade(habilidade: HabilidadeEnum): boolean {
        return this.calculado.habilidades.includes(habilidade);
    }
}
