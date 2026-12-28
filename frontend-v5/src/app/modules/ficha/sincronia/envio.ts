import {
  MAXIMO_MUDANCAS_POR_ENVIO,
  type MudancaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

/** Mudanças que seguem juntas. Uma vez tentado, o envio vai sempre igual, com o mesmo código. */
export interface Envio {
  readonly codigo: string;
  /** A revisão que a tela mostrava na primeira mudança dele. */
  readonly revisao: number;
  readonly mudancas: readonly MudancaDto[];
  readonly tentado: boolean;
}

/**
 * Junta mais uma mudança às de um envio, ou devolve `null` se ele está cheio. Duas somas no mesmo
 * número viram uma, mas só no mesmo sentido: com 5 de Vida, tirar 10 e pôr 3 dá 3, e não 0.
 */
export function juntarMudanca(
  mudancas: readonly MudancaDto[],
  nova: MudancaDto,
): readonly MudancaDto[] | null {
  const ultima = mudancas.at(-1);
  if (ultima && ultima.parte === nova.parte) {
    const anteriores = mudancas.slice(0, -1);
    if (ultima.tipo === "DEFINIR" && nova.tipo === "DEFINIR") return [...anteriores, nova];
    if (
      ultima.tipo === "SOMAR" && nova.tipo === "SOMAR"
      && ultima.id === nova.id && ultima.campo === nova.campo
      && Math.sign(ultima.diferenca) === Math.sign(nova.diferenca)
    ) {
      return [...anteriores, { ...nova, diferenca: ultima.diferenca + nova.diferenca }];
    }
  }
  return mudancas.length < MAXIMO_MUDANCAS_POR_ENVIO ? [...mudancas, nova] : null;
}
