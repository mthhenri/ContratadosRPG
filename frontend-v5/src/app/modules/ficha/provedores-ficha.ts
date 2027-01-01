import type { Provider } from "@angular/core";

import { AmplificadoresAgente } from "./amplificadores-agente";
import { CombinacoesAgente } from "./combinacoes-agente";
import { ContasAbertasService } from "./componentes/conta-aberta/contas-abertas.service";
import { FichaAgenteStore } from "./ficha-agente.store";
import { FragmentosAgente } from "./fragmentos-agente";
import { HabilidadesAgente } from "./habilidades-agente";
import { InventarioAgente } from "./inventario-agente";
import { JogoAgente } from "./jogo-agente";
import { MarcasHabilidade } from "./marcas-habilidade";
import { RegistroRolagens } from "./registro-rolagens";

/** O que as partes de uma ficha aberta usam. Cada ficha na tela tem os seus. */
export const PROVEDORES_FICHA: readonly Provider[] = [
  AmplificadoresAgente, CombinacoesAgente, ContasAbertasService, FichaAgenteStore, FragmentosAgente,
  HabilidadesAgente, InventarioAgente, JogoAgente, MarcasHabilidade, RegistroRolagens,
];
