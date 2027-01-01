import { MomentoHabilidadeEnum } from "@contratados-rpg/shared/motores/v5/enums";
import { NOME_MOMENTO } from "@contratados-rpg/shared/motores/v5/habilidades";

const { PREPARACAO, INTENSIFICACAO, REFINAMENTO, REACAO, PASSIVA } = MomentoHabilidadeEnum;

/** Um tipo de habilidade. A sem marca do livro é a Livre. */
export interface TipoDeHabilidade {
  readonly momento: MomentoHabilidadeEnum | null;
  readonly nome: string;
  /** O que ele quer dizer, resumindo "Usando Habilidades". */
  readonly explicacao: string;
}

const EXPLICACOES: Readonly<Record<MomentoHabilidadeEnum, string>> = {
  [PREPARACAO]: "Você usa antes do teste ou do ataque, sem saber o que vai cair nos dados.",
  [INTENSIFICACAO]:
    "Você já viu o resultado do teste, mas ainda não rolou o efeito, que é o dano ou a cura.",
  [REFINAMENTO]: "Você usa no fim, depois de rolar o efeito, para mexer nos dados que caíram.",
  [REACAO]:
    "Você usa fora do seu turno, em resposta ao que acontece com você ou com o grupo.",
  [PASSIVA]:
    "Vale sempre, sem gastar Energia. Se a descrição disser, também pode ser usada como ação.",
};

export const TIPOS_DE_HABILIDADE: readonly TipoDeHabilidade[] = [
  {
    momento: null,
    nome: "Livre",
    explicacao: "Você usa no seu turno, sem gastar ação, a menos que a descrição diga outra coisa.",
  },
  ...Object.values(MomentoHabilidadeEnum).map((momento) => ({
    momento, nome: NOME_MOMENTO[momento], explicacao: EXPLICACOES[momento],
  })),
];

/** A ordem de um teste: os três momentos, com o que se rola entre eles. */
export const FASES_DO_TESTE: readonly (MomentoHabilidadeEnum | "teste" | "efeito")[] = [
  PREPARACAO, "teste", INTENSIFICACAO, "efeito", REFINAMENTO,
];
