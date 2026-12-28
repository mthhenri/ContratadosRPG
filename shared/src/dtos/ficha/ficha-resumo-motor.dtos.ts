import type { ArquetipoEnum, ClasseEnum, TipoFichaEnum } from "../../enums";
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
 * O agente como as listas e o combate o mostram, já com a conta inteira feita pelo motor
 * (`Motor.resumirAgenteEmJogo`, m13-03).
 */
export interface AgenteEmJogoMotorDto {
    readonly nivel: number;
    readonly vidaAtual: number;
    readonly vidaMaxima: number;
    readonly energiaAtual: number;
    readonly energiaMaxima: number;
    readonly defesa: number;
    readonly esquiva: number;
    readonly bloqueio: number;
    readonly destreza: number;
    /** Dados de Iniciativa além dos da Destreza. */
    readonly dadoExtraIniciativa: number;
    /** Valor fixo somado ao resultado da Iniciativa. */
    readonly iniciativaBonus: number;
    readonly morrendo: boolean;
    readonly machucado: boolean;
    readonly inconsciente: boolean;
    readonly sobrecarregado: boolean;
    /** O que as listas mostram e não é conta. */
    readonly classe: ClasseEnum;
    readonly arquetipo: ArquetipoEnum | null;
    readonly prestigio: number;
    readonly personalidade: string | null;
    readonly origemNome: string | null;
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
