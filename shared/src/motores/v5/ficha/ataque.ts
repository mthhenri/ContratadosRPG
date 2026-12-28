import { calcularMaximo, montarContaLivre, type ContaDto, type ParcelaDto } from "../comum";
import {
    calcularAlcanceAtaque, calcularDanoAtaque, calcularDanoCritico, calcularDanoFurtivo,
    calcularDanoSoco, calcularExplosivo, calcularMaximoAcumulos, calcularResistenciaIgnorada,
    calcularTesteAtaque, ehCondicaoDeDano, listarCondicoesAtaque, listarCondicoesExplosivo,
    repartirDano, type CondicaoAtaqueDto,
} from "../dano";
import {
    AlcanceEnum, AtributoEnum, CondicaoEnum, HabilidadeEnum, MaestriaEnum,
} from "../enums";
import type { ItemAgenteDto } from "../equipamento";
import { listarDanoFragmentos } from "../fragmentos";
import { calcularEfeitosAtaque } from "../habilidades";
import type {
    AgenteCalculadoDto, AgenteCalcularDto, AtaqueAgenteCalculadoDto, AtaqueAgenteCalcularDto,
    CondicaoAtaqueAgenteDto, ExplosivoAgenteCalculadoDto, ExplosivoAgenteCalcularDto,
    TesteAtaqueAgenteDto,
} from "./ficha.dtos";

function obterItem({ itens = [] }: AgenteCalcularDto, id: string): ItemAgenteDto {
    const item = itens.find((candidato) => candidato.id === id);
    if (!item) throw new RangeError(`O agente não tem o item "${id}".`);
    return item;
}

function somarNaConta(conta: ContaDto, ...parcelas: readonly ParcelaDto[]): ContaDto {
    return parcelas.length > 0 ? montarContaLivre([...conta.parcelas, ...parcelas]) : conta;
}

function montarTeste(
    { testes }: AgenteCalculadoDto, atributo: AtributoEnum,
    dados: readonly ParcelaDto[], valor: readonly ParcelaDto[],
): TesteAtaqueAgenteDto {
    return {
        atributo,
        dados: somarNaConta(testes[atributo].dados, ...dados),
        valor: somarNaConta(testes[atributo].valor, ...valor),
    };
}

/**
 * O que o agente muda nas condições que causa: a Dose Certa dá 1 turno a mais, e o Dilacerar põe a
 * Força no limite de acúmulos do Sangramento corpo a corpo.
 */
function completarCondicoes(
    condicoes: readonly CondicaoAtaqueDto[],
    { atributos }: AgenteCalculadoDto,
    { maestria }: AgenteCalcularDto,
    dilacera = false,
): readonly CondicaoAtaqueAgenteDto[] {
    return condicoes.map((condicao) => {
        if (!ehCondicaoDeDano(condicao.condicao)) return { ...condicao, maximoAcumulos: null };
        const pelaForca = dilacera && condicao.condicao === CondicaoEnum.SANGRAMENTO;
        return {
            ...condicao,
            turnos: condicao.turnos + (maestria === MaestriaEnum.DOSE_CERTA ? 1 : 0),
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
    const ataque = armaId === undefined ? undefined : {
        arma: obterItem(agente, armaId),
        municao: itens.find((item) =>
            item.armaId === armaId && !item.quebrado && item.quantidade > 0),
        atributos,
        arremesso: dto.arremesso,
    };
    const efeitos = calcularEfeitosAtaque({
        ataque, atributos, conhecidas: habilidades, usadas: dto.usadas ?? [],
        maestria: agente.maestria, adjacente: dto.adjacente, naMira: dto.naMira,
        intelectoPontoFraco: dto.intelectoPontoFraco,
    });
    const { parcelasDano } = efeitos;
    const dano = ataque
        ? calcularDanoAtaque({ ...ataque, parcelasDano })
        : calcularDanoSoco({ atributos, parcelasDano });
    const daArma = ataque ? calcularTesteAtaque(ataque) : { dados: [], valor: [] };
    const danoFragmentos = listarDanoFragmentos({
        fragmentos: agente.fragmentos ?? [], itens, itemId: armaId,
        anomalia: habilidades.includes(HabilidadeEnum.ANOMALIA),
        emAnomaliaBiologica: agente.emAnomaliaBiologica,
    });
    const dilacera = habilidades.includes(HabilidadeEnum.DILACERAR);
    const condicoes = ataque ? listarCondicoesAtaque({
        ataque,
        dtIntelecto: dts.INTELECTO.total,
        dtForcaSangramento: dilacera ? dts.FORCA.total : undefined,
    }) : [];

    return {
        teste: montarTeste(
            calculado, efeitos.atributoTeste,
            [...daArma.dados, ...efeitos.dadosTeste], [...daArma.valor, ...efeitos.valorTeste],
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
                agente.nivel, habilidades.includes(HabilidadeEnum.INSTINTO_ASSASSINO),
            ),
            tipo: dano.tipo,
        },
        resistenciaIgnorada: ataque
            ? calcularResistenciaIgnorada(ataque, efeitos.resistenciaIgnorada)
            : montarContaLivre(efeitos.resistenciaIgnorada),
        condicoes: completarCondicoes(condicoes, calculado, agente, dilacera),
    };
}

/**
 * Um explosivo arremessado pelo agente, ou o Míssil disparado pela Bazuca.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Explosivos" e "Exóticos" (Bazuca).
 */
export function calcularExplosivoAgente(
    dto: ExplosivoAgenteCalcularDto,
): ExplosivoAgenteCalculadoDto {
    const { agente, calculado, explosivoId, lancadorId } = dto;
    const explosivo = obterItem(agente, explosivoId);
    const lancador = lancadorId === undefined ? undefined : obterItem(agente, lancadorId);
    const pronto = calcularExplosivo({ explosivo, lancador });
    const { dano, teste: { atributo, dados, valor } } = pronto;
    const condicoes = listarCondicoesExplosivo({
        explosivo, dtIntelecto: calculado.dts.INTELECTO.total,
    });
    return {
        explosivo: pronto,
        teste: montarTeste(calculado, atributo, dados, valor),
        danoCritico: dano ? repartirDano(calcularDanoCritico(dano), dano) : [],
        condicoes: completarCondicoes(condicoes, calculado, agente),
    };
}
