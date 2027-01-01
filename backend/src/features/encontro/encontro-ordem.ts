import type {
    EncontroCombatenteResumoDto,
    EncontroLinhaDto,
    OrdemTurnoDto,
} from "@contratados-rpg/shared/dtos/encontro";
import { EncontroStatusEnum, TipoFichaEnum, TipoMotorEnum } from "@contratados-rpg/shared/enums";
import type { MotorCombate } from "@contratados-rpg/shared/motores/motor";
import { obterMotorDoRegistro } from "../../core/motor";

type CombatenteOrdenavel = Parameters<MotorCombate["ordenarIniciativa"]>[0][number];

export function ehDaV5(encontro: Pick<EncontroLinhaDto, "motor">): boolean {
    const daV5 = encontro.motor === TipoMotorEnum.V5;

    return daV5;
}

/** Quem já tem Iniciativa, na ordem que o motor dá. Empates seguem a ordem de entrada. */
export function ordenarPeloMotor(
    encontro: Pick<EncontroLinhaDto, "motor">,
    combatentes: readonly EncontroCombatenteResumoDto[],
): readonly OrdemTurnoDto[] {
    // Só entra na ordem quem já tem Iniciativa.
    const { combate } = obterMotorDoRegistro(encontro);
    const ordenaveis: CombatenteOrdenavel[] = [];

    for (const combatente of combatentes) {
        if (combatente.iniciativa === null) {
            continue;
        }

        const ordenavel: CombatenteOrdenavel = {
            id: combatente.id,
            iniciativa: combatente.iniciativa,
            destreza: combatente.destreza,
            cadencia: combatente.cadencia,
            turnosPorRodada: combatente.turnosPorRodada,
            ehJogador: combatente.tipoFicha === TipoFichaEnum.JOGADOR,
        };

        ordenaveis.push(ordenavel);
    }

    // O motor ordena e depois intercala os turnos pela Cadência.
    const ordenados = combate.ordenarIniciativa(ordenaveis);
    const ordem = combate.intercalarCadencia(ordenados);

    return ordem;
}

function compararPosicao(primeiro: EncontroCombatenteResumoDto, segundo: EncontroCombatenteResumoDto): number {
    const diferenca = primeiro.ordem - segundo.ordem;

    return diferenca;
}

/**
 * A ordem de turnos. Na 5.0.0 ela fica gravada em `ordem` quando o combate começa (m15-05): a
 * Destreza que uma lesão tira no meio da rodada não muda de quem é a vez.
 */
export function calcularOrdemRodada(
    encontro: Pick<EncontroLinhaDto, "motor" | "status">,
    combatentes: readonly EncontroCombatenteResumoDto[],
): readonly OrdemTurnoDto[] {
    // Na 4.1.4, e na montagem da 5.0.0, a ordem é calculada na hora.
    if (!ehDaV5(encontro) || encontro.status === EncontroStatusEnum.MONTAGEM) {
        const ordemDoMotor = ordenarPeloMotor(encontro, combatentes);

        return ordemDoMotor;
    }

    // Com o combate em andamento, vale a posição gravada.
    const comIniciativa: EncontroCombatenteResumoDto[] = [];

    for (const combatente of combatentes) {
        if (combatente.iniciativa !== null) {
            comIniciativa.push(combatente);
        }
    }

    comIniciativa.sort(compararPosicao);

    // Um turno por combatente.
    const ordem: OrdemTurnoDto[] = [];

    for (const combatente of comIniciativa) {
        const turno: OrdemTurnoDto = {
            combatenteId: combatente.id,
            ocorrencia: 1,
        };

        ordem.push(turno);
    }

    return ordem;
}
