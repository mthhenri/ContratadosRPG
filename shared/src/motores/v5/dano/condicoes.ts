import type { DadoDto } from "../comum";
import {
    ARMAS, calcularCenasMunicao, contarVezes, EXPLOSIVOS, listarModificacoes, NOME_MODIFICACAO,
    type CondicaoFabricaDto, type ItemAgenteDto,
} from "../equipamento";
import { CategoriaItemEnum, CondicaoEnum, ModificacaoEnum, TipoDanoEnum } from "../enums";
import { obterBonusDtEmpilhamento } from "../testes";
import type {
    CondicaoAtaqueDto, CondicaoDanoCalcularDto, CondicoesAtaqueListarDto,
    CondicoesExplosivoListarDto, EfeitoMunicaoDto,
} from "./dano.dtos";
import { montarPerfilArma } from "./perfil";

/** Condição que cada modificação aplica. Fonte: livro, "Modificações" de cada categoria. */
const CONDICAO_DA_MODIFICACAO: Readonly<Partial<Record<ModificacaoEnum, CondicaoEnum>>> = {
    [ModificacaoEnum.SANGRAMENTO]: CondicaoEnum.SANGRAMENTO,
    [ModificacaoEnum.PONTA_OCA]: CondicaoEnum.SANGRAMENTO,
    [ModificacaoEnum.VENENOSA]: CondicaoEnum.ENVENENADO,
    [ModificacaoEnum.TOXICA]: CondicaoEnum.ENVENENADO,
    [ModificacaoEnum.FERVENTE]: CondicaoEnum.EM_CHAMAS,
    [ModificacaoEnum.INCENDIARIA]: CondicaoEnum.EM_CHAMAS,
    [ModificacaoEnum.CAUSTICA]: CondicaoEnum.CORROIDO,
    [ModificacaoEnum.ATORDOANTE]: CondicaoEnum.ATORDOADO,
    [ModificacaoEnum.ATORDOAMENTO]: CondicaoEnum.ATORDOADO,
    [ModificacaoEnum.ELETRIFICADA]: CondicaoEnum.ELETRIFICADO,
    [ModificacaoEnum.CONGELANTE]: CondicaoEnum.ENRIJECIDO,
};

const CONDICOES_DE_DANO: readonly CondicaoEnum[] = [
    CondicaoEnum.EM_CHAMAS, CondicaoEnum.SANGRAMENTO, CondicaoEnum.ENVENENADO,
    CondicaoEnum.CORROIDO,
];
const TURNOS_CONDICAO_DE_DANO = 3;

/** Se a condição acumula e causa dano no início do turno do alvo. */
export function ehCondicaoDeDano(condicao: CondicaoEnum): boolean {
    return CONDICOES_DE_DANO.includes(condicao);
}

/** O tipo do dano por turno. Fonte: docs/core/sistema-v5.0.0.md — "Condições de Dano". */
export function obterTipoCondicaoDano(condicao: CondicaoEnum): TipoDanoEnum {
    return condicao === CondicaoEnum.SANGRAMENTO ? TipoDanoEnum.FISICO : TipoDanoEnum.QUIMICO;
}

/** Condições de um golpe: as de fábrica e as das modificações. Repetida, vale a de maior DT. */
function montarCondicoes(dto: {
    readonly base: DadoDto;
    readonly modificacoes: readonly (readonly [ModificacaoEnum, number])[];
    readonly fabrica?: CondicaoFabricaDto;
    /** A arma ou o Explosivo: a modificação sobrecarregada dobra o que soma na DT. */
    readonly item: ItemAgenteDto;
    readonly obterDt: (condicao: CondicaoEnum) => number;
}): readonly CondicaoAtaqueDto[] {
    const achadas = new Map<CondicaoEnum, CondicaoAtaqueDto>();
    const guardar = (
        condicao: CondicaoEnum, origem: string, empilhamentos: number, turnos = 1, vezes = 1,
    ): void => {
        const dt = dto.obterDt(condicao) + obterBonusDtEmpilhamento(empilhamentos) * vezes;
        if ((achadas.get(condicao)?.dt ?? -Infinity) >= dt) return;
        const deDano = ehCondicaoDeDano(condicao);
        achadas.set(condicao, {
            condicao, origem, dt,
            dadoPorAcumulo: deDano ? { quantidade: 1, faces: dto.base.faces } : null,
            turnos: deDano ? TURNOS_CONDICAO_DE_DANO : turnos,
        });
    };
    if (dto.fabrica) guardar(dto.fabrica.condicao, "De fábrica", 1, dto.fabrica.turnos);
    for (const [modificacao, empilhamentos] of dto.modificacoes) {
        const condicao = CONDICAO_DA_MODIFICACAO[modificacao];
        if (!condicao) continue;
        const vezes = contarVezes(dto.item, modificacao);
        guardar(condicao, NOME_MODIFICACAO[modificacao], empilhamentos, 1, vezes);
    }
    return [...achadas.values()];
}

