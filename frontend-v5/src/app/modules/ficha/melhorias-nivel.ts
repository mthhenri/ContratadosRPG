import { MelhoriaNivelEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { COMPOSICOES } from "@contratados-rpg/shared/motores/v5/habilidades";

import type { SeletorOpcao } from "../../shared/ui/seletor/seletor.component";

/** O que não veio de um Nível: a mesa deu, ou passa da conta. */
export const SEM_NIVEL = "SEM_NIVEL";

interface TextoMelhoria {
  readonly nome: string;
  /** O que cabe nela, já com as trocas. */
  readonly cabe: string;
}

/** A melhoria de um Nível nas palavras do livro. O Experimento tem subclasse, e não arquétipo. */
export function descreverMelhoria(
  melhoria: MelhoriaNivelEnum, ehExperimento: boolean,
): TextoMelhoria {
  const propria = ehExperimento ? "classe ou subclasse" : "classe ou arquétipo";
  switch (melhoria) {
    case MelhoriaNivelEnum.INICIAL:
      return {
        nome: "Habilidades iniciais",
        cabe: `2 de ${propria}, 4 gerais, ou 1 de ${propria} e 2 gerais.`,
      };
    case MelhoriaNivelEnum.CLASSE_OU_ARQUETIPO:
      return {
        nome: ehExperimento ? "Classe ou subclasse" : "Classe ou arquétipo",
        cabe: `1 de ${propria}, ou 2 gerais.`,
      };
    case MelhoriaNivelEnum.GERAL: return { nome: "Geral", cabe: "1 geral." };
    case MelhoriaNivelEnum.OUTRA_CLASSE_OU_ARQUETIPO:
      return {
        nome: "Outra classe ou outro arquétipo",
        cabe: "1 de outra classe, ou de um arquétipo da sua classe que não é o seu.",
      };
    case MelhoriaNivelEnum.FORTIFICACAO:
      return {
        nome: "Fortificação da Personalidade",
        cabe: `Pode ser trocada por 1 de ${propria}, ou 2 gerais.`,
      };
    default: throw new RangeError(`Melhoria desconhecida: ${String(melhoria)}`);
  }
}

const plural = (total: number, um: string, varios: string) => `${total} ${total === 1 ? um : varios}`;

/** A regra inteira de um Nível em uma frase, com o que ele aceita escolher. */
export function escreverEscolha(melhoria: MelhoriaNivelEnum, ehExperimento: boolean): string {
  const propria = ehExperimento ? "classe ou subclasse" : "classe ou arquétipo";
  const opcoes = COMPOSICOES[melhoria].map((opcao) => [
    opcao.PROPRIA && `${plural(opcao.PROPRIA, "habilidade", "habilidades")} de ${propria}`,
    opcao.GERAL && plural(opcao.GERAL, "habilidade geral", "habilidades gerais"),
    opcao.OUTRA && `${plural(opcao.OUTRA, "habilidade", "habilidades")} de outra classe ou arquétipo`,
  ].filter(Boolean).join(" e ")).filter(Boolean);
  return `Escolha ${opcoes.join(", ou ")}.`;
}

/** Os Níveis de um agente num seletor, e o que fica fora deles. */
export function listarOpcoesNivel(nivel: number): readonly SeletorOpcao[] {
  return [
    ...Array.from({ length: nivel + 1 }, (_, indice) => ({
      valor: String(indice), rotulo: `Nível ${indice}`,
    })),
    { valor: SEM_NIVEL, rotulo: "Fora dos Níveis" },
  ];
}

export function lerNivel(valor: string): number | null {
  return valor === SEM_NIVEL ? null : Number(valor);
}

export function escreverNivel(nivel: number | null | undefined): string {
  return nivel === null || nivel === undefined ? SEM_NIVEL : String(nivel);
}
