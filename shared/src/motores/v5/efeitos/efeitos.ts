import { dividirParaBaixo, type DadoDto } from "../comum";
import { CondicaoEnum, TipoAcaoEnum } from "../enums";

const FOLGA_REFLEXO = 5;
const FALHA_CALCULO_PERFEITO = 3;
const FOLGA_PERDE_O_TURNO = 10;

/** Reflexo: ao Esquivar, o ataque que acerta por menos de 5 causa metade do dano. */
export function valeReflexo(ataque: number, esquiva: number): boolean {
    return ataque >= esquiva && ataque - esquiva < FOLGA_REFLEXO;
}

/** Cálculo Perfeito: a falha por até 3 passa. */
export function valeCalculoPerfeito(total: number, dt: number): boolean {
    return total < dt && dt - total <= FALHA_CALCULO_PERFEITO;
}

/** Quebrar a Vontade: 10 ou mais acima da DT tiram o turno inteiro do alvo. */
export function avaliarQuebrarVontade(
    total: number, dt: number,
): "NADA" | "HESITANTE" | "PERDE_O_TURNO" {
    if (total < dt) return "NADA";
    return total - dt >= FOLGA_PERDE_O_TURNO ? "PERDE_O_TURNO" : "HESITANTE";
}

/** Recuar!: o que o aliado soma à Defesa a cada ataque. */
export function obterDadoRecuar(machucado: boolean): DadoDto {
    return { quantidade: 1, faces: machucado ? 6 : 4 };
}

/** Escudo Humano e Resposta Rápida: até onde o aliado pode estar, em metros. */
export function calcularMetrosReacao(deslocamento: number): number {
    return dividirParaBaixo(deslocamento, 2);
}

const ACAO_ABAIXO: Readonly<Partial<Record<TipoAcaoEnum, TipoAcaoEnum>>> = {
    [TipoAcaoEnum.COMPLETA]: TipoAcaoEnum.PADRAO,
    [TipoAcaoEnum.PADRAO]: TipoAcaoEnum.MOVIMENTO,
    [TipoAcaoEnum.MOVIMENTO]: TipoAcaoEnum.LIVRE,
};

/** Entrada de `calcularAcaoItem`. */
export interface AcaoItemCalcularDto {
    readonly acao: TipoAcaoEnum;
    /** Só em Item Medicinal. */
    readonly socorroImediato?: boolean;
    /** Só em Item Medicinal ou Operacional. */
    readonly maosVelozes?: boolean;
}

/**
 * A ação que usar um item gasta. O Socorro Imediato desce um nível; as Mãos Velozes só trocam a
 * padrão pela de movimento. Os dois não se somam.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Paramédico" e "Maestrias".
 */
export function calcularAcaoItem(
    { acao, maosVelozes, socorroImediato }: AcaoItemCalcularDto,
): TipoAcaoEnum {
    if (!socorroImediato && !(maosVelozes && acao === TipoAcaoEnum.PADRAO)) return acao;
    return ACAO_ABAIXO[acao] ?? acao;
}

/** As que o Enxerto não passa. */
const FORA_DO_ENXERTO: readonly CondicaoEnum[] = [
    CondicaoEnum.INCONSCIENTE, CondicaoEnum.MACHUCADO, CondicaoEnum.SOBRECARREGADO,
];

export function podePassarNoEnxerto(condicao: CondicaoEnum): boolean {
    return !FORA_DO_ENXERTO.includes(condicao);
}
