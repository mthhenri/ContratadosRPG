import type {
  HabilidadeEnum, MaestriaEnum,
} from "@contratados-rpg/shared/motores/v5/enums";
import { HABILIDADES, type EfeitoAtivoDto } from "@contratados-rpg/shared/motores/v5/habilidades";
import { MAESTRIAS } from "@contratados-rpg/shared/motores/v5/maestrias";

/** O que o Extrair Potencial deixa escolher. */
export const OPCOES_POTENCIAL = [
  { valor: "TESTE", rotulo: "+1 dado nos testes de um atributo" },
  { valor: "DADO_DE_DANO", rotulo: "+1 dado de dano com uma arma" },
  { valor: "DESLOCAMENTO", rotulo: "+1 metro de deslocamento" },
  { valor: "RESISTENCIA", rotulo: "2 de resistência a dano" },
  { valor: "DEFESA", rotulo: "+1 de Defesa" },
  { valor: "GASTO", rotulo: "+2 no limite de gasto" },
] as const satisfies readonly {
  valor: NonNullable<EfeitoAtivoDto["potencial"]>["tipo"]; rotulo: string;
}[];

/** O nome da habilidade ou da Maestria que deu o efeito. */
export function nomearEfeito(efeito: EfeitoAtivoDto["efeito"]): string {
  return HABILIDADES[efeito as HabilidadeEnum]?.nome ?? MAESTRIAS[efeito as MaestriaEnum].nome;
}
