import type { AlvoDano, CondicaoAtaque, ValorContraDano } from "../criatura";
import {
    AlcanceEnum, ArmaNpcEnum, CadenciaEnum, CategoriaNpcEnum, CondicaoEnum, JeitoCacaEnum,
    SubtipoDanoEnum, TenacidadeEnum,
} from "../enums";
import { ATUALIZADOR_BANDO, ATUALIZADOR_CRIATURA, ATUALIZADOR_NPC } from "./atualizacoes-ameacas";
import { PRIMEIRO_FORMATO, type AtualizadorFicha } from "./atualizador-ficha";
import {
    booleano, decimal, inteiro, lista, objeto, opcional, ouNulo, umDe,
} from "./conferencia";
import type {
    AtaqueCriaturaGuardado, AtaqueNpcGuardado, FichaBando, FichaCriatura, FichaNpc, NpcMontado,
} from "./fichas-ameacas";
import { CODIGO, DADO, PARA_RESOLVER, PONTOS_ATRIBUTOS, TIPO_DANO } from "./formato-comum";

// O formato das fichas do Mestre. Os limites só impedem uma ficha sem fim: o que passa do Guia,
// como o Nível 21, é aviso, e quem o dá são as regras.

const NIVEL = inteiro(0, 99);
const VIDA = inteiro(0, 9999999);
const MAXIMO_ATAQUES = 60;
const MAXIMO_ALVOS = 60;

const CAMPOS_ALVO_DANO = {
    tipo: TIPO_DANO,
    subtipo: opcional(umDe(Object.values(SubtipoDanoEnum))),
};

const VALORES_DANO = lista(objeto<ValorContraDano>({
    ...CAMPOS_ALVO_DANO, valor: inteiro(0, 999),
}), MAXIMO_ALVOS);

const CONDICAO_ATAQUE = objeto<CondicaoAtaque>({
    condicao: umDe(Object.values(CondicaoEnum)),
    dado: opcional(DADO),
});

const ATAQUE_CRIATURA = objeto<AtaqueCriaturaGuardado>({
    id: CODIGO,
    bases: inteiro(1, 99),
    dados: lista(DADO, 10),
    condicao: opcional(CONDICAO_ATAQUE),
    mental: opcional(booleano),
    area: opcional(umDe(Object.values(AlcanceEnum))),
});

const ATAQUE_NPC = objeto<AtaqueNpcGuardado>({
    id: CODIGO,
    arma: umDe(Object.values(ArmaNpcEnum)),
    condicao: opcional(CONDICAO_ATAQUE),
    emArea: opcional(booleano),
});

const CAMPOS_NPC = {
    categoria: umDe(Object.values(CategoriaNpcEnum)),
    nivel: NIVEL,
    ataques: lista(ATAQUE_NPC, MAXIMO_ATAQUES),
};

export const FICHA_CRIATURA = objeto<FichaCriatura>({
    formato: criarNumeroFormato(ATUALIZADOR_CRIATURA),
    nivel: NIVEL,
    efetivo: inteiro(0, 99),
    atributos: PONTOS_ATRIBUTOS,
    tenacidade: umDe(Object.values(TenacidadeEnum)),
    multiplicador: opcional(decimal(0, 999)),
    resistenciaDano: inteiro(0, 999),
    resistencias: VALORES_DANO,
    imunidades: lista(objeto<AlvoDano>(CAMPOS_ALVO_DANO), MAXIMO_ALVOS),
    fraquezas: VALORES_DANO,
    cadencia: umDe(Object.values(CadenciaEnum)),
    ataques: lista(ATAQUE_CRIATURA, MAXIMO_ATAQUES),
    deslocamento: decimal(0, 999),
    jeito: ouNulo(umDe(Object.values(JeitoCacaEnum))),
    fases: inteiro(1, 20),
    vidaAtual: VIDA,
    paraResolver: PARA_RESOLVER,
});

export const FICHA_NPC = objeto<FichaNpc>({
    formato: criarNumeroFormato(ATUALIZADOR_NPC),
    ...CAMPOS_NPC,
    vidaAtual: VIDA,
    paraResolver: PARA_RESOLVER,
});

export const FICHA_BANDO = objeto<FichaBando>({
    formato: criarNumeroFormato(ATUALIZADOR_BANDO),
    membros: inteiro(1, 999),
    membro: objeto<NpcMontado>(CAMPOS_NPC),
    vidaAtual: VIDA,
    paraResolver: PARA_RESOLVER,
});

function criarNumeroFormato(atualizador: AtualizadorFicha) {
    return inteiro(PRIMEIRO_FORMATO, atualizador.formato);
}