/**
 * Condições que um ataque aplica, com a DT e o dado por acúmulo (1 dado da base da arma). No
 * escudo, só contam com o Combativo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Condições de Dano", "Condições de Controle" e "Exóticos".
 */
export function listarCondicoesAtaque(
    { ataque, dtIntelecto, dtForcaSangramento }: CondicoesAtaqueListarDto,
): readonly CondicaoAtaqueDto[] {
    const { base, modificacoes, referencia } = montarPerfilArma(ataque);
    const corpoACorpo = referencia === CategoriaItemEnum.CORPO_A_CORPO;
    return montarCondicoes({
        base,
        item: ataque.arma,
        modificacoes: [
            ...listarModificacoes(modificacoes),
            ...listarModificacoes(ataque.municao?.modificacoes ?? {}),
        ],
        fabrica: ARMAS[ataque.arma.item]?.condicao,
        obterDt: (condicao) =>
            (corpoACorpo && condicao === CondicaoEnum.SANGRAMENTO && dtForcaSangramento)
            || dtIntelecto,
    });
}

/** Condições que um explosivo aplica a quem falha no teste. */
export function listarCondicoesExplosivo(
    { explosivo, dtIntelecto }: CondicoesExplosivoListarDto,
): readonly CondicaoAtaqueDto[] {
    const definicao = EXPLOSIVOS[explosivo.item];
    if (!definicao) return [];
    return montarCondicoes({
        item: explosivo,
        /** A Fumaça não tem base: ela não aplica condição de dano. */
        base: definicao.base ?? { quantidade: 0, faces: 0 },
        modificacoes: listarModificacoes(explosivo.modificacoes)
            .filter(([modificacao]) => definicao.base !== null
                || !ehCondicaoDeDano(CONDICAO_DA_MODIFICACAO[modificacao]!)),
        fabrica: definicao.condicao,
        obterDt: () => dtIntelecto,
    });
}

/**
 * Dano que uma condição causa no turno: a resistência desconta uma vez do total, e não uma vez por
 * acúmulo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Condições de Dano" e "Resistências".
 */
export function calcularDanoCondicao(dto: CondicaoDanoCalcularDto): number {
    if (dto.dano <= 0) return 0;
    return Math.max(0, dto.dano + (dto.fraqueza ?? 0) - dto.resistencia);
}

/** Máximo de acúmulos por condição: o Intelecto de quem causa. */
export function calcularMaximoAcumulos(intelecto: number): number {
    return Math.max(0, intelecto);
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Munições". */
export function obterEfeitoMunicao(
    { item, modificacoes }: Pick<ItemAgenteDto, "item" | "modificacoes">,
): EfeitoMunicaoDto {
    const supressora = modificacoes.SUPRESSORA ?? 0;
    return {
        cenas: calcularCenasMunicao({ item, modificacoes }),
        turnosSelante: modificacoes.SELANTE ?? 0,
        supressora: supressora >= 3 ? "ACERTO" : supressora > 0 ? "CRITICO" : null,
    };
}

/** Quanto de munição um ataque gasta: o par gasta o dobro. */
export function calcularGastoMunicao(arma: ItemAgenteDto): number {
    return arma.modificacoes.AKIMBO ? 2 : 1;
}
