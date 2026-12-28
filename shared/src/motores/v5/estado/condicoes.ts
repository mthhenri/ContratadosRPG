import { ATRIBUTOS, ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS } from "../atributos";
import type { BonusDto } from "../comum";
import { AtributoEnum, CondicaoEnum, NumeroAgenteEnum, ReacaoEnum } from "../enums";
import type {
    CondicaoDto, CondicaoVigenteDto, CondicoesAgenteDto, RestricoesDto,
} from "./estado.dtos";

const { DESTREZA, FORCA, LUTA, MEDICINA, PONTARIA, SENTIDOS, VIGOR, VONTADE } = AtributoEnum;

function criarCondicao(
    nome: string, grupo: CondicaoDto["grupo"], ...resiste: readonly AtributoEnum[]
): CondicaoDto {
    return { nome, grupo, resiste };
}

/**
 * Todas as condições, com o grupo e o atributo do teste.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Resistindo às Condições".
 */
export const CONDICOES: Readonly<Record<CondicaoEnum, CondicaoDto>> = {
    [CondicaoEnum.SANGRAMENTO]: criarCondicao("Sangramento", "FISICA", VIGOR),
    [CondicaoEnum.EM_CHAMAS]: criarCondicao("Em Chamas", "FISICA", DESTREZA),
    [CondicaoEnum.ENVENENADO]: criarCondicao("Envenenado", "FISICA", VIGOR),
    [CondicaoEnum.CORROIDO]: criarCondicao("Corroído", "FISICA", DESTREZA),
    [CondicaoEnum.ATORDOADO]: criarCondicao("Atordoado", "FISICA", VIGOR),
    [CondicaoEnum.ELETRIFICADO]: criarCondicao("Eletrificado", "FISICA", VIGOR),
    [CondicaoEnum.ENRIJECIDO]: criarCondicao("Enrijecido", "FISICA", FORCA),
    [CondicaoEnum.IMOBILIZADO]: criarCondicao("Imobilizado", "FISICA", LUTA, FORCA),
    [CondicaoEnum.VULNERAVEL]: criarCondicao("Vulnerável", "FISICA"),
    [CondicaoEnum.EXPOSTO]: criarCondicao("Exposto", "FISICA"),
    [CondicaoEnum.FLANQUEANDO]: criarCondicao("Flanqueando", null),
    [CondicaoEnum.FRAGIL]: criarCondicao("Frágil", "FISICA"),
    [CondicaoEnum.ABALADO]: criarCondicao("Abalado", "MENTAL", VONTADE),
    [CondicaoEnum.AGARRADO]: criarCondicao("Agarrado", "FISICA", LUTA, FORCA),
    [CondicaoEnum.BREU]: criarCondicao("Breu", null),
    [CondicaoEnum.CAIDO]: criarCondicao("Caído", "FISICA"),
    [CondicaoEnum.CANSADO]: criarCondicao("Cansado", "FISICA"),
    [CondicaoEnum.ENLOUQUECIDO]: criarCondicao("Enlouquecido", "MENTAL"),
    [CondicaoEnum.ESCURIDAO]: criarCondicao("Escuridão", null),
    [CondicaoEnum.CEGO]: criarCondicao("Cego", "FISICA"),
    [CondicaoEnum.FURTIVO]: criarCondicao("Furtivo", null),
    [CondicaoEnum.HESITANTE]: criarCondicao("Hesitante", "MENTAL", VONTADE),
    [CondicaoEnum.INCONSCIENTE]: criarCondicao("Inconsciente", null),
    [CondicaoEnum.LENTO]: criarCondicao("Lento", "FISICA"),
    [CondicaoEnum.SOBRECARREGADO]: criarCondicao("Sobrecarregado", null),
    [CondicaoEnum.SURDO]: criarCondicao("Surdo", "FISICA"),
    [CondicaoEnum.MACHUCADO]: criarCondicao("Machucado", null),
    [CondicaoEnum.MORRENDO]: criarCondicao("Morrendo", null),
};

