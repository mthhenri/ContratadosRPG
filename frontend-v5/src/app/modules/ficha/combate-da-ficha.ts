import { InjectionToken, type Signal } from "@angular/core";
import type { CondicaoEnum } from "@contratados-rpg/shared/motores/v5/enums";

/** Uma janela da ficha que o combate manda abrir. */
export type PedidoAFicha =
  | { readonly fichaId: number; readonly janela: "GOLPE" | "INICIATIVA" }
  | { readonly fichaId: number; readonly janela: "CONDICAO"; readonly condicao: CondicaoEnum };

/** Onde uma ficha está no combate da campanha. */
export interface LugarNoCombate {
  /** Falta a Iniciativa dela. */
  readonly semIniciativa: boolean;
  readonly emAndamento: boolean;
  readonly ehAVez: boolean;
}

/** O combate da campanha, visto de dentro de uma ficha aberta nela. */
export interface CombateDaFicha {
  readonly pedido: Signal<PedidoAFicha | null>;
  /** Tira o pedido depois de ele ser atendido. */
  atender(): void;
  /** `null` quando a ficha não está em nenhum combate. */
  achar(fichaId: number): LugarNoCombate | null;
  dizerIniciativa(fichaId: number, total: number): void;
  passarVez(): void;
}

/** Só existe onde a ficha está dentro de uma campanha. */
export const COMBATE_DA_FICHA = new InjectionToken<CombateDaFicha>("COMBATE_DA_FICHA");
