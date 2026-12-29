import type { AgenteFichaDto as FichaAgente } from "../gravacao/gravacao.dtos";
import { ATUALIZADOR_AGENTE } from "./atualizacoes-agente";
import { ATUALIZADOR_BANDO, ATUALIZADOR_CRIATURA, ATUALIZADOR_NPC } from "./atualizacoes-ameacas";
import { conferirFichaBando, conferirFichaCriatura, conferirFichaNpc } from "./conferidor-ameacas";
import { ConferidorRegras } from "./conferidor-regras";
import { completarFicha } from "./ficha-vazia";
import {
    completarBando, completarCriatura, completarNpc,
    type FichaBando, type FichaCriatura, type FichaNpc,
} from "./fichas-ameacas";
import { FICHA_BANDO, FICHA_CRIATURA, FICHA_NPC } from "./formato-ameacas";
import { FICHA } from "./formato-ficha";
import type { PadraoFicha } from "./preparador-ficha";

// O que o preparador precisa saber de cada tipo de ficha, como em
// `new PreparadorFicha(PADRAO_AGENTE)`.

export const PADRAO_AGENTE: PadraoFicha<FichaAgente> = {
    atualizador: ATUALIZADOR_AGENTE,
    formato: FICHA,
    completar: completarFicha,
    listarFalhas: (ficha) => new ConferidorRegras(ficha).listarFalhas(),
};

export const PADRAO_CRIATURA: PadraoFicha<FichaCriatura> = {
    atualizador: ATUALIZADOR_CRIATURA,
    formato: FICHA_CRIATURA,
    completar: completarCriatura,
    listarFalhas: conferirFichaCriatura,
};

export const PADRAO_NPC: PadraoFicha<FichaNpc> = {
    atualizador: ATUALIZADOR_NPC,
    formato: FICHA_NPC,
    completar: completarNpc,
    listarFalhas: conferirFichaNpc,
};

export const PADRAO_BANDO: PadraoFicha<FichaBando> = {
    atualizador: ATUALIZADOR_BANDO,
    formato: FICHA_BANDO,
    completar: completarBando,
    listarFalhas: conferirFichaBando,
};
