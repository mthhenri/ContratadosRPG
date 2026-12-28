import { LEGADOS } from "../carreira";
import {
    calcularMaximo, criarParcelaFixa, montarContaLivre, somarFormulas, type ContaDto,
    type ParcelaDto,
} from "../comum";
import {
    calcularAlcanceAtaque, calcularDanoAtaque, calcularDanoCritico, calcularDanoFurtivo,
    calcularDanoSoco, calcularExplosivo, calcularMaximoAcumulos, calcularResistenciaIgnorada,
    calcularTesteAtaque, ehCondicaoDeDano, listarCondicoesAtaque, listarCondicoesExplosivo,
    montarPerfilArma, repartirDano, type AtaqueMontarDto, type CondicaoAtaqueDto,
} from "../dano";
import {
    AlcanceEnum, AtributoEnum, CategoriaItemEnum, CondicaoEnum, HabilidadeEnum, ItemEnum,
    MaestriaEnum, PenalidadeEnergiaEnum,
} from "../enums";
import { estaFuncionando, ITENS, type ItemAgenteDto } from "../equipamento";
import { calcularDadosVerSemOlhos } from "../estado";
import { listarDanoFragmentos } from "../fragmentos";
import {
    calcularEfeitosAtaque, type EfeitosAtaqueCalcularDto, type UsoHabilidadeDto,
} from "../habilidades";
import { contarPenalidade } from "../saude";
import { calcularDadosTeste, calcularValorTeste } from "../testes";
import type {
    AgenteCalculadoDto, AgenteCalcularDto, AtaqueAgenteCalculadoDto, AtaqueAgenteCalcularDto,
    AtaquePersonalizadoCalcularDto,
    CondicaoAtaqueAgenteDto, ExplosivoAgenteCalculadoDto, ExplosivoAgenteCalcularDto,
    SituacaoAtaqueDto, TesteAgenteDto, TesteAtaqueAgenteDto,
} from "./ficha.dtos";

function obterItem({ itens = [] }: AgenteCalcularDto, id: string): ItemAgenteDto {
    const item = itens.find((candidato) => candidato.id === id);
    if (!item) throw new RangeError(`O agente não tem o item "${id}".`);
    return item;
}

/** A arma que ataca agora: em mãos e inteira. Um item solto ou Quebrado não ataca. */
function empunharItem(agente: AgenteCalcularDto, id: string): ItemAgenteDto {
    const item = obterItem(agente, id);
    if (!estaFuncionando(item)) {
        throw new RangeError(`${ITENS[item.item].nome} não ataca: está solto, Quebrado ou acabou.`);
    }
    return item;
}

function ehCorpoACorpo(ataque: AtaqueMontarDto | undefined): boolean {
    return !ataque || (!ataque.arremesso
        && montarPerfilArma(ataque).referencia === CategoriaItemEnum.CORPO_A_CORPO);
}

/** O que a ficha e a situação dão a todo ataque, com arma, soco ou explosivo. */
function montarContextoAtaque(
    { agente, calculado, ...situacao }: SituacaoAtaqueDto & {
        readonly agente: AgenteCalcularDto;
        readonly calculado: AgenteCalculadoDto;
    },
): EfeitosAtaqueCalcularDto {
    return {
        atributos: calculado.atributos,
        conhecidas: calculado.habilidades,
        usadas: situacao.usadas ?? [],
        flanqueando: situacao.flanqueando ?? calculado.condicoes.some(({ condicao }) =>
            condicao === CondicaoEnum.FLANQUEANDO),
        maestria: agente.maestria,
        naMira: situacao.naMira,
        alvoFragil: situacao.alvoFragil,
        intelectoPontoFraco: situacao.intelectoPontoFraco,
        bracosPesados: contarPenalidade(
            agente.penalidadesEnergia ?? [], PenalidadeEnergiaEnum.BRACOS_PESADOS,
        ),
    };
}

/** O Reforço já está no item: quem ataca com ele não paga de novo. */
function somarReforco(
    usadas: readonly UsoHabilidadeDto[] = [], item?: ItemAgenteDto,
): readonly UsoHabilidadeDto[] {
    const { REFORCO } = HabilidadeEnum;
    return item?.reforcado && !usadas.some(({ habilidade }) => habilidade === REFORCO)
        ? [...usadas, { habilidade: REFORCO }] : usadas;
}

