import { CicatrizEnum } from "@contratados-rpg/shared/motores/v5/enums";

interface TextoCicatriz {
  readonly nome: string;
  /** O que ela faz, como o livro diz. */
  readonly efeito: string;
}

export const CICATRIZES: Readonly<Record<CicatrizEnum, TextoCicatriz>> = {
  [CicatrizEnum.FOBIA]: {
    nome: "Fobia", efeito: "Diante do gatilho: −1 dado em todos os testes.",
  },
  [CicatrizEnum.LACO]: {
    nome: "Laço", efeito: "O Mestre pode trazê-lo à história uma vez por missão.",
  },
  [CicatrizEnum.HABITO]: {
    nome: "Hábito",
    efeito: "Se não for atendido na missão: −1 dado em Vontade até o próximo descanso.",
  },
};
