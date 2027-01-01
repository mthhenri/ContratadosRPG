import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import type { Type } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { AgenteCriacaoDto } from "@contratados-rpg/shared/motores/v5/criacao";

import { ContasAbertasService } from "../componentes/conta-aberta/contas-abertas.service";
import { FichaAgenteStore } from "../ficha-agente.store";
import { CombinacoesAgente } from "../combinacoes-agente";
import { HabilidadesAgente } from "../habilidades-agente";
import { InventarioAgente } from "../inventario-agente";
import { JogoAgente } from "../jogo-agente";
import { MarcasHabilidade } from "../marcas-habilidade";
import { RascunhoAgenteStore } from "../rascunho-agente.store";
import { montarTela } from "./ficha-de-teste";

/** Monta um passo da criação sobre um rascunho de verdade, que começa vazio. */
export function montarPasso<T>(passo: Type<T>, criacao: Partial<AgenteCriacaoDto> = {}) {
  localStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(), provideHttpClientTesting(),
      CombinacoesAgente, ContasAbertasService, HabilidadesAgente, InventarioAgente, JogoAgente, MarcasHabilidade, RascunhoAgenteStore,
      { provide: FichaAgenteStore, useExisting: RascunhoAgenteStore },
    ],
  });
  const store = TestBed.inject(RascunhoAgenteStore);
  store.mudarCriacao(criacao);
  return { store, api: TestBed.inject(HttpTestingController), ...montarTela(passo) };
}
