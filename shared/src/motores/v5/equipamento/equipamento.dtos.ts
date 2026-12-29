import type { PatenteEnum } from "../enums";
import type { CondicaoFabrica, TipoDanoCompleto } from "./armas.dados";
import type { Equipamento } from "./calculador-equipamento";
import type { Carga } from "./calculador-inventario";
import type { ItemPreco, TrocaModificacoes } from "./calculador-preco";
import type { EquipamentoConferido } from "./conferidor-equipamento";
import type { ItemAgente, Modificacoes } from "./item-agente";

// Os nomes antigos dos formatos dos motores. Saem quando ninguém mais os usar.
export type ItemAgenteDto = ItemAgente;
export type ModificacoesItemDto = Modificacoes;
export type TipoDanoCompletoDto = TipoDanoCompleto;
export type CondicaoFabricaDto = CondicaoFabrica;
export type TrocaModificacoesDto = TrocaModificacoes;
export type BonusEquipamentoListarDto = Equipamento;
export type ItensEmUsoValidarDto = EquipamentoConferido;
export type PesoCarregadoCalcularDto = Carga;

/** Entrada de `validarItem`. */
export interface ItemValidarDto {
    readonly item: ItemAgente;
    readonly patente: PatenteEnum;
}

/** Entrada de `calcularPesoItem`. */
export interface PesoItemCalcularDto {
    readonly item: ItemAgente;
    /** Todos os itens do agente: as mochilas em uso podem cortar o peso deste. */
    readonly itens: readonly ItemAgente[];
    /** Habilidade Paiol: os explosivos pesam metade. */
    readonly paiol?: boolean;
}

/** Entrada de `calcularTrocaModificacoes`. */
export interface TrocaModificacoesCalcularDto {
    readonly item: ItemPreco;
    /** Como o item vai ficar. */
    readonly modificacoes: Modificacoes;
}
