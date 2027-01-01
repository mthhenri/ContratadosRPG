import { ATRIBUTOS, converterAtributoEmDados } from "@contratados-rpg/shared/motores/v5/atributos";

import type { AmbienteMontador } from "../../shared/montador-rolagem/montador-teste";
import type { FichaAgenteStore } from "./ficha-agente.store";

/** Os números da ficha que o montador usa, com o que ela soma a cada teste. */
export function lerAmbienteMontador(store: FichaAgenteStore): AmbienteMontador | null {
  const [agente, ficha] = [store.agente(), store.ficha()];
  if (!agente || !ficha) return null;
  const ajustes = Object.fromEntries(ATRIBUTOS.map((atributo) => {
    const { dados, valor } = agente.testes[atributo];
    return [atributo, {
      dados: dados.total - converterAtributoEmDados(agente.atributos[atributo]),
      modificador: valor.total,
    }];
  }));
  return { atributos: agente.atributos, nivel: ficha.escolhas.nivel, ajustes };
}
