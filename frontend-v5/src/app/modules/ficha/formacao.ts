import {
  ARQUETIPOS,
  ehExperimento,
  NOME_CLASSE,
} from "@contratados-rpg/shared/motores/v5/classes";
import { ArquetipoEnum, ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import type { SeletorOpcao } from "../../shared/ui/seletor/seletor.component";

export const OPCOES_CLASSE: readonly SeletorOpcao[] = Object.values(ClasseEnum)
  .map((classe) => ({ valor: classe, rotulo: NOME_CLASSE[classe] }));

/** Os arquétipos de uma classe; vazio nos Experimentos. */
export function listarArquetipos(classe: ClasseEnum): readonly SeletorOpcao[] {
  return Object.values(ArquetipoEnum)
    .filter((arquetipo) => ARQUETIPOS[arquetipo].classe === classe)
    .map((arquetipo) => ({ valor: arquetipo, rotulo: ARQUETIPOS[arquetipo].nome }));
}

/** "Combatente, Guerreiro" ou só "Experimento Bestial". */
export function nomearFormacao({ classe, arquetipo }: AgenteFormacaoDto): string {
  return arquetipo && !ehExperimento(classe)
    ? `${NOME_CLASSE[classe]}, ${ARQUETIPOS[arquetipo].nome}`
    : NOME_CLASSE[classe];
}

/** Uma classe com o arquétipo pedido ou, se ele não for dela, com o primeiro que ela tem. */
export function montarFormacao(classe: ClasseEnum, arquetipo?: string): AgenteFormacaoDto {
  const opcoes = listarArquetipos(classe);
  const escolhido = opcoes.find(({ valor }) => valor === arquetipo) ?? opcoes[0];
  return { classe, arquetipo: (escolhido?.valor as ArquetipoEnum | undefined) ?? null };
}
