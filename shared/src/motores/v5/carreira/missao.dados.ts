import { PatenteEnum, SigiloApoioEnum } from "../enums";

// O que a Fundação cobra por um pedido, e a partir de que patente ela o atende.
export interface SigiloPedido {
    readonly taxa: number;
    readonly patenteMinima: PatenteEnum;
}

// Livro: "Pedir Apoio à Fundação".
export const PEDIDOS_APOIO: Readonly<Record<SigiloApoioEnum, SigiloPedido>> = {
    [SigiloApoioEnum.PUBLICO]: { taxa: 100, patenteMinima: PatenteEnum.AGENTE },
    [SigiloApoioEnum.RESTRITO]: { taxa: 250, patenteMinima: PatenteEnum.OPERADOR },
    [SigiloApoioEnum.CONFIDENCIAL]: { taxa: 600, patenteMinima: PatenteEnum.EXPERIENTE },
    [SigiloApoioEnum.SECRETO]: { taxa: 1500, patenteMinima: PatenteEnum.FORCA_TAREFA },
    [SigiloApoioEnum.ULTRASSECRETO]: {
        taxa: 3000, patenteMinima: PatenteEnum.OPERACOES_ESPECIAIS,
    },
};
