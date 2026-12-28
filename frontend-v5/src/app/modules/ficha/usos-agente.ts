import type { HabilidadeEnum, MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { UsoHabilidadeDto } from "@contratados-rpg/shared/motores/v5/habilidades";

/** Uma habilidade que o agente pode gastar agora, do livro, da mesa ou da Personalidade. */
export interface HabilidadeUsavel {
  /** O código dela no livro ou, na que a mesa escreveu, o da ficha. */
  readonly codigo: string;
  readonly nome: string;
  /** Ausente na da mesa e na de Personalidade. */
  readonly habilidade?: HabilidadeEnum;
  readonly momento: MomentoHabilidadeEnum | null;
  /** Já com o Fora de Ritmo; `null` quando só se sabe na hora. */
  readonly custo: number | null;
  /** Personalidade: gasta Energia e não conta no limite do turno. */
  readonly foraDoLimite?: boolean;
}

/** Uma habilidade marcada para usar. */
export interface UsoMarcado extends Pick<UsoHabilidadeDto, "escolha" | "pontos"> {
  readonly usavel: HabilidadeUsavel;
}

/** As do livro entre as marcadas, no formato das contas. */
export function listarUsadas(usos: readonly UsoMarcado[]): readonly UsoHabilidadeDto[] {
  return usos.flatMap(({ escolha, pontos, usavel: { habilidade } }) =>
    (habilidade ? [{ habilidade, ...(escolha && { escolha }), ...(pontos && { pontos }) }] : []));
}