/** Os legados que só agem no ataque: +2 no teste e +2 de dano. */
function listarLegados(
    { legados = [] }: AgenteCalcularDto, qual: "testeAtaque" | "danoAtaque",
): readonly ParcelaDto[] {
    return legados.map((d12) => LEGADOS[d12 - 1])
        .map((legado) => ({ origem: legado.nome, valor: legado[qual] ?? 0 }))
        .filter(({ valor }) => valor > 0);
}

/** Dado que a Maestria Ver Sem Olhos devolve contra um alvo perto. */
function listarDadosVerSemOlhos(
    { maestria }: AgenteCalcularDto, { condicoes }: AgenteCalculadoDto,
    atributo: AtributoEnum, alvoEmCurto = false,
): readonly ParcelaDto[] {
    if (!alvoEmCurto || maestria !== MaestriaEnum.VER_SEM_OLHOS) return [];
    const valor = calcularDadosVerSemOlhos(condicoes, atributo);
    return valor > 0 ? [{ origem: "Ver Sem Olhos", valor }] : [];
}

function somarNaConta(conta: ContaDto, ...parcelas: readonly ParcelaDto[]): ContaDto {
    return parcelas.length > 0 ? montarContaLivre([...conta.parcelas, ...parcelas]) : conta;
}

function calcularTesteSemBonus(
    nivel: number, { atributos }: AgenteCalculadoDto, atributo: AtributoEnum,
): TesteAgenteDto {
    const dto = { nivel, atributos, atributo };
    return { dados: calcularDadosTeste(dto), valor: calcularValorTeste(dto) };
}

function montarTeste(
    teste: TesteAgenteDto, atributo: AtributoEnum,
    dados: readonly ParcelaDto[], valor: readonly ParcelaDto[],
): TesteAtaqueAgenteDto {
    return {
        atributo,
        dados: somarNaConta(teste.dados, ...dados),
        valor: somarNaConta(teste.valor, ...valor),
    };
}

/**
 * O que o agente muda nas condições que causa: a Dose Certa tira o teste e dá 1 turno a mais, e o
 * Dilacerar põe a Força no limite de acúmulos do Sangramento corpo a corpo.
 */
function completarCondicoes(
    condicoes: readonly CondicaoAtaqueDto[],
    { atributos }: AgenteCalculadoDto,
    { maestria }: AgenteCalcularDto,
    dilacera = false,
): readonly CondicaoAtaqueAgenteDto[] {
    const doseCerta = maestria === MaestriaEnum.DOSE_CERTA;
    return condicoes.map((condicao) => {
        if (!ehCondicaoDeDano(condicao.condicao)) return { ...condicao, maximoAcumulos: null };
        const pelaForca = dilacera && condicao.condicao === CondicaoEnum.SANGRAMENTO;
        return {
            ...condicao,
            dt: doseCerta ? null : condicao.dt,
            turnos: condicao.turnos + (doseCerta ? 1 : 0),
            maximoAcumulos: calcularMaximoAcumulos(
                pelaForca ? atributos.FORCA : atributos.INTELECTO,
            ),
        };
    });
}

/**
 * Um ataque do agente, com a arma, a munição, as habilidades usadas e os fragmentos. Sem `armaId`,
 * é o soco. A repetição do ataque, o acerto e o que o alvo faz ficam com quem rola.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate", "Dano", "Dano Furtivo", "Usos" e a descrição de
 * cada habilidade.
 */
