import { criarCriacaoVazia, type AgenteCriacaoDto } from "@contratados-rpg/shared/motores/v5/criacao";
import { PassoCriacaoEnum } from "@contratados-rpg/shared/motores/v5/enums";
import {
  conferirFicha, criarFichaVazia, lerFicha, type AgenteFichaDto,
} from "@contratados-rpg/shared/motores/v5/gravacao";

import { chaveNavegador } from "../../core/navegador/chave-navegador";

/** Uma criação pela metade, como fica guardada no aparelho. */
export interface Rascunho {
  readonly passo: PassoCriacaoEnum;
  /** Os passos por onde a pessoa já passou. */
  readonly vistos: readonly PassoCriacaoEnum[];
  readonly criacao: AgenteCriacaoDto;
  readonly ficha: AgenteFichaDto;
}

/** O começo de uma criação. */
export function criarRascunho(): Rascunho {
  return {
    passo: PassoCriacaoEnum.COMECO,
    vistos: [PassoCriacaoEnum.COMECO],
    criacao: criarCriacaoVazia(),
    ficha: criarFichaVazia(""),
  };
}

/** Por pessoa: outra conta no mesmo navegador não abre o rascunho desta. */
function montarChave(usuarioId: number): string {
  return chaveNavegador(`rascunho-agente:${usuarioId}`);
}

/** O rascunho guardado. Um que não se lê, ou de um formato que não serve mais, não volta. */
export function lerRascunho(usuarioId: number): Rascunho | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(montarChave(usuarioId)) ?? "null") as
      Rascunho | null;
    if (!guardado) return null;
    const { criacao, passo, vistos } = guardado;
    const { nome, cor, ...dados } = guardado.ficha;
    const ficha = lerFicha(nome, cor, dados);
    // O nome é a última coisa que se cobra: sem ele, o rascunho ainda serve.
    if (conferirFicha({ ...ficha, nome: nome || "Agente" }) !== null) return null;
    return {
      ficha,
      vistos: vistos ?? [],
      passo: PassoCriacaoEnum[passo] ?? PassoCriacaoEnum.COMECO,
      criacao: { ...criarCriacaoVazia(), ...criacao },
    };
  } catch {
    return null;
  }
}

/** Com o navegador sem espaço ou sem permissão, a criação segue, só que sem rascunho. */
export function gravarRascunho(usuarioId: number, rascunho: Rascunho): void {
  try {
    localStorage.setItem(montarChave(usuarioId), JSON.stringify(rascunho));
  } catch {
    // Não há o que fazer aqui, e avisar a cada toque só atrapalha.
  }
}

export function apagarRascunho(usuarioId: number): void {
  localStorage.removeItem(montarChave(usuarioId));
}
