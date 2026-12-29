import type { Dom, FragmentoAgente, FragmentosAgente } from "./fragmento-agente";

// Os nomes antigos dos formatos. Cada um sai quando ninguém mais o usar.
export type DomDto = Dom;
export type FragmentoAgenteDto = FragmentoAgente;
export type FragmentosContextoDto = FragmentosAgente;

// Daqui para baixo, o que só as funções antigas recebem.

export type CustoFragmentosCalcularDto =
    Pick<FragmentosContextoDto, "fragmentos" | "itens" | "anomalia">;

export interface FragmentoCarregarDto extends CustoFragmentosCalcularDto {
    readonly novo: FragmentoAgenteDto;
    readonly nivel: number;
    readonly energiaSemFragmentos: number;
}
