import {
    AlvoEfeitoEnum, AtributoEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
    ModificacaoEnum, NumeroEfeitoEnum, PeriodoUsoEnum,
} from "../enums";
import type { EfeitoMesaDto, LimiteUsoDto } from "./efeitos.dtos";

const { ALIADO, ALVO, PROPRIO } = AlvoEfeitoEnum;
const { DESTREZA, SENTIDOS, VIGOR, VONTADE } = AtributoEnum;
const {
    ACOES_MOVIMENTO, BLOQUEAR, DADOS_ATAQUE, DADOS_DANO, DADOS_TESTE, DEFESA, MARGEM_CRITICO,
    RESISTENCIA_TIPO,
} = NumeroEfeitoEnum;
const { CENA, MISSAO, RODADA, SESSAO, TURNO } = PeriodoUsoEnum;

/**
 * Habilidades cujo efeito cai na mesa, fora das contas da ficha. As DTs e os números que saem dos
 * atributos ficam em `calcularNumerosHabilidade`.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Classes e Arquétipos", "Subclasse: Experimentos" e
 * "Habilidades Gerais".
 */
export const EFEITOS_HABILIDADE: Readonly<Partial<
    Record<HabilidadeEnum, readonly EfeitoMesaDto[]>
>> = {
    [HabilidadeEnum.ARREMESSO_BRUTAL]: [
        { em: ALVO, condicao: CondicaoEnum.CAIDO, turnos: null, resiste: VIGOR },
        {
            em: ALVO, quando: "Se bater em outro ser ou numa parede, nos dois",
            numero: DADOS_DANO, valor: 1,
        },
    ],
    [HabilidadeEnum.CLASSIFICACAO_DE_CAMPO]: [
        { em: ALVO, quando: "Uma das três", numero: DEFESA, valor: -2, turnos: null },
        { em: ALVO, quando: "Uma das três", numero: RESISTENCIA_TIPO, valor: -3, turnos: null },
        {
            em: PROPRIO, quando: "Uma das três, em todo ataque contra ela",
            numero: DADOS_DANO, valor: 1, turnos: null,
        },
    ],
    [HabilidadeEnum.COMBATER_COM_DUAS_ARMAS]: [{
        em: ALVO, quando: "No crítico, no lugar do ataque simples",
        condicao: CondicaoEnum.EXPOSTO, turnos: 1,
    }],
    [HabilidadeEnum.CONTROLE_DE_VARIAVEIS]: [
        { em: PROPRIO, quando: "Ao refazer o teste", numero: DADOS_TESTE, valor: -1 },
    ],
    [HabilidadeEnum.DESCARGA_ELETRICA]: [
        { em: ALVO, condicao: CondicaoEnum.ELETRIFICADO, turnos: 2, resiste: DESTREZA },
    ],
    [HabilidadeEnum.ESTATICA]: [
        { em: ALVO, condicao: CondicaoEnum.ATORDOADO, turnos: 2, resiste: VONTADE },
    ],
    [HabilidadeEnum.FINTAR]: [{
        em: ALVO, quando: "Se ele não tiver Esquivar nem Bloquear",
        condicao: CondicaoEnum.EXPOSTO, turnos: 0,
    }],
    [HabilidadeEnum.GOLPE_DE_OPORTUNIDADE]: [
        { em: ALVO, condicao: CondicaoEnum.VULNERAVEL, turnos: 0 },
    ],
    [HabilidadeEnum.PANE]: [
        { em: ALVO, condicao: CondicaoEnum.EXPOSTO, turnos: 2, resiste: VIGOR },
        { em: ALVO, condicao: CondicaoEnum.LENTO, turnos: 2, resiste: VIGOR },
    ],
    /** O Abalado não diz quanto dura: é 1 turno (autor, 28/12/2026). */
    [HabilidadeEnum.PREDADOR_INVISIVEL]: [
        { em: ALVO, condicao: CondicaoEnum.ABALADO, turnos: 1 },
        { em: ALVO, quando: "No crítico", condicao: CondicaoEnum.EXPOSTO, turnos: 2 },
    ],
    [HabilidadeEnum.QUEBRAR_A_VONTADE]: [
        { em: ALVO, condicao: CondicaoEnum.HESITANTE, turnos: 1 },
    ],
    [HabilidadeEnum.RICOCHETE]: [
        { em: ALVO, quando: "Se Bloquear", numero: BLOQUEAR, valor: -3, turnos: 0 },
    ],
    [HabilidadeEnum.SALTO_BESTIAL]: [
        {
            em: ALVO, quando: "Se for Grande ou menor", condicao: CondicaoEnum.CAIDO, turnos: null,
        },
        {
            em: PROPRIO, quando: "Montado, entre os dois, nos atributos físicos",
            numero: DADOS_TESTE, valor: -1, turnos: null,
        },
        {
            em: PROPRIO, quando: "Montado, para quem acertar o outro",
            numero: DADOS_DANO, valor: 1, turnos: null,
        },
    ],
    [HabilidadeEnum.ULTIMO_ESFORCO]: [{
        em: PROPRIO, quando: "No primeiro teste de Morrendo", numero: DADOS_TESTE, valor: -1,
    }],
};

/** Turnos da Fraqueza do Colapso. O valor dela está em `calcularNumerosHabilidade`. */
export const TURNOS_COLAPSO = 3;

/**
 * As Maestrias que mudam um número fora da ficha. Quebra-Guarda, Sexto Sentido, Presença, Mãos
 * Velozes e Mente Blindada não têm número: ficam com a mesa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Maestrias".
 */
export const EFEITOS_MAESTRIA: Readonly<Partial<
    Record<MaestriaEnum, readonly EfeitoMesaDto[]>
