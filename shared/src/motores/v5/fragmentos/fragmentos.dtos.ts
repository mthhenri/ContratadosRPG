import type { AtaqueFragmentos, SituacaoDom } from "./calculador-doms";
import type { CustoFragmentos } from "./calculador-fragmentos";
import type { Dom, FragmentoAgente, FragmentosAgente } from "./fragmento-agente";
import type { DanoFragmento, DomAtivo, NumerosDom } from "./leitor-dom";

// Os nomes antigos dos formatos. Cada um sai quando ninguém mais o usar.
export type CustoFragmentosDto = CustoFragmentos;
export type DanoFragmentoDto = DanoFragmento;
export type DomAtivoDto = DomAtivo;
export type DomDto = Dom;
export type DomNumerosDto = NumerosDom;
export type FragmentoAgenteDto = FragmentoAgente;
export type FragmentosContextoDto = FragmentosAgente;
export type SituacaoDomDto = SituacaoDom;

// Daqui para baixo, o que só as funções antigas recebem.

export interface BonusFragmentosListarDto extends FragmentosContextoDto {
    // O gatilho do Sustento Mental já aconteceu nesta cena.
    readonly sustentoMentalAtivo?: boolean;
}

export interface DanoFragmentosListarDto extends FragmentosContextoDto, AtaqueFragmentos {}

export type CustoFragmentosCalcularDto =
    Pick<FragmentosContextoDto, "fragmentos" | "itens" | "anomalia">;

export interface FragmentoCarregarDto extends CustoFragmentosCalcularDto {
    readonly novo: FragmentoAgenteDto;
    readonly nivel: number;
    readonly energiaSemFragmentos: number;
}
