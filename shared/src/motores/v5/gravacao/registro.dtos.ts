import type { AgenteDadosDto, MudancaDto } from "./gravacao.dtos";
import type { MomentoTurnoEnum } from "../enums";

/** A ficha como está no banco, com a revisão dela. Só entre a service e o repositório. */
export interface FichaAgenteInternoRecuperadaDto {
    readonly campanhaId: number | null;
    readonly nome: string;
    readonly cor: string | null;
    readonly dados: Partial<AgenteDadosDto>;
    readonly revisao: number;
    /** A ficha da 4.1.4 de onde ela veio. */
    readonly fichaOrigemId: number | null;
    readonly criadaEm: Date;
}

/** De onde uma cópia veio, com a campanha em que a original está agora. */
export interface FichaOrigemInternoRecuperadaDto {
    readonly fichaId: number;
    readonly campanhaId: number | null;
}

export interface FichaCopiasInternoListarDto {
    readonly usuarioId: number;
}

export interface FichaCopiaInternoResumoDto {
    readonly id: number;
    readonly fichaOrigemId: number;
    readonly criadaEm: Date;
}

/** O começo ou o fim do turno de um agente, pedido pelo combate (m15-05). */
export interface FichaAgenteTurnoPassarDto {
    readonly id: number;
    readonly momento: MomentoTurnoEnum;
    /** Um por turno do combate: voltar e avançar de novo não conta o tempo duas vezes. */
    readonly codigo: string;
}

/** O agente que sai do turno quando o combate começa ou acaba. */
export interface FichaAgenteTurnoLimparDto {
    readonly id: number;
}

export interface FichaAgenteInternoAlterarDto {
    readonly id: number;
    readonly nome: string;
    readonly cor: string | null;
    readonly dados: AgenteDadosDto;
    readonly revisao: number;
}

/** Uma linha nova do registro de mudanças. */
export interface FichaMudancaInternoCriarDto {
    readonly fichaId: number;
    readonly usuarioId: number;
    readonly codigo: string;
    readonly revisao: number;
    readonly revisaoBase: number;
    readonly revisaoRestaurada: number | null;
    readonly mudancas: readonly MudancaDto[];
    /** As mudanças que levam a ficha de volta ao ponto anterior. */
    readonly mudancasDesfazer: readonly MudancaDto[];
}

export interface FichaMudancaInternoRecuperarDto {
    readonly fichaId: number;
    readonly codigo: string;
}

/** As revisões depois de `depoisDe` e até `ate`, no máximo `limite`. */
export interface FichaMudancasInternoListarDto {
    readonly fichaId: number;
    readonly depoisDe: number;
    readonly ate: number;
    readonly limite: number;
}

export interface FichaMudancasDesfazerInternoListarDto {
    readonly fichaId: number;
    readonly depoisDe: number;
}

export interface FichaMudancasHistoricoInternoListarDto {
    readonly fichaId: number;
    readonly antesDe: number | null;
    readonly limite: number;
}

/** Uma linha do registro, com o nome de quem mudou. */
export interface FichaMudancaInternoResumoDto {
    readonly revisao: number;
    readonly revisaoBase: number;
    readonly revisaoRestaurada: number | null;
    readonly codigo: string;
    readonly autorId: number;
    readonly autorNome: string | null;
    readonly data: Date;
    readonly mudancas: readonly MudancaDto[];
}
