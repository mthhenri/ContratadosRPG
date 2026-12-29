import { AtualizadorFicha, type Atualizacao } from "./atualizador-ficha";

// O que já mudou no formato das fichas do Mestre, da mudança mais antiga para a mais nova. Uma
// atualização se escreve como em `atualizacoes-agente.ts`.
//
// O Bando guarda um NPC dentro dele: o que muda no NPC precisa entrar nas duas listas.
//
// Vazias: nenhum formato mudou desde a primeira ficha.
export const ATUALIZACOES_CRIATURA: readonly Atualizacao[] = [];
export const ATUALIZACOES_NPC: readonly Atualizacao[] = [];
export const ATUALIZACOES_BANDO: readonly Atualizacao[] = [];

export const ATUALIZADOR_CRIATURA = new AtualizadorFicha(ATUALIZACOES_CRIATURA);
export const ATUALIZADOR_NPC = new AtualizadorFicha(ATUALIZACOES_NPC);
export const ATUALIZADOR_BANDO = new AtualizadorFicha(ATUALIZACOES_BANDO);