/** Condições que vêm junto com outra. */
const CONDICOES_JUNTO: Readonly<Partial<Record<CondicaoEnum, readonly CondicaoEnum[]>>> = {
    [CondicaoEnum.CAIDO]: [CondicaoEnum.EXPOSTO],
    [CondicaoEnum.SOBRECARREGADO]: [CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO],
    [CondicaoEnum.ENLOUQUECIDO]: [CondicaoEnum.ABALADO, CondicaoEnum.EXPOSTO],
    [CondicaoEnum.INCONSCIENTE]: [CondicaoEnum.VULNERAVEL],
    [CondicaoEnum.MORRENDO]: [CondicaoEnum.INCONSCIENTE],
};
const JUNTO_ACORDADO: readonly CondicaoEnum[] = [CondicaoEnum.EXPOSTO, CondicaoEnum.LENTO];

/** O que Morrendo traz: tudo, só o de quem acordou ou nada, com a Maestria De Pé. */
function listarJunto(
    condicao: CondicaoEnum, { acordado, dePe }: CondicoesAgenteDto,
): readonly CondicaoEnum[] {
    if (condicao === CondicaoEnum.MORRENDO && dePe) return [];
    if (condicao === CondicaoEnum.MORRENDO && acordado) return JUNTO_ACORDADO;
    return CONDICOES_JUNTO[condicao] ?? [];
}

/**
 * As condições em vigor, com as que vêm junto de outra. Cada uma aparece uma vez: a mesma condição
 * não se acumula com ela mesma.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Defesa e Dano", "Outras Condições", "Zerando a Vida e
 * Morrendo" e "Maestrias" (De Pé).
 */
export function listarCondicoesVigentes(
    dto: CondicoesAgenteDto,
): readonly CondicaoVigenteDto[] {
    const vigentes = new Map<CondicaoEnum, CondicaoVigenteDto>();
    for (const condicao of dto.condicoes) vigentes.set(condicao, { condicao });
    /** O Map visita também o que entra durante a volta: Morrendo traz Inconsciente e Vulnerável. */
    for (const condicao of vigentes.keys()) {
        for (const outra of listarJunto(condicao, dto)) {
            if (!vigentes.has(outra)) vigentes.set(outra, { condicao: outra, causa: condicao });
        }
    }
    return [...vigentes.values()];
}

/** Se uma condição está em vigor, sozinha ou trazida por outra. */
export function temCondicao(dto: CondicoesAgenteDto, condicao: CondicaoEnum): boolean {
    return listarCondicoesVigentes(dto).some((vigente) => vigente.condicao === condicao);
}

const DEFESA_PERDIDA: Readonly<Partial<Record<CondicaoEnum, number>>> = {
    [CondicaoEnum.EXPOSTO]: -2,
    [CondicaoEnum.VULNERAVEL]: -5,
};

interface PenalidadeDadosDto {
    readonly dados: number;
    readonly atributos: readonly AtributoEnum[];
}
/** Testes que dependem da visão. O de Sentidos só entra quando é pela visão. */
const PELA_VISAO: readonly AtributoEnum[] = [LUTA, PONTARIA, MEDICINA, SENTIDOS];
const DADOS_PERDIDOS: Readonly<Partial<Record<CondicaoEnum, PenalidadeDadosDto>>> = {
    [CondicaoEnum.ATORDOADO]: { dados: -1, atributos: ATRIBUTOS },
    [CondicaoEnum.ABALADO]: { dados: -1, atributos: ATRIBUTOS_MENTAIS },
    [CondicaoEnum.CANSADO]: { dados: -1, atributos: ATRIBUTOS_FISICOS },
    [CondicaoEnum.BREU]: { dados: -1, atributos: PELA_VISAO },
    [CondicaoEnum.ESCURIDAO]: { dados: -2, atributos: PELA_VISAO },
    [CondicaoEnum.CEGO]: { dados: -2, atributos: PELA_VISAO },
    [CondicaoEnum.SOBRECARREGADO]: {
        dados: -2, atributos: [LUTA, FORCA, VIGOR, DESTREZA, PONTARIA, MEDICINA],
    },
};
/** Da pior para a melhor: não enxergar por dois motivos não piora a conta. */
const CONDICOES_DE_VISAO: readonly CondicaoEnum[] = [
    CondicaoEnum.CEGO, CondicaoEnum.ESCURIDAO, CondicaoEnum.BREU,
];
const METROS_ENRIJECIDO = -2;

