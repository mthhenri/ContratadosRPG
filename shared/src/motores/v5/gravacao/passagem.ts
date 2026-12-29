import { AplicadorFimCena } from "../cena/aplicador-fim-cena";
import type {
    DescansoMultiplicadoresCalcularDto, MultiplicadoresDescansoDto,
} from "../recuperacao";
import { AplicadorDescanso } from "../recuperacao/aplicador-descanso";
import type { AgenteFichaDto, MudancaDto } from "./gravacao.dtos";

/** Entrada de `descansar`. */
export interface DescansarDto {
    readonly ficha: Pick<AgenteFichaDto, "escolhas" | "estado" | "ajustes">;
    readonly descanso: DescansoMultiplicadoresCalcularDto;
    /** Itens Forjados em par que voltam a ser um só. Vale no descanso longo. */
    readonly separar?: readonly string[];
}

// As funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor a ficha, para saber o que o fim da cena muda. */
export function encerrarCena(
    ficha: Pick<AgenteFichaDto, "escolhas" | "estado">,
): readonly MudancaDto[] {
    return new AplicadorFimCena(ficha).listarMudancas();
}

/** Repassa ao motor um descanso, para saber quanto ele recupera. */
export function calcularGanhoDescanso(
    { ficha, descanso }: Pick<DescansarDto, "ficha" | "descanso">,
): MultiplicadoresDescansoDto {
    return new AplicadorDescanso(ficha, descanso).calcularGanho();
}

/** Repassa ao motor um descanso, para saber o que ele muda na ficha. */
export function descansar({ ficha, descanso, separar }: DescansarDto): readonly MudancaDto[] {
    return new AplicadorDescanso(ficha, descanso).listarMudancas(separar);
}
