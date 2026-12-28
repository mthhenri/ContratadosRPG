import type { TipoFichaEnum } from "../../enums";
import type { FichaCriaturaDadosDto } from "./ficha-criatura.dtos";
import type { FichaNpcDadosDto } from "./ficha-npc.dtos";
import type { FichaJogadorDadosDto } from "./ficha.dtos";

/** Entrada do resumo que todo motor de regras sabe montar (`Motor.resumirFicha`, m12-05). */
export interface FichaResumoMotorMontarDto {
    readonly tipo: TipoFichaEnum;
    readonly nome: string;
    readonly dados: FichaJogadorDadosDto | FichaCriaturaDadosDto | FichaNpcDadosDto;
}

/**
 * O que toda ficha informa, em qualquer versão das regras. Os máximos e a Defesa já trazem os bônus
 * de equipamento e porte, como a lista e o combate mostram.
 */
export interface FichaResumoMotorDto {
    readonly nome: string;
    /** `null` na criatura, que tem Nível de Ameaça no lugar. */
    readonly nivel: number | null;
    readonly vidaAtual: number;
    readonly vidaMaxima: number;
    /** `null` na criatura, que não tem Energia. */
    readonly energiaAtual: number | null;
    readonly energiaMaxima: number | null;
    /** `null` em agente Civil, que não tem Defesa. */
    readonly defesa: number | null;
}
