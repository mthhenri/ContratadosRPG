import { cobrarHabilidades } from "../combate/cobranca";
import type { AgenteEstadoDto, MudancaDto } from "./gravacao.dtos";

/** Uma habilidade que sai agora. */
export interface UsoCobrarDto {
    /** O código dela no livro ou, na inventada na mesa, o da ficha. */
    readonly codigo: string;
    readonly custo: number;
    /** Personalidade: gasta Energia e não conta no limite do turno. */
    readonly foraDoLimite?: boolean;
}

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor as habilidades usadas de uma vez, para saber o que elas gastam. */
export function cobrarUsos(
    { usos }: Pick<AgenteEstadoDto, "usos">, cobrados: readonly UsoCobrarDto[],
): readonly MudancaDto[] {
    return cobrarHabilidades(usos, cobrados);
}