/**
 * O que as condições mudam nos números da ficha: Defesa, dados e deslocamento. A Defesa desce junto
 * nas três reações. O Lento, que corta pela metade, vai para `calcularDeslocamento`.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Condições".
 */
export function listarBonusCondicoes(dto: CondicoesAgenteDto): readonly BonusDto[] {
    const vigentes = listarCondicoesVigentes(dto);
    const pior = CONDICOES_DE_VISAO.find((visao) =>
        vigentes.some(({ condicao }) => condicao === visao));
    return vigentes.flatMap(({ condicao, causa }): BonusDto[] => {
        const { nome } = CONDICOES[condicao];
        const origem = causa ? `${nome} (${CONDICOES[causa].nome})` : nome;
        const defesa = DEFESA_PERDIDA[condicao];
        if (defesa) return [{ origem, valor: defesa, numero: NumeroAgenteEnum.DEFESA }];
        if (condicao === CondicaoEnum.ENRIJECIDO) {
            return [{ origem, valor: METROS_ENRIJECIDO, numero: NumeroAgenteEnum.DESLOCAMENTO }];
        }
        const perda = DADOS_PERDIDOS[condicao];
        if (!perda || (CONDICOES_DE_VISAO.includes(condicao) && condicao !== pior)) return [];
        return perda.atributos.map((atributo) =>
            ({ origem, valor: perda.dados, numero: NumeroAgenteEnum.DADOS_TESTE, atributo }));
    });
}

/**
 * Dado que a Maestria Ver Sem Olhos devolve contra um alvo em até alcance curto: Breu não conta, e
 * Escuridão e Cego contam como Breu.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Maestrias".
 */
export function calcularDadosVerSemOlhos(
    condicoes: readonly CondicaoVigenteDto[], atributo: AtributoEnum,
): 0 | 1 {
    const semVer = condicoes.some(({ condicao }) => CONDICOES_DE_VISAO.includes(condicao));
    return semVer && PELA_VISAO.includes(atributo) ? 1 : 0;
}

/**
 * O que o agente ainda pode fazer com as condições que tem.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Condições de Controle", "Defesa e Dano" e "Outras
 * Condições".
 */
export function obterRestricoes(dto: CondicoesAgenteDto): RestricoesDto {
    const vigentes = listarCondicoesVigentes(dto).map(({ condicao }) => condicao);
    const tem = (...condicoes: readonly CondicaoEnum[]): boolean =>
        condicoes.some((condicao) => vigentes.includes(condicao));
    const {
        AGARRADO, CEGO, ELETRIFICADO, ENLOUQUECIDO, ESCURIDAO, HESITANTE, IMOBILIZADO, INCONSCIENTE,
        VULNERAVEL,
    } = CondicaoEnum;

    const semReacao = tem(VULNERAVEL, IMOBILIZADO, HESITANTE);
    const reacoes = Object.values(ReacaoEnum).filter((reacao) => !semReacao
        && (reacao !== ReacaoEnum.ESQUIVAR || !tem(ELETRIFICADO))
        && (reacao === ReacaoEnum.ESQUIVAR || !tem(ENLOUQUECIDO)));
    const inconsciente = tem(INCONSCIENTE);
    const preso = tem(AGARRADO, IMOBILIZADO);
    return {
        reacoes,
        podeAtacar: !inconsciente && !preso,
        podeSeDeslocar: !inconsciente && !preso,
        podeMirar: !inconsciente && !preso && !tem(CEGO, ESCURIDAO),
        acoes: inconsciente ? 0 : preso || tem(HESITANTE, ENLOUQUECIDO) ? 1 : 2,
    };
}
