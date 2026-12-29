import type { AgenteFichaDto } from "../gravacao";
import { ConferidorCriacao, listarFaltas } from "./conferidor-criacao";
import type {
    AgenteCriacaoConferirDto, FaltasFichaDto, PendenciaCriacaoDto,
} from "./criacao.dtos";

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a ficha e a criação, para saber o que falta em cada passo. */
export function listarPendencias(
    { criacao, ficha }: AgenteCriacaoConferirDto,
): readonly PendenciaCriacaoDto[] {
    return new ConferidorCriacao(ficha, criacao).listarPendencias();
}

/** Repassa ao motor uma ficha pronta, para saber o que falta escolher nela. */
export function listarFaltasFicha(ficha: AgenteFichaDto): FaltasFichaDto {
    return listarFaltas(ficha);
}
