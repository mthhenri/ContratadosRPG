import { NumeroAgenteEnum, ReacaoEnum } from "../enums";

// O número da ficha que cada reação usa.
export const NUMERO_REACAO: Readonly<Record<ReacaoEnum, NumeroAgenteEnum>> = {
    [ReacaoEnum.ESQUIVAR]: NumeroAgenteEnum.ESQUIVAR,
    [ReacaoEnum.BLOQUEAR]: NumeroAgenteEnum.BLOQUEAR,
    [ReacaoEnum.RESISTIR]: NumeroAgenteEnum.RESISTIR,
};
