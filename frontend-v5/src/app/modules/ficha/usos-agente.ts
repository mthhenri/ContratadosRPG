import {
  HabilidadeEnum, MomentoHabilidadeEnum, type AtributoEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import {
  cabeNoAtaque, cabeNoTeste, type UsoHabilidadeDto,
} from "@contratados-rpg/shared/motores/v5/habilidades";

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

/** As de um passo de combinação que o agente ainda tem, já marcadas. */
export function marcarDoPasso(
  usaveis: readonly HabilidadeUsavel[], habilidades: readonly UsoHabilidadeDto[] = [],
  daMesa: readonly string[] = [],
): readonly UsoMarcado[] {
  return [
    ...habilidades.flatMap(({ escolha, habilidade, pontos }): readonly UsoMarcado[] => {
      const usavel = usaveis.find((candidata) => candidata.habilidade === habilidade);
      return usavel ? [{ usavel, ...(escolha && { escolha }), ...(pontos && { pontos }) }] : [];
    }),
    ...usaveis.filter(({ codigo }) => daMesa.includes(codigo)).map((usavel) => ({ usavel })),
  ];
}

/** As do livro entre as marcadas, no formato das contas. */
export function listarUsadas(usos: readonly UsoMarcado[]): readonly UsoHabilidadeDto[] {
  return usos.flatMap(({ escolha, pontos, usavel: { habilidade } }) =>
    (habilidade ? [{ habilidade, ...(escolha && { escolha }), ...(pontos && { pontos }) }] : []));
}

/** Se a habilidade entra num teste deste atributo. */
export function entraNoTeste(usavel: HabilidadeUsavel, atributo: AtributoEnum): boolean {
  return usavel.habilidade ? cabeNoTeste(usavel.habilidade, atributo)
    : usavel.foraDoLimite === true || usavel.momento === MomentoHabilidadeEnum.PREPARACAO;
}

/** O que do ataque decide quais habilidades cabem nele. */
export type AlvoDoUso = Parameters<typeof cabeNoAtaque>[1];

/** Emendar e o par viram um botão do próximo golpe, e não uma marca deste. */
export function podeNoGolpe(habilidade: HabilidadeEnum, alvo: AlvoDoUso): boolean {
  return habilidade !== HabilidadeEnum.EMENDAR && cabeNoAtaque(habilidade, alvo);
}

/** Entra antes do teste de um ataque. */
export function entraNoAtaque(usavel: HabilidadeUsavel, alvo: AlvoDoUso): boolean {
  const antes = usavel.momento === MomentoHabilidadeEnum.PREPARACAO
    || usavel.foraDoLimite === true || usavel.habilidade === HabilidadeEnum.ESFORCO_EXTRA;
  return antes && (!usavel.habilidade || podeNoGolpe(usavel.habilidade, alvo));
}

/** Entra antes do dano. */
export function entraNoDano(usavel: HabilidadeUsavel, alvo: AlvoDoUso): boolean {
  const antes = usavel.momento === MomentoHabilidadeEnum.INTENSIFICACAO
    || usavel.habilidade === HabilidadeEnum.MUSCULATURA_DE_IMPACTO;
  return antes && (!usavel.habilidade || podeNoGolpe(usavel.habilidade, alvo));
}