export function calcularAtaqueAgente(dto: AtaqueAgenteCalcularDto): AtaqueAgenteCalculadoDto {
    const { agente, calculado, armaId } = dto;
    const { atributos, habilidades, dts } = calculado;
    const itens = agente.itens ?? [];
    const degraus = agente.itensAtivos?.includes(ItemEnum.ADRENALINA) ? 1 : 0;
    const montado: AtaqueMontarDto | undefined = armaId === undefined ? undefined : {
        arma: empunharItem(agente, armaId),
        municao: itens.find((item) =>
            item.armaId === armaId && !item.quebrado && item.quantidade > 0),
        atributos,
        arremesso: dto.arremesso,
    };
    const corpoACorpo = ehCorpoACorpo(montado);
    const ataque = montado && { ...montado, degraus: corpoACorpo ? degraus : 0 };
    /**
     * A Torreta usa o atributo Pontaria e a Proficiência do dono, e nada mais dele (autor,
     * 28/12/2026): nem habilidade, Maestria, legado ou Dom, nem os Braços Pesados no dano.
     */
    const ehTorreta = ataque?.arma.item === ItemEnum.TORRETA;
    const dono = ehTorreta
        ? { ...agente, maestria: undefined, legados: [], penalidadesEnergia: [] } : agente;
    const contexto = montarContextoAtaque({
        ...dto, agente: dono, usadas: somarReforco(dto.usadas, ataque?.arma),
    });
    const efeitos = calcularEfeitosAtaque({
        ...contexto,
        ...(ehTorreta && { conhecidas: [], usadas: somarReforco([], ataque?.arma) }),
        ataque, adjacente: dto.adjacente, degrausSoco: degraus,
    });
    const parcelasDano = [
        ...efeitos.parcelasDano,
        ...listarLegados(dono, "danoAtaque").map(({ origem, valor }) =>
            criarParcelaFixa(origem, valor)),
    ];
    const dano = ataque
        ? calcularDanoAtaque({ ...ataque, parcelasDano })
        : calcularDanoSoco({ atributos, parcelasDano, degraus });
    const daArma = ataque ? calcularTesteAtaque(ataque) : { dados: [], valor: [] };
    const danoFragmentos = listarDanoFragmentos({
        fragmentos: agente.fragmentos ?? [], itens, itemId: armaId,
        anomalia: habilidades.includes(HabilidadeEnum.ANOMALIA),
        emAnomaliaBiologica: agente.emAnomaliaBiologica,
        semNaCarne: ehTorreta,
    });
    const dilacera = corpoACorpo && habilidades.includes(HabilidadeEnum.DILACERAR);
    const condicoes = ataque ? listarCondicoesAtaque({
        ataque,
        dtIntelecto: dts.INTELECTO.total,
        dtForcaSangramento: dilacera ? dts.FORCA.total : undefined,
    }) : [];

    return {
        teste: montarTeste(
            ehTorreta ? calcularTesteSemBonus(agente.nivel, calculado, efeitos.atributoTeste)
                : calculado.testes[efeitos.atributoTeste],
            efeitos.atributoTeste,
            [
                ...daArma.dados, ...efeitos.dadosTeste,
                ...listarDadosVerSemOlhos(
                    dono, calculado, efeitos.atributoTeste, dto.alvoEmCurto,
                ),
            ],
            [...daArma.valor, ...efeitos.valorTeste, ...listarLegados(dono, "testeAtaque")],
        ),
        margemCritico: efeitos.margemCritico,
        alcance: ataque ? calcularAlcanceAtaque(ataque) : AlcanceEnum.CORPO_A_CORPO,
        dano,
        danoFragmentos,
        danoCritico: [
            ...repartirDano(calcularDanoCritico(dano), dano),
            ...danoFragmentos.map(({ dados, tipo }) =>
                ({ dano: calcularMaximo({ dados, fixo: 0 }), tipo })),
        ],
        danoFurtivo: {
            dado: calcularDanoFurtivo(
                agente.nivel,
                !ehTorreta && habilidades.includes(HabilidadeEnum.INSTINTO_ASSASSINO),
            ),
            tipo: dano.tipo,
        },
        resistenciaIgnorada: ataque
            ? calcularResistenciaIgnorada(ataque, efeitos.resistenciaIgnorada)
            : montarContaLivre(efeitos.resistenciaIgnorada),
        condicoes: completarCondicoes(condicoes, calculado, dono, dilacera),
    };
}

/**
 * Um ataque com um item inventado na mesa: o atributo, o dano e o alcance são os que ela escreveu, e
 * as habilidades, a Maestria, os legados e o Dom na carne entram como nos outros.
 */
