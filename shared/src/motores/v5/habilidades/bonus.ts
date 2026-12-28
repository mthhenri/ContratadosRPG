import type { BonusDto, NumeroAlvoDto, ParcelaDto } from "../comum";
import { dividirParaBaixo } from "../comum";
import {
    AtributoEnum, HabilidadeEnum, MaestriaEnum, NumeroAgenteEnum, ReacaoEnum, TipoDanoEnum,
} from "../enums";
import { MAESTRIAS } from "../maestrias/maestrias.dados";
import { HABILIDADES } from "./habilidades.dados";
import type {
    BonusHabilidadesListarDto, EfeitoAtivoDto, MutacaoDto, PotencialExtraidoDto,
} from "./habilidades.dtos";

const {
    DEFESA, RESISTENCIA_DANO, RESISTENCIA_TIPO, DADOS_TESTE, VALOR_TESTE, LIMITE_GASTO,
    VIDA_POR_NIVEL, DESLOCAMENTO,
} = NumeroAgenteEnum;

const NUMERO_DA_REACAO: Readonly<Record<ReacaoEnum, NumeroAgenteEnum>> = {
    [ReacaoEnum.ESQUIVAR]: NumeroAgenteEnum.ESQUIVAR,
    [ReacaoEnum.BLOQUEAR]: NumeroAgenteEnum.BLOQUEAR,
    [ReacaoEnum.RESISTIR]: NumeroAgenteEnum.RESISTIR,
};

function nomear(efeito: HabilidadeEnum | MaestriaEnum): string {
    return HABILIDADES[efeito as HabilidadeEnum]?.nome ?? MAESTRIAS[efeito as MaestriaEnum].nome;
}

/** Um benefício não vira penalidade com o atributo negativo: o mínimo é 0. */
function contarBeneficio(valor: number): number {
    return Math.max(0, valor);
}

/** O que soma em cada proteção e escudo em uso: hoje, só o Tanque. */
export function listarResistenciaPorItem(
    habilidades: readonly HabilidadeEnum[],
): readonly ParcelaDto[] {
    return habilidades.includes(HabilidadeEnum.TANQUE) ? [{ origem: "Tanque", valor: 1 }] : [];
}

function listarBonusMutacoes(
    mutacoes: readonly MutacaoDto[], vigor: number,
): readonly BonusDto[] {
    return mutacoes.flatMap((mutacao): BonusDto[] => (mutacao.tipo === "MENTE"
        ? [
            { origem: "Mutável", valor: 1, numero: DADOS_TESTE, atributo: mutacao.ganho },
            { origem: "Mutável", valor: -1, numero: DADOS_TESTE, atributo: mutacao.perda },
        ]
        : [{
            origem: "Mutável", valor: contarBeneficio(vigor * 2), numero: RESISTENCIA_TIPO,
            tipoDano: mutacao.ganho,
        }]));
}

/** Fraquezas que as mutações de Corpo criam. */
export function obterFraquezasMutacoes(
    mutacoes: readonly MutacaoDto[], vigor: number,
): Readonly<Partial<Record<TipoDanoEnum, number>>> {
    return Object.fromEntries(mutacoes
        .filter((mutacao) => mutacao.tipo === "CORPO")
        .map(({ perda }) => [perda, contarBeneficio(vigor * 2)]));
}

/**
 * Confere as mutações do Mutável: até 3, sem repetir atributo ou tipo, e sem Fraqueza a Físico ou
 * Balístico.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Experimento Híbrido".
 */
export function validarMutacoes(mutacoes: readonly MutacaoDto[]): readonly string[] {
    const problemas: string[] = [];
    if (mutacoes.length > 3) problemas.push("O Mutável escolhe até 3 mutações.");
    const alvos = mutacoes.flatMap(({ ganho, perda }): string[] => [ganho, perda]);
    if (new Set(alvos).size < alvos.length) {
        problemas.push("Um atributo ou tipo de dano não recebe mais de uma mutação.");
    }
    const { FISICO, BALISTICO } = TipoDanoEnum;
    if (mutacoes.some(({ tipo, perda }) =>
        tipo === "CORPO" && (perda === FISICO || perda === BALISTICO))) {
        problemas.push("A Fraqueza não pode ser a Físico nem a Balístico.");
    }
    return problemas;
}

/**
 * Bônus que as habilidades passivas e a Maestria dão à ficha, sempre ligados.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Classes e Arquétipos" e "Maestrias".
 */
