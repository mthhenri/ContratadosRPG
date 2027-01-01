import {
  ARQUETIPOS,
  ehExperimento,
  EXPERIMENTOS,
  NOME_CLASSE,
} from "@contratados-rpg/shared/motores/v5/classes";
import { ArquetipoEnum, ClasseEnum } from "@contratados-rpg/shared/motores/v5/enums";
import type { AgenteFormacaoDto } from "@contratados-rpg/shared/motores/v5/gravacao";

import type { SeletorOpcao } from "../../shared/ui/seletor/seletor.component";

/** A classe do contrato: no Experimento, aquela de que ele veio. */
export function classeDeContrato(classe: ClasseEnum): ClasseEnum {
  return (ehExperimento(classe) ? EXPERIMENTOS[classe]?.origem : undefined) ?? classe;
}

/** As classes de contrato. O Experimento não é uma delas: entra na lista de arquétipos. */
export const OPCOES_CLASSE: readonly SeletorOpcao[] = Object.values(ClasseEnum)
  .filter((classe) => !ehExperimento(classe))
  .map((classe) => ({ valor: classe, rotulo: NOME_CLASSE[classe] }));

/** Os arquétipos de uma classe e, por último, a subclasse dela, o Experimento. */
export function listarArquetipos(classe: ClasseEnum): readonly SeletorOpcao[] {
  const contrato = classeDeContrato(classe);
  return [
    ...Object.values(ArquetipoEnum)
      .filter((arquetipo) => ARQUETIPOS[arquetipo].classe === contrato)
      .map((arquetipo) => ({ valor: arquetipo, rotulo: ARQUETIPOS[arquetipo].nome })),
    ...Object.values(ClasseEnum)
      .filter((experimento) => EXPERIMENTOS[experimento]?.origem === contrato)
      .map((experimento) => ({ valor: experimento, rotulo: NOME_CLASSE[experimento] })),
  ];
}

/** Qual opção da lista de arquétipos a formação tem. */
export function arquetipoEscolhido({ classe, arquetipo }: AgenteFormacaoDto): string {
  return ehExperimento(classe) ? classe : arquetipo ?? "";
}

/** "Combatente, Guerreiro" ou "Combatente, Experimento Bestial". */
export function nomearFormacao({ classe, arquetipo }: AgenteFormacaoDto): string {
  if (ehExperimento(classe)) {
    return `${NOME_CLASSE[classeDeContrato(classe)]}, ${NOME_CLASSE[classe]}`;
  }
  return arquetipo ? `${NOME_CLASSE[classe]}, ${ARQUETIPOS[arquetipo].nome}` : NOME_CLASSE[classe];
}

/**
 * A classe de contrato com o arquétipo ou a subclasse pedida; se não for dela, com o primeiro
 * arquétipo que ela tem. O Experimento é gravado como classe, sem arquétipo.
 */
export function montarFormacao(classe: ClasseEnum, escolha?: string): AgenteFormacaoDto {
  const contrato = classeDeContrato(classe);
  const opcoes = listarArquetipos(contrato);
  const valor = (opcoes.find((opcao) => opcao.valor === escolha) ?? opcoes[0])?.valor;
  const experimento = Object.values(ClasseEnum).find((opcao) => opcao === valor);
  return experimento
    ? { classe: experimento, arquetipo: null }
    : { classe: contrato, arquetipo: (valor as ArquetipoEnum | undefined) ?? null };
}