export function calcularAtaquePersonalizado(
    dto: AtaquePersonalizadoCalcularDto,
): AtaqueAgenteCalculadoDto {
    const { agente, calculado, nome, ataque } = dto;
    const [base] = ataque.dano.dados;
    const corpoACorpo = ataque.alcance === AlcanceEnum.CORPO_A_CORPO;
    const efeitos = calcularEfeitosAtaque({
        ...montarContextoAtaque(dto), adjacente: dto.adjacente,
        avulso: { faces: base?.faces, corpoACorpo, atributo: ataque.atributo },
    });
    const formula = somarFormulas([
        { origem: nome, ...ataque.dano },
        ...efeitos.parcelasDano,
        ...listarLegados(agente, "danoAtaque").map(({ origem, valor }) =>
            criarParcelaFixa(origem, valor)),
    ]);
    const dano = {
        formula, tipo: ataque.tipo, troca: null, base: base ?? { quantidade: 0, faces: 0 },
    };
    const danoFragmentos = listarDanoFragmentos({
        fragmentos: agente.fragmentos ?? [], itens: agente.itens ?? [],
        anomalia: calculado.habilidades.includes(HabilidadeEnum.ANOMALIA),
        emAnomaliaBiologica: agente.emAnomaliaBiologica,
    });
    return {
        teste: montarTeste(
            calculado.testes[efeitos.atributoTeste], efeitos.atributoTeste,
            [
                ...efeitos.dadosTeste,
                ...listarDadosVerSemOlhos(
                    agente, calculado, efeitos.atributoTeste, dto.alvoEmCurto,
                ),
            ],
            [...efeitos.valorTeste, ...listarLegados(agente, "testeAtaque")],
        ),
        margemCritico: efeitos.margemCritico,
        alcance: ataque.alcance,
        dano,
        danoFragmentos,
        danoCritico: [
            { dano: calcularMaximo(formula), tipo: ataque.tipo },
            ...danoFragmentos.map(({ dados, tipo }) =>
                ({ dano: calcularMaximo({ dados, fixo: 0 }), tipo })),
        ],
        danoFurtivo: {
            dado: calcularDanoFurtivo(
                agente.nivel, calculado.habilidades.includes(HabilidadeEnum.INSTINTO_ASSASSINO),
            ),
            tipo: ataque.tipo,
        },
        resistenciaIgnorada: montarContaLivre(efeitos.resistenciaIgnorada),
        condicoes: [],
    };
}

/**
 * Um explosivo arremessado pelo agente, ou o Míssil disparado pela Bazuca. É um ataque como os
 * outros: as habilidades usadas entram nele.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Explosivos", "Exóticos" (Bazuca) e "Ação Padrão".
 */
export function calcularExplosivoAgente(
    dto: ExplosivoAgenteCalcularDto,
): ExplosivoAgenteCalculadoDto {
    const { agente, calculado, explosivoId, lancadorId } = dto;
    /** O explosivo sai da mochila para ser arremessado; o lançador tem de estar em mãos. */
    const explosivo = empunharItem({
        ...agente, itens: agente.itens?.map((item) => ({ ...item, emUso: true })),
    }, explosivoId);
    const lancador = lancadorId === undefined ? undefined : empunharItem(agente, lancadorId);
    const efeitos = calcularEfeitosAtaque({
        ...montarContextoAtaque({ ...dto, usadas: somarReforco(dto.usadas, explosivo) }),
        explosivo: calcularExplosivo({ explosivo, lancador }),
    });
    const pronto = calcularExplosivo({
        explosivo, lancador,
        parcelasDano: [
            ...efeitos.parcelasDano,
            ...listarLegados(agente, "danoAtaque").map(({ origem, valor }) =>
                criarParcelaFixa(origem, valor)),
        ],
    });
    const { dano, bonusDtPerceber, teste: { dados, valor } } = pronto;
    const condicoes = listarCondicoesExplosivo({
        explosivo, dtIntelecto: calculado.dts.INTELECTO.total,
    });
    return {
        explosivo: pronto,
        teste: montarTeste(
            calculado.testes[efeitos.atributoTeste], efeitos.atributoTeste,
            [
                ...dados, ...efeitos.dadosTeste,
                ...listarDadosVerSemOlhos(
                    agente, calculado, efeitos.atributoTeste, dto.alvoEmCurto,
                ),
            ],
            [...valor, ...efeitos.valorTeste, ...listarLegados(agente, "testeAtaque")],
        ),
        margemCritico: efeitos.margemCritico,
        resistenciaIgnorada: montarContaLivre(efeitos.resistenciaIgnorada),
        dtPerceber: bonusDtPerceber === null
            ? null : calculado.dts.INTELECTO.total + bonusDtPerceber,
        danoCritico: dano ? repartirDano(calcularDanoCritico(dano), dano) : [],
        condicoes: completarCondicoes(condicoes, calculado, agente),
    };
}
