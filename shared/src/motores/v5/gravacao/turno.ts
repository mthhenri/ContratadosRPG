import { AplicadorTurno, contarFinsTurno } from "../combate/aplicador-turno";
import type { AgenteFichaDto, AgenteItemAtivoDto, MudancaDto } from "./gravacao.dtos";

/** Entrada de tudo que passa o tempo na ficha. */
export interface TurnoPassarDto {
    readonly ficha: Pick<AgenteFichaDto, "escolhas" | "estado" | "ajustes">;
    /** Cria o código de uma condição nova. */
    readonly criarCodigo: () => string;
}

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor um item tomado, para saber o que muda quando o efeito dele acaba. */
export function encerrarItemTomado(
    ativo: AgenteItemAtivoDto, { ficha, criarCodigo }: TurnoPassarDto,
): readonly MudancaDto[] {
    return new AplicadorTurno(ficha, criarCodigo).encerrarTomado(ativo);
}

/** Repassa ao motor a ficha, para saber o que o começo do turno muda. */
export function comecarTurno({ ficha, criarCodigo }: TurnoPassarDto): readonly MudancaDto[] {
    return new AplicadorTurno(ficha, criarCodigo).comecar();
}

/** Repassa ao motor a ficha, para saber o que o fim do turno muda. */
export function terminarTurno({ ficha, criarCodigo }: TurnoPassarDto): readonly MudancaDto[] {
    return new AplicadorTurno(ficha, criarCodigo).terminar();
}

/** Repassa ao motor se o agente está no turno dele, para contar até o fim do próximo. */
export function contarAteFimDoProximoTurno(
    { emTurno }: Pick<AgenteFichaDto["estado"], "emTurno">,
): number {
    return contarFinsTurno(emTurno);
}