>> = {
    [MaestriaEnum.LIGEIRO]: [
        { em: PROPRIO, quando: "Em cada turno seu", numero: ACOES_MOVIMENTO, valor: 1 },
    ],
    [MaestriaEnum.INSISTENCIA]: [{
        em: PROPRIO, quando: "Ao rolar de novo o ataque corpo a corpo que errou",
        numero: DADOS_ATAQUE, valor: -1,
    }],
    [MaestriaEnum.MARCACAO_CERRADA]: [{
        em: ALVO, quando: "Contra qualquer um que não seja você",
        numero: DADOS_ATAQUE, valor: -1, turnos: 1,
    }],
    [MaestriaEnum.MAOS_FIRMES]: [
        { em: PROPRIO, quando: "Com um Item Medicinal", numero: MARGEM_CRITICO, valor: 1 },
    ],
    [MaestriaEnum.ANTECIPAR]: [
        { em: ALVO, quando: "Antes de o ataque ser rolado", numero: DADOS_ATAQUE, valor: -1 },
    ],
    [MaestriaEnum.PALAVRA_CERTA]: [{
        em: ALIADO, quando: "Em um teste, à escolha dele",
        numero: DADOS_TESTE, valor: 1, turnos: 1,
    }],
    [MaestriaEnum.ORGANISMO_TEIMOSO]: [{
        em: PROPRIO, quando: "Para resistir às outras três condições",
        numero: DADOS_TESTE, valor: 1,
    }],
};

/**
 * Itens que mudam um número só na situação deles.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Itens Operacionais".
 */
export const EFEITOS_ITEM: Readonly<Partial<Record<ItemEnum, readonly EfeitoMesaDto[]>>> = {
    [ItemEnum.BINOCULOS]: [{
        em: PROPRIO, quando: "Para notar detalhes a partir do alcance médio",
        numero: DADOS_TESTE, valor: 1, atributo: SENTIDOS,
    }],
    [ItemEnum.CONFORTO_PESSOAL]: [{
        em: PROPRIO, quando: "No próximo teste desta cena",
        numero: DADOS_TESTE, valor: 1, atributo: VONTADE,
    }],
    [ItemEnum.DISPOSITIVO_DE_DISTRACAO]: [{
        em: ALVO, quando: "Para perceber outra coisa",
        numero: DADOS_TESTE, valor: -2, atributo: SENTIDOS, turnos: 1,
        resiste: AtributoEnum.INTELECTO,
    }],
    [ItemEnum.LANTERNA_TATICA]: [
        { em: ALVO, quando: "Ao Ofuscar", condicao: CondicaoEnum.CEGO, turnos: 1, resiste: VIGOR },
        {
            em: ALVO, quando: "Ao Ofuscar quem estava na Escuridão ou no Breu",
            condicao: CondicaoEnum.CEGO, turnos: 2, resiste: VIGOR,
        },
    ],
    [ItemEnum.MASCARA_DE_RESPIRACAO]: [{
        em: PROPRIO, quando: "Contra efeitos inalados",
        numero: DADOS_TESTE, valor: 1, atributo: VIGOR,
    }],
    [ItemEnum.MEDIDOR_DE_CAMPO]: [{
        em: PROPRIO, quando: "Para localizar a fonte, na investigação",
        numero: DADOS_TESTE, valor: 1,
    }],
};

/**
 * Modificações que mudam um número do alvo.
 *
 * [ABERTO] Se o 3º empilhamento da Supressora substitui o efeito do crítico ou soma com ele.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Munições".
 */
export const EFEITOS_MODIFICACAO: Readonly<Partial<
    Record<ModificacaoEnum, readonly EfeitoMesaDto[]>
>> = {
    [ModificacaoEnum.SUPRESSORA]: [{
        em: ALVO, quando: "No crítico, no próximo ataque dele", numero: DADOS_ATAQUE, valor: -1,
    }],
};
/** O 3º empilhamento da Supressora: em todos os testes de quem falha contra a DT de Intelecto. */
export const SUPRESSORA_COMPLETA = { dados: -1, valor: -3, turnos: 1 } as const;

/** Quantas vezes se usa o que não vale sempre. As de uma vez por cena estão em `ehUmaPorCena`. */
export const LIMITE_HABILIDADE: Readonly<Partial<Record<HabilidadeEnum, LimiteUsoDto>>> = {
    [HabilidadeEnum.ATAQUE_DUPLO]: { usos: 1, periodo: TURNO },
    /** Na mesma criatura. */
    [HabilidadeEnum.CLASSIFICACAO_DE_CAMPO]: { usos: 2, periodo: CENA },
    /** Uma Sucata sem o teste de Encontrar Sucata. */
    [HabilidadeEnum.EXPLOSIVO_CASEIRO]: { usos: 1, periodo: SESSAO },
    [HabilidadeEnum.ULTIMO_ESFORCO]: { usos: 1, periodo: MISSAO },
};

export const LIMITE_MAESTRIA: Readonly<Partial<Record<MaestriaEnum, LimiteUsoDto>>> = {
    [MaestriaEnum.ANTECIPAR]: { usos: 1, periodo: RODADA },
    /** Fora de combate, uma vez por cena. */
    [MaestriaEnum.CALCULO_PERFEITO]: { usos: 1, periodo: RODADA },
    [MaestriaEnum.INSISTENCIA]: { usos: 1, periodo: TURNO },
    [MaestriaEnum.NADA_SE_PERDE]: { usos: 1, periodo: CENA },
    [MaestriaEnum.VONTADE_DE_FERRO]: { usos: 2, periodo: CENA },
};

