import { DescansoEnum } from "@contratados-rpg/shared/motores/v5/enums";

/** Os três descansos e quanto duram, como na tabela do livro. */
export const TIPOS_DESCANSO = [
  {
    tipo: DescansoEnum.CURTO, nome: "Curto", dura: "30 min",
    explicacao: "Cerca de 30 minutos: 5 turnos sem interrupção.",
  },
  {
    tipo: DescansoEnum.MEDIO, nome: "Médio", dura: "2 a 4 h",
    explicacao: "2 a 4 horas, em lugar seguro.",
  },
  {
    tipo: DescansoEnum.LONGO, nome: "Longo", dura: "6 a 8 h",
    explicacao: "6 a 8 horas, uma noite de sono. Uma vez por dia.",
  },
];
