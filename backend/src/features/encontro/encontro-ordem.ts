import type {
    EncontroCombatenteResumoDto, EncontroLinhaDto, OrdemTurnoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import { EncontroStatusEnum, TipoFichaEnum, TipoMotorEnum } from "@contratados-rpg/shared/enums";
import { obterMotorDoRegistro } from "../../core/motor";

export function ehDaV5({ motor }: Pick<EncontroLinhaDto, "motor">): boolean {
    return motor === TipoMotorEnum.V5;
}

/** Quem já tem Iniciativa, na ordem que o motor dá. Empates seguem a ordem de entrada. */
export function ordenarPeloMotor(
    encontro: Pick<EncontroLinhaDto, "motor">,
    combatentes: readonly EncontroCombatenteResumoDto[],
): readonly OrdemTurnoDto[] {
    const { combate } = obterMotorDoRegistro(encontro);
    return combate.intercalarCadencia(combate.ordenarIniciativa(
        combatentes.flatMap((combatente) => (combatente.iniciativa === null ? [] : [{
            id: combatente.id,
            iniciativa: combatente.iniciativa,
            destreza: combatente.destreza,
            cadencia: combatente.cadencia,
            turnosPorRodada: combatente.turnosPorRodada,
            ehJogador: combatente.tipoFicha === TipoFichaEnum.JOGADOR,
        }])),
    ));
}

/**
 * A ordem de turnos. Na 5.0.0 ela fica gravada em `ordem` quando o combate começa (m15-05): a
 * Destreza que uma lesão tira no meio da rodada não muda de quem é a vez.
 */
export function calcularOrdemRodada(
    encontro: Pick<EncontroLinhaDto, "motor" | "status">,
    combatentes: readonly EncontroCombatenteResumoDto[],
): readonly OrdemTurnoDto[] {
    if (!ehDaV5(encontro) || encontro.status === EncontroStatusEnum.MONTAGEM) {
        return ordenarPeloMotor(encontro, combatentes);
    }
    return combatentes
        .filter(({ iniciativa }) => iniciativa !== null)
        .sort((primeiro, segundo) => primeiro.ordem - segundo.ordem)
        .map(({ id }) => ({ combatenteId: id, ocorrencia: 1 }));
}
