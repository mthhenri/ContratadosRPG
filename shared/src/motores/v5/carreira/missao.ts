import { PatenteEnum, SigiloApoioEnum, TipoMissaoEnum } from "../enums";
import type {
    PedidoApoioAvaliarDto, PedidoApoioDto, RecompensaCalcularDto, RecompensaDto,
} from "./carreira.dtos";
import { obterOrdemPatente } from "./patentes";
import { obterPatente } from "./patentes.dados";

/**
 * Salário e Prestígio de uma missão. A Campanha paga 1 salário por dia pago. Na falha, o salário é
 * o mesmo e não há Prestígio.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Recompensas".
 */
export function calcularRecompensa(dto: RecompensaCalcularDto): RecompensaDto {
    const { salario } = obterPatente(dto.patente);
    const dias = dto.tipo === TipoMissaoEnum.DIRETA ? 1 : Math.max(0, dto.diasPagos ?? 0);
    return {
        salario: dias * salario,
        prestigio: dto.cumprida ? dias : 0,
    };
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Pedir Apoio à Fundação". */
export const PEDIDOS_APOIO: Readonly<Record<SigiloApoioEnum, {
    readonly taxa: number;
    readonly patenteMinima: PatenteEnum;
}>> = {
    [SigiloApoioEnum.PUBLICO]: { taxa: 100, patenteMinima: PatenteEnum.AGENTE },
    [SigiloApoioEnum.RESTRITO]: { taxa: 250, patenteMinima: PatenteEnum.OPERADOR },
    [SigiloApoioEnum.CONFIDENCIAL]: { taxa: 600, patenteMinima: PatenteEnum.EXPERIENTE },
    [SigiloApoioEnum.SECRETO]: { taxa: 1500, patenteMinima: PatenteEnum.FORCA_TAREFA },
    [SigiloApoioEnum.ULTRASSECRETO]: {
        taxa: 3000, patenteMinima: PatenteEnum.OPERACOES_ESPECIAIS,
    },
};

/**
 * Pedido à Fundação: o dinheiro paga primeiro, e o que faltar vira dívida, até 1 salário da
 * patente. O pedido que passaria disso é negado inteiro.
 */
export function avaliarPedidoApoio(dto: PedidoApoioAvaliarDto): PedidoApoioDto {
    const { taxa, patenteMinima } = PEDIDOS_APOIO[dto.sigilo];
    if (obterOrdemPatente(dto.patente) < obterOrdemPatente(patenteMinima)) {
        return { aceito: false, motivo: "PATENTE" };
    }
    const pago = Math.min(taxa, Math.max(0, dto.dinheiro));
    const divida = (dto.divida ?? 0) + taxa - pago;
    if (divida > (dto.divida ?? 0) && divida > obterPatente(dto.patente).salario) {
        return { aceito: false, motivo: "DIVIDA" };
    }
    return { aceito: true, pago, divida };
}

/** Suprimento: o item entregue no local. */
export function calcularPrecoSuprimento(preco: number): number {
    return preco * 2;
}

/** Quanto a Fundação paga ao recolher o que passa do limite da patente, no fim da missão. */
export function calcularValorEntrega(valorExcedente: number): number {
    return Math.floor(valorExcedente * 3 / 4);
}

/** Venda de um item que ficou acima do limite da patente. */
export function calcularVendaIrregular(preco: number): number {
    return Math.floor(preco / 4);
}
