import type { LimiteCreditoEnum, PatenteEnum } from "../enums";
import { CalculadorCarreira, type QuedaPatente } from "./calculador-carreira";
import type {
    PedidoApoioAvaliarDto, PedidoApoioDto, QuedaPatenteAvaliarDto, RecompensaCalcularDto,
    RecompensaDto,
} from "./carreira.dtos";

export { PEDIDOS_APOIO } from "./missao.dados";
export {
    calcularPrecoSuprimento, calcularValorEntrega, calcularVendaIrregular,
} from "./precos-missao";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor uma missão que acabou, para saber o que ela paga. */
export function calcularRecompensa({ patente, ...missao }: RecompensaCalcularDto): RecompensaDto {
    return new CalculadorCarreira(patente).calcularRecompensa(missao);
}

/** Repassa ao motor um pedido à Fundação. */
export function avaliarPedidoApoio({ patente, ...pedido }: PedidoApoioAvaliarDto): PedidoApoioDto {
    return new CalculadorCarreira(patente).avaliarPedido(pedido);
}

/** Repassa ao motor o Prestígio, para saber se o agente cai de patente. */
export function avaliarQuedaPatente(
    { chanceUsada, patente, prestigio }: QuedaPatenteAvaliarDto,
): QuedaPatente {
    return new CalculadorCarreira(patente).avaliarQueda(prestigio, chanceUsada);
}

/** Repassa ao motor a patente, para saber se ela cobre um gasto civil daquela faixa. */
export function cobreGastoCivil(patente: PatenteEnum, faixa: LimiteCreditoEnum): boolean {
    return new CalculadorCarreira(patente).cobreGasto(faixa);
}
