import type { ParcelaFormulaDto } from "../comum";
import type { TurnoCondicao } from "./condicoes";
import type { DanoAtaque, DanoTipado, TrocaTipo } from "./golpe";
import type { AtaqueArma, PerfilArma } from "./leitor-arma";
import type { EfeitoMunicao } from "./municao";

// Os nomes antigos dos formatos. Cada um sai quando ninguém mais o usar.

export type CondicaoDanoCalcularDto = TurnoCondicao;
export type DanoAtaqueDto = DanoAtaque;
export type DanoTipadoDto = DanoTipado;
export type EfeitoMunicaoDto = EfeitoMunicao;
export type PerfilArmaDto = PerfilArma;
export type TrocaTipoDto = TrocaTipo;

// As entradas das funções antigas.

export interface AtaqueMontarDto extends AtaqueArma {
    // Dano que vem de fora do item, como o Peso do Corpo.
    readonly parcelasDano?: readonly ParcelaFormulaDto[];
}
