import { EXPLOSIVOS } from "../equipamento";
import { CalculadorExplosivo } from "./calculador-explosivo";
import type {
    CondicaoAtaqueDto, CondicoesExplosivoListarDto, ExplosivoCalculadoDto, ExplosivoCalcularDto,
} from "./dano.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o explosivo, para saber tudo o que ele faz. */
export function calcularExplosivo(
    { explosivo, lancador, parcelasDano }: ExplosivoCalcularDto,
): ExplosivoCalculadoDto {
    return new CalculadorExplosivo(explosivo, lancador).calcular(parcelasDano);
}

/** Repassa ao motor o explosivo, para saber as condições. Outro item não aplica nenhuma. */
export function listarCondicoesExplosivo(
    { dtIntelecto, explosivo }: CondicoesExplosivoListarDto,
): readonly CondicaoAtaqueDto[] {
    if (!(explosivo.item in EXPLOSIVOS)) return [];

    return new CalculadorExplosivo(explosivo).listarCondicoes(dtIntelecto);
}
