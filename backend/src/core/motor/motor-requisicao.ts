import { AsyncLocalStorage } from "node:async_hooks";
import { TipoMotorEnum } from "@contratados-rpg/shared/enums";

/** Cabeçalho em que o site informa de qual versão das regras ele é. */
export const CABECALHO_MOTOR = "X-Motor-Regras";

/** Versão do site que fez o pedido em execução; preenchida pelo `MotorRequisicaoMiddleware`. */
export const contextoMotor = new AsyncLocalStorage<TipoMotorEnum>();

/**
 * Versão das regras do site que fez o pedido. Sem cabeçalho é `V4`: o site da 4.1.4 já está no ar e não
 * o envia. O mesmo vale fora de um pedido HTTP, como no WebSocket, que só lê.
 */
export function recuperarMotorDaRequisicao(): TipoMotorEnum {
    return contextoMotor.getStore() ?? TipoMotorEnum.V4;
}
