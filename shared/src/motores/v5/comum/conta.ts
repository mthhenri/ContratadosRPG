import type {
    BonusDto, ContaDto, ContaMontarDto, ModificadoresDto, NumeroAlvoDto, ParcelaDto,
} from "./conta.dtos";

/** Origem da parcela de um ajuste feito na mão. */
export const ORIGEM_AJUSTE = "Ajuste";
const ORIGEM_MINIMO = "Mínimo";

function ehDoAlvo(item: NumeroAlvoDto, alvo: NumeroAlvoDto): boolean {
    return item.numero === alvo.numero
        && item.atributo === alvo.atributo
        && item.tipoDano === alvo.tipoDano;
}

/** Soma os valores das parcelas. */
export function somarParcelas(parcelas: readonly ParcelaDto[]): number {
    return parcelas.reduce((total, parcela) => total + parcela.valor, 0);
}

/** Os bônus que caem num número da ficha. */
export function filtrarBonus(alvo: NumeroAlvoDto, dto: ModificadoresDto): readonly BonusDto[] {
    return (dto.bonus ?? []).filter((bonus) => ehDoAlvo(bonus, alvo) && bonus.valor !== 0);
}

/**
 * Monta um número da ficha: base da regra, bônus com dono e, por último, o ajuste na mão. Refaz a
 * conta inteira a cada chamada; por isso a ordem em que os bônus foram ganhos não muda o total.
 */
export function montarConta(dto: ContaMontarDto): ContaDto {
    const parcelas: ParcelaDto[] = [...dto.base];
    for (const { origem, valor } of filtrarBonus(dto.alvo, dto)) parcelas.push({ origem, valor });

    const falta = (dto.minimo ?? -Infinity) - somarParcelas(parcelas);
    if (falta > 0) parcelas.push({ origem: ORIGEM_MINIMO, valor: falta });

    const ajuste = (dto.ajustes ?? [])
        .filter((item) => ehDoAlvo(item, dto.alvo))
        .reduce((total, item) => total + item.diferenca, 0);
    if (ajuste !== 0) parcelas.push({ origem: ORIGEM_AJUSTE, valor: ajuste });

    return { total: somarParcelas(parcelas), parcelas };
}

/** Conta aberta de um valor que não é um número da ficha, como o preço e o peso de um item. */
export function montarContaLivre(parcelas: readonly ParcelaDto[]): ContaDto {
    return { total: somarParcelas(parcelas), parcelas };
}
