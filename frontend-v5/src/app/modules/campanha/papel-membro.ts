import { TipoCampanhaMembroPapelEnum } from "@contratados-rpg/shared/enums";

import type { IconeNome } from "../../shared/icone/icone.component";

interface PapelMostrado {
  readonly nome: string;
  readonly icone: IconeNome;
}

export const PAPEIS: Readonly<Record<TipoCampanhaMembroPapelEnum, PapelMostrado>> = {
  [TipoCampanhaMembroPapelEnum.MESTRE]: { nome: "Mestre", icone: "coroa" },
  [TipoCampanhaMembroPapelEnum.JOGADOR]: { nome: "Jogador", icone: "papel-jogador" },
  [TipoCampanhaMembroPapelEnum.ESPECTADOR]: { nome: "Espectador", icone: "fantasma" },
};
