import type { AgenteFichaDto } from "../gravacao";
import type {
    Criacao, CriacaoCalculada, MembroEsquadrao, PontosGastos,
} from "./calculador-criacao";
import type { FaltasFicha, PendenciaCriacao } from "./conferidor-criacao";

// Os nomes antigos dos formatos da criação. Cada um sai quando ninguém mais o usar.
export type MembroEsquadraoDto = MembroEsquadrao;
export type AgenteCriacaoDto = Criacao;
export type PontosGastosDto = PontosGastos;
export type AgenteCriacaoCalculadaDto = CriacaoCalculada;
export type FaltasFichaDto = FaltasFicha;
export type PendenciaCriacaoDto = PendenciaCriacao;

// Entrada de `aplicarCriacao`.
export interface AgenteCriacaoAplicarDto {
    readonly ficha: AgenteFichaDto;
    readonly antes: Criacao;
    readonly depois: Criacao;
}

// Entrada de `listarPendencias`.
export interface AgenteCriacaoConferirDto {
    readonly ficha: AgenteFichaDto;
    readonly criacao: Criacao;
}
