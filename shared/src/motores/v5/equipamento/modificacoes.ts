import type { ContaDto } from "../comum";
import type { ItemEnum } from "../enums";
import { CalculadorPreco, type ItemPreco } from "./calculador-preco";
import type {
    ItemValidarDto, ModificacoesItemDto, TrocaModificacoesCalcularDto, TrocaModificacoesDto,
} from "./equipamento.dtos";
import { LeitorModificacoes } from "./leitor-modificacoes";
import type { ModificacoesCategoria } from "./modificacoes.dados";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o item, para saber quais modificações ele aceita agora. */
export function listarModificacoesAceitas(
    item: ItemEnum, modificacoes: ModificacoesItemDto = {},
): ModificacoesCategoria {
    return new LeitorModificacoes({ item, modificacoes }).aceitas;
}

/** Repassa ao motor o item e a patente, para saber o que não fecha nas modificações. */
export function validarItem({ item, patente }: ItemValidarDto): readonly string[] {
    return new LeitorModificacoes(item).listarProblemas(patente);
}

/** Repassa ao motor o item, para saber o preço de uma unidade. */
export function calcularPrecoItem(item: ItemPreco): ContaDto {
    return new CalculadorPreco(item).calcularPreco();
}

/** Repassa ao motor as modificações novas, para saber o que muda no preço. */
export function calcularTrocaModificacoes(
    { item, modificacoes }: TrocaModificacoesCalcularDto,
): TrocaModificacoesDto {
    return new CalculadorPreco(item).calcularTroca(modificacoes);
}
