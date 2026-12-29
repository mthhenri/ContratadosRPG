import { AtualizadorFicha, type Atualizacao } from "./atualizador-ficha";

// O que já mudou no formato da ficha de agente, da mudança mais antiga para a mais nova.
//
// Quem tira ou renomeia um campo ou um código da ficha escreve aqui como uma ficha guardada passa
// para o formato novo. O teste do formato falha enquanto isso não for feito.
//
// Só entra uma troca que o autor do sistema disse ser a mesma coisa. O que saiu do jogo sem
// substituto vai para `perdidas`. A classe e o arquétipo sempre pedem um substituto, porque a ficha
// não tem conta sem eles.
//
// Vazia: nenhum formato mudou desde a primeira ficha da 5.0.0.
export const ATUALIZACOES_AGENTE: readonly Atualizacao[] = [];

export const ATUALIZADOR_AGENTE = new AtualizadorFicha(ATUALIZACOES_AGENTE);
