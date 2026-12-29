import type { ParcelaFormulaDto } from "../comum";
import type { ItemAgenteDto } from "../equipamento";
import type { TesteItem } from "./calculador-ataque";
import type { ExplosivoCalculado } from "./calculador-explosivo";
import type { CondicaoAtaque, TurnoCondicao } from "./condicoes";
import type { DanoAtaque, DanoTipado, TrocaTipo } from "./golpe";
import type { AtaqueArma, PerfilArma } from "./leitor-arma";
import type { EfeitoMunicao } from "./municao";

// Os nomes antigos dos formatos. Cada um sai quando ninguém mais o usar.

export type BonusTesteAtaqueDto = TesteItem;
export type CondicaoAtaqueDto = CondicaoAtaque;
export type CondicaoDanoCalcularDto = TurnoCondicao;
export type DanoAtaqueDto = DanoAtaque;
export type DanoTipadoDto = DanoTipado;
export type EfeitoMunicaoDto = EfeitoMunicao;
export type ExplosivoCalculadoDto = ExplosivoCalculado;
export type PerfilArmaDto = PerfilArma;
export type TrocaTipoDto = TrocaTipo;

// As entradas das funções antigas.

export interface AtaqueMontarDto extends AtaqueArma {
    // Dano que vem de fora do item, como o Peso do Corpo.
    readonly parcelasDano?: readonly ParcelaFormulaDto[];
}

export interface CondicoesAtaqueListarDto {
    readonly ataque: AtaqueMontarDto;
    readonly dtIntelecto: number;

    // Dilacerar: a DT de Força no Sangramento corpo a corpo.
    readonly dtForcaSangramento?: number;
}

export interface CondicoesExplosivoListarDto {
    readonly explosivo: ItemAgenteDto;
    readonly dtIntelecto: number;
}

export interface ExplosivoCalcularDto {
    readonly explosivo: ItemAgenteDto;

    // Bazuca que dispara o Míssil.
    readonly lancador?: ItemAgenteDto;

    // Dano que vem de fora do item, como o Reforço.
    readonly parcelasDano?: readonly ParcelaFormulaDto[];
}
