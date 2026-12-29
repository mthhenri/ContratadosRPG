import { repetirAtributo } from "../atributos";
import type {
    Atacante, AtaqueCriatura, Criatura, ProtecaoCriatura,
} from "../criatura";
import {
    CadenciaEnum, CategoriaNpcEnum, TenacidadeEnum, type ArmaNpcEnum, type JeitoCacaEnum,
} from "../enums";
import type { Npc, OpcoesAtaqueNpc } from "../npc";
import { ATUALIZADOR_BANDO, ATUALIZADOR_CRIATURA, ATUALIZADOR_NPC } from "./atualizacoes-ameacas";
import {
    PRIMEIRO_FORMATO, type EscolhaPerdida, type FichaAntiga,
} from "./atualizador-ficha";
import { completarParte } from "./ficha-vazia";

// As fichas do Mestre como são guardadas: criatura, NPC e Bando. Elas só têm o que os motores usam.
// O nome, a imagem, os textos e as habilidades escritas entram quando as telas delas existirem.
//
// Cada ficha traz os campos que os motores pedem, e por isso vai direto para eles, como em
// `new CalculadorCriatura(ficha)`.

// O que toda ficha do Mestre tem.
interface FichaMestre {
    // O formato em que ela foi guardada.
    readonly formato: number;

    readonly vidaAtual: number;

    // O que saiu do jogo sem substituto. Não entra em conta nenhuma.
    readonly paraResolver: readonly EscolhaPerdida[];
}

// Um ataque da criatura, guardado.
export interface AtaqueCriaturaGuardado extends AtaqueCriatura {
    readonly id: string;
}

export interface FichaCriatura extends FichaMestre, Criatura, Atacante, ProtecaoCriatura {
    // Vale contra qualquer dano.
    readonly resistenciaDano: number;

    readonly imunidades: NonNullable<ProtecaoCriatura["imunidades"]>;
    readonly ataques: readonly AtaqueCriaturaGuardado[];

    // O terrestre, em metros.
    readonly deslocamento: number;

    // Vazio na que não persegue ninguém.
    readonly jeito: JeitoCacaEnum | null;

    // Em quantas fases a Vida se divide. Quase sempre é 1.
    readonly fases: number;
}

// Um ataque do NPC, guardado. O dano sai da arma e do Nível.
export interface AtaqueNpcGuardado extends OpcoesAtaqueNpc {
    readonly id: string;
    readonly arma: ArmaNpcEnum;
}

// O NPC sem o que muda na luta. É também o que se repete num Bando.
export interface NpcMontado extends Npc {
    readonly ataques: readonly AtaqueNpcGuardado[];
}

export interface FichaNpc extends FichaMestre, NpcMontado {}

export interface FichaBando extends FichaMestre {
    readonly membros: number;
    readonly membro: NpcMontado;
}

export function criarCriaturaVazia(): FichaCriatura {
    return {
        formato: ATUALIZADOR_CRIATURA.formato,
        nivel: 0,
        efetivo: 1,
        atributos: repetirAtributo(0),
        tenacidade: TenacidadeEnum.PADRAO,
        resistenciaDano: 0,
        resistencias: [],
        imunidades: [],
        fraquezas: [],
        cadencia: CadenciaEnum.SINGULAR,
        ataques: [],
        deslocamento: 0,
        jeito: null,
        fases: 1,
        vidaAtual: 0,
        paraResolver: [],
    };
}

export function criarNpcVazio(): FichaNpc {
    return {
        formato: ATUALIZADOR_NPC.formato, ...criarMembroVazio(), vidaAtual: 0, paraResolver: [],
    };
}

export function criarBandoVazio(): FichaBando {
    return {
        formato: ATUALIZADOR_BANDO.formato,
        membros: 1,
        membro: criarMembroVazio(),
        vidaAtual: 0,
        paraResolver: [],
    };
}

/** Põe o valor vazio no que faltou na ficha de uma criatura. */
export function completarCriatura(ficha: FichaAntiga): FichaAntiga {
    return completarFichaMestre(criarCriaturaVazia(), ficha);
}

/** Põe o valor vazio no que faltou na ficha de um NPC. */
export function completarNpc(ficha: FichaAntiga): FichaAntiga {
    return completarFichaMestre(criarNpcVazio(), ficha);
}

/** Põe o valor vazio no que faltou na ficha de um Bando e na de quem se repete nele. */
export function completarBando(ficha: FichaAntiga): FichaAntiga {
    const { membro } = ficha;

    return {
        ...completarFichaMestre(criarBandoVazio(), ficha),
        membro: completarParte(criarMembroVazio(), membro),
    };
}

function criarMembroVazio(): NpcMontado {
    return { categoria: CategoriaNpcEnum.OPERATIVO, nivel: 0, ataques: [] };
}

/** A ficha que não diz o formato é do primeiro, nunca do de hoje. */
function completarFichaMestre(vazia: FichaMestre, ficha: FichaAntiga): FichaAntiga {
    const { formato } = ficha;

    return { ...vazia, ...ficha, formato: formato ?? PRIMEIRO_FORMATO };
}
