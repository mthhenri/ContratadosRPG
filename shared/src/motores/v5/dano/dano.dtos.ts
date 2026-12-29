import type { ParcelaFormulaDto } from "../comum";
import type { DanoAtaque, DanoTipado } from "./golpe";
import type { AtaqueArma, PerfilArma } from "./leitor-arma";

// Os nomes antigos dos formatos. Cada um sai quando ninguém mais o usar.

export type DanoAtaqueDto = DanoAtaque;
export type DanoTipadoDto = DanoTipado;
export type PerfilArmaDto = PerfilArma;

// As entradas das funções antigas.

export interface AtaqueMontarDto extends AtaqueArma {
    // Dano que vem de fora do item, como o Peso do Corpo.
    readonly parcelasDano?: readonly ParcelaFormulaDto[];
}