export function listarBonusHabilidades(dto: BonusHabilidadesListarDto): readonly BonusDto[] {
    const { atributos, habilidades, maestria } = dto;
    const bonus: BonusDto[] = [];
    if (habilidades.includes(HabilidadeEnum.TANQUE)) {
        bonus.push({ origem: "Tanque", valor: 1, numero: VIDA_POR_NIVEL });
    }
    if (dto.machucado && habilidades.includes(HabilidadeEnum.AUTOPRESERVACAO)) {
        const valor = contarBeneficio(atributos.VONTADE);
        bonus.push({ origem: "Autopreservação", valor, numero: DEFESA });
    }
    if (habilidades.includes(HabilidadeEnum.MUTAVEL)) {
        bonus.push(...listarBonusMutacoes(dto.mutacoes ?? [], atributos.VIGOR));
    }
    if (maestria === MaestriaEnum.CASCA_GROSSA) {
        const valor = contarBeneficio(atributos.VIGOR);
        bonus.push({ origem: "Casca Grossa", valor, numero: RESISTENCIA_DANO });
    }
    if (maestria === MaestriaEnum.FORCA_INTERIOR) {
        const valor = contarBeneficio(dividirParaBaixo(atributos.VONTADE, 2));
        bonus.push({ origem: "Força Interior", valor, numero: LIMITE_GASTO });
    }
    return bonus;
}

type BonusSemOrigem = NumeroAlvoDto & { readonly valor: number };

function listarPotencial(potencial?: PotencialExtraidoDto): readonly BonusSemOrigem[] {
    switch (potencial?.tipo) {
        case "TESTE": return [{ numero: DADOS_TESTE, atributo: potencial.atributo, valor: 1 }];
        case "DESLOCAMENTO": return [{ numero: DESLOCAMENTO, valor: 1 }];
        case "RESISTENCIA": return [{ numero: RESISTENCIA_DANO, valor: 2 }];
        case "DEFESA": return [{ numero: DEFESA, valor: 1 }];
        case "GASTO": return [{ numero: LIMITE_GASTO, valor: 2 }];
        /** O dado de dano entra no ataque, por `calcularEfeitosAtaque`. */
        default: return [];
    }
}

function listarFuria({ furia, tiposDano = [] }: EfeitoAtivoDto): readonly BonusSemOrigem[] {
    if (furia?.uso === "DEFESA") return [{ numero: DEFESA, valor: 2 }];
    const valor = 3 * (furia?.pontos ?? 0);
    return tiposDano.map((tipoDano) => ({ numero: RESISTENCIA_TIPO, tipoDano, valor }));
}

function listarDoEfeito(dto: EfeitoAtivoDto): readonly BonusSemOrigem[] {
    const { atributos } = dto.autor;
    switch (dto.efeito) {
        case HabilidadeEnum.EXOESQUELETO:
            return [TipoDanoEnum.FISICO, TipoDanoEnum.BALISTICO].map((tipoDano) => ({
                numero: RESISTENCIA_TIPO, tipoDano, valor: contarBeneficio(atributos.VIGOR + 2),
            }));
        case HabilidadeEnum.RESISTIR_A_DOR:
            return [{
                numero: RESISTENCIA_DANO,
                valor: contarBeneficio(atributos.VIGOR * (dto.machucado ? 2 : 1)),
            }];
        case HabilidadeEnum.REFORCO:
            return (dto.tiposDano ?? []).map((tipoDano) => ({
                numero: RESISTENCIA_TIPO, tipoDano,
                valor: contarBeneficio(dividirParaBaixo(atributos.INTELECTO, 2)),
            }));
        case HabilidadeEnum.MUSCULATURA_DE_IMPACTO: return listarFuria(dto);
        case HabilidadeEnum.EXTRAIR_POTENCIAL: return listarPotencial(dto.potencial);
        case HabilidadeEnum.INSPIRADOR_NATO:
            return [AtributoEnum.SOCIAL, AtributoEnum.VONTADE].map((atributo) =>
                ({ numero: VALOR_TESTE, atributo, valor: 2 }));
        case HabilidadeEnum.INTERFERENCIA_CALCULADA:
            return [{
                numero: DEFESA, valor: contarBeneficio(dividirParaBaixo(atributos.INTELECTO, 2)),
            }];
        case HabilidadeEnum.MURALHA:
        case MaestriaEnum.FOGO_DE_COBERTURA:
            return [{ numero: DEFESA, valor: 2 }];
        case HabilidadeEnum.RECUAR: return [{ numero: DEFESA, valor: dto.rolado ?? 0 }];
        case HabilidadeEnum.VEM_PRA_CIMA: return [{ numero: DEFESA, valor: -5 }];
        case HabilidadeEnum.GUARDA:
            return dto.reacao ? [{ numero: NUMERO_DA_REACAO[dto.reacao], valor: 2 }] : [];
        case MaestriaEnum.CURATIVO_REFORCADO:
            return [{ numero: RESISTENCIA_DANO, valor: contarBeneficio(atributos.MEDICINA) }];
        default: return [];
    }
}

/**
 * Bônus de um efeito ligado por um tempo, na ficha de quem o recebe. Os números usam os atributos
 * de quem usou a habilidade.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — a descrição de cada habilidade e "Maestrias".
 */
export function listarBonusEfeitoAtivo(dto: EfeitoAtivoDto): readonly BonusDto[] {
    const origem = nomear(dto.efeito);
    return listarDoEfeito(dto).map((bonus) => ({ origem, ...bonus }));
}
