import type { CondicaoCombatenteDto } from "../dtos/encontro";
import type {
    AgenteEmJogoMotorDto,
    FichaCriaturaDadosDto,
    FichaJogadorDadosDto,
    FichaNpcDadosDto,
    FichaResumoMotorDto,
    FichaResumoMotorMontarDto,
} from "../dtos/ficha";
import { CenaTipoEnum, FormacaoBonusEnum, TipoFichaEnum, TipoMotorEnum } from "../enums";
import {
    ajusteDadoIniciativaAmplificadores,
    ajusteInventarioAmplificadores,
    calcularAtributosEfetivos,
    calcularDerivados,
    calcularEnergia,
    calcularStatsEfetivos,
    calcularVida,
    maestriaValida,
    MAESTRIA_PONTOS_MINIMO,
    montarResistencias,
    resolverMachucadoPelaVida,
} from "./v4/agente";
import { cenaTemIniciativa } from "./v4/cena";
import { calcularResumoCompras } from "./v4/compras";
import {
    somarResistenciasCriaturaPorTipo,
    validarFichaCriatura,
    validarRealocacaoAtributos,
} from "./v4/criatura";
import {
    combatentePerdeTurno,
    expirarCondicoes,
    intercalarCadencia,
    ordenarIniciativa,
    type CombatenteOrdenavelDto,
} from "./v4/encontro";
import {
    aplicarFormacaoAosDerivados,
    experimentoComPeculiaridade,
    FORMACOES,
    obterDadoExtraIniciativaFormacao,
    obterResistenciaFormacao,
    type FormacaoDefinicaoDto,
} from "./v4/identidade";
import { calcularMediasEsquadrao } from "./v4/novo-agente";
import {
    calcularDefesasNpc,
    resolverMorrendo,
    validarCompetenciasNpc,
    validarFichaNpc,
} from "./v4/npc";
import { validarFormula } from "./v4/rolagem";
import { montarCondicaoEmCombate } from "./v5/combate";
import { ehCondicaoDeDano } from "./v5/dano";
import { calcularAgente, resumirAgente, resumirAgenteEmJogo } from "./v5/ficha";
import {
    lerFicha, montarAgente, type AgenteDadosDto, type AgenteFichaDto,
} from "./v5/gravacao";
import { ordenarIniciativa as ordenarIniciativaV5 } from "./v5/testes";

/**
 * Seletor de motor (m12-05): entrega à API as contas da versão marcada na ficha ou na campanha.
 *
 * Só a API o usa. Ele conhece os dois motores, e um site que o importasse levaria as duas regras para
 * o navegador: cada site importa direto as contas da sua versão. O lint cobra isso dos dois lados.
 *
 * Aqui não mora conta nenhuma: a V4 aponta para as funções de `motores/v4`.
 */

/** O que a ficha usa: criação, validação, vitalidade, inventário e listas. */
const FICHA_V4 = {
    ajusteInventarioAmplificadores,
    aplicarFormacaoAosDerivados,
    calcularDefesasNpc,
    calcularDerivados,
    calcularEnergia,
    calcularMediasEsquadrao,
    calcularResumoCompras,
    calcularStatsEfetivos,
    calcularVida,
    experimentoComPeculiaridade,
    maestriaValida,
    resolverMachucadoPelaVida,
    resolverMorrendo,
    validarCompetenciasNpc,
    validarFichaCriatura,
    validarFichaNpc,
    validarRealocacaoAtributos,
    /** Bônus de Formação; `undefined` quando o documento traz um que não existe. */
    obterFormacao: (bonus: FormacaoBonusEnum): FormacaoDefinicaoDto | undefined => FORMACOES[bonus],
    /** Pontos que o atributo precisa ter para receber Maestria. */
    obterPontosMinimosMaestria: (): number => MAESTRIA_PONTOS_MINIMO,
};

/** O que o combate usa: combatentes, iniciativa, rodada e condições. */
const COMBATE_V4 = {
    ajusteDadoIniciativaAmplificadores,
    calcularAtributosEfetivos,
    calcularDefesasNpc,
    calcularStatsEfetivos,
    combatentePerdeTurno,
    expirarCondicoes,
    intercalarCadencia,
    montarResistencias,
    obterDadoExtraIniciativaFormacao,
    obterResistenciaFormacao,
    ordenarIniciativa,
    somarResistenciasCriaturaPorTipo,
    validarFormula,
};

/** O agente no cartão do combate: os números das listas, as condições e a rerolagem. */
export interface AgenteEmCombateMotorDto extends AgenteEmJogoMotorDto {
    readonly condicoes: readonly CondicaoCombatenteDto[];
    readonly rerolagensIniciativa: number;
}

/** O que a cena usa. */
const CENA_V4 = { cenaTemIniciativa };

export type MotorFicha = Readonly<typeof FICHA_V4>;
export type MotorCombate = Readonly<typeof COMBATE_V4>;
export type MotorCena = Readonly<typeof CENA_V4>;

/** As contas de uma versão das regras, agrupadas por quem as pede. */
export interface Motor {
    readonly codigo: TipoMotorEnum;
    /** Versão das regras para os avisos ao usuário, como `4.1.4`. */
    readonly versaoRegras: string;
    readonly resumirFicha: (dto: FichaResumoMotorMontarDto) => FichaResumoMotorDto;
    /**
     * O agente como as listas e o combate o mostram, numa conta só (m13-03). `null` na 4.1.4, em
     * que a API junta o que a ficha guarda pronto com as contas dos grupos `ficha` e `combate`.
     */
    readonly resumirAgenteEmJogo: ((dados: FichaJogadorDadosDto) => AgenteEmJogoMotorDto) | null;
    /** O mesmo agente com o que só o combate mostra (m15-05). `null` na 4.1.4. */
    readonly resumirAgenteEmCombate: ((dados: unknown) => AgenteEmCombateMotorDto) | null;
    readonly ficha: MotorFicha;
    readonly combate: MotorCombate;
    readonly cena: MotorCena;
}

/** A versão existe, mas o motor dela ainda não faz esta conta. */
export class MotorSemContaErro extends Error {
    constructor(versaoRegras: string, conta: string) {
        super(`O motor ${versaoRegras} ainda não calcula "${conta}"`);
        this.name = "MotorSemContaErro";
    }
}

function resumirAgenteV4(nome: string, dados: FichaJogadorDadosDto): FichaResumoMotorDto {
    const stats = calcularStatsEfetivos({
        classe: dados.classe,
        nivel: dados.nivel,
        atributos: dados.atributos,
        habilidades: dados.habilidades,
        derivados: dados.derivados,
        estado: dados.estado,
        itens: dados.inventario?.itens,
        amplificadores: dados.inventario?.amplificadores,
    });
    return {
        nome,
        nivel: dados.nivel,
        vidaAtual: dados.estado.vidaAtual,
        vidaMaxima: stats.vidaMaxima,
        energiaAtual: dados.estado.energiaAtual,
        energiaMaxima: stats.energiaMaxima,
        defesa: stats.defesa,
    };
}

function resumirCriaturaV4(nome: string, dados: FichaCriaturaDadosDto): FichaResumoMotorDto {
    return {
        nome,
        nivel: null,
        vidaAtual: dados.vidaAtual,
        vidaMaxima: dados.vidaMaxima,
        energiaAtual: null,
        energiaMaxima: null,
        defesa: dados.defesa,
    };
}

function resumirNpcV4(nome: string, dados: FichaNpcDadosDto): FichaResumoMotorDto {
    return {
        nome,
        nivel: dados.nivel,
        vidaAtual: dados.vidaAtual,
        vidaMaxima: dados.vidaMaxima,
        energiaAtual: dados.energia.atual,
        energiaMaxima: dados.energia.maxima,
        defesa: calcularDefesasNpc(dados).defesa,
    };
}

function resumirFichaV4(dto: FichaResumoMotorMontarDto): FichaResumoMotorDto {
    switch (dto.tipo) {
        case TipoFichaEnum.JOGADOR:
            return resumirAgenteV4(dto.nome, dto.dados as FichaJogadorDadosDto);
        case TipoFichaEnum.CRIATURA:
            return resumirCriaturaV4(dto.nome, dto.dados as FichaCriaturaDadosDto);
        case TipoFichaEnum.NPC:
            return resumirNpcV4(dto.nome, dto.dados as FichaNpcDadosDto);
    }
}

const MOTOR_V4: Motor = {
    codigo: TipoMotorEnum.V4,
    versaoRegras: "4.1.4",
    resumirFicha: resumirFichaV4,
    resumirAgenteEmJogo: null,
    resumirAgenteEmCombate: null,
    ficha: FICHA_V4,
    combate: COMBATE_V4,
    cena: CENA_V4,
};

const VERSAO_REGRAS_V5 = "5.0.0";

/** Mesmo grupo de contas, em que cada uma avisa que ainda não existe. */
function semContas<TGrupo extends object>(grupo: TGrupo): TGrupo {
    const avisos = Object.keys(grupo).map((conta) => [
        conta,
        (): never => {
            throw new MotorSemContaErro(VERSAO_REGRAS_V5, conta);
        },
    ]);
    return Object.fromEntries(avisos) as TGrupo;
}

/** O documento gravado, no formato de `motores/v5/gravacao`. */
function lerFichaV5(dados: unknown): AgenteFichaDto {
    return lerFicha("", null, dados as Partial<AgenteDadosDto>);
}

/** O agente 5.0.0 nas listas e no combate. As classes têm os mesmos códigos nas duas versões. */
function resumirAgenteEmJogoV5(dados: unknown): AgenteEmJogoMotorDto {
    const ficha = lerFichaV5(dados);
    const { formacao, personalidade, origem } = ficha.escolhas;
    return {
        ...resumirAgenteEmJogo(montarAgente(ficha)),
        classe: formacao.classe,
        arquetipo: formacao.arquetipo as unknown as AgenteEmJogoMotorDto["arquetipo"],
        prestigio: ficha.estado.prestigio,
        personalidade: personalidade?.palavra ?? null,
        origemNome: origem?.nome ?? null,
    };
}

/** As condições moram na ficha do agente, e o combate as lê de lá. */
function resumirAgenteEmCombateV5(dados: unknown): AgenteEmCombateMotorDto {
    const ficha = lerFichaV5(dados);
    const { condicoes, emTurno, usos } = ficha.estado;
    // O mesmo registro que a ficha usa para não cobrar o dano duas vezes no turno.
    const cobradas = new Set(usos.filter(({ turno }) => turno > 0).map(({ id }) => id));
    return {
        ...resumirAgenteEmJogoV5(dados),
        condicoes: condicoes.map((condicao) => ({
            ...montarCondicaoEmCombate(condicao),
            ...(emTurno && ehCondicaoDeDano(condicao.condicao) && !cobradas.has(condicao.id)
                ? { danoPendente: true } : {}),
        })),
        rerolagensIniciativa: calcularAgente(montarAgente(ficha)).rerolagensIniciativa,
    };
}

/**
 * Resumo de uma ficha 5.0.0. O formato de `dados` é o da própria V5, e a coluna `motor` da ficha é
 * quem garante isso. Criaturas e NPCs esperam a M17.
 */
function resumirFichaV5(dto: FichaResumoMotorMontarDto): FichaResumoMotorDto {
    if (dto.tipo !== TipoFichaEnum.JOGADOR) {
        throw new MotorSemContaErro(VERSAO_REGRAS_V5, `resumirFicha (${dto.tipo})`);
    }
    return { nome: dto.nome, ...resumirAgente(montarAgente(lerFichaV5(dto.dados))) };
}

/** A ordem da rodada na 5.0.0, com a entrada que o combate da API já monta. */
function ordenarCombatentesV5(
    combatentes: readonly CombatenteOrdenavelDto[],
): readonly CombatenteOrdenavelDto[] {
    const porId = new Map(combatentes.map((combatente) => [String(combatente.id), combatente]));
    return ordenarIniciativaV5(combatentes.map((combatente) => ({
        id: String(combatente.id),
        destreza: combatente.destreza,
        resultado: combatente.iniciativa,
        ehJogador: combatente.ehJogador ?? false,
    }))).flatMap(({ id }) => porId.get(id) ?? []);
}

/**
 * O que o combate da 5.0.0 já faz por este grupo: pôr cada um na ordem, com um turno por rodada. Os
 * turnos extras de criatura chegam com as criaturas (M17). O tempo das condições dela conta no fim
 * do turno de cada um (`motores/v5/combate`), e não na virada da rodada.
 */
const COMBATE_V5: MotorCombate = {
    ...semContas(COMBATE_V4),
    ordenarIniciativa: ordenarCombatentesV5,
    intercalarCadencia: (ordenados) =>
        ordenados.map(({ id }) => ({ combatenteId: id, ocorrencia: 1 })),
};

/** Só o combate tem ordem de turnos na 5.0.0 até as outras cenas dela entrarem no site. */
const CENA_V5: MotorCena = { cenaTemIniciativa: (tipo) => tipo === CenaTipoEnum.COMBATE };

/**
 * A 5.0.0 já calcula o agente inteiro (`motores/v5`), e daqui a API lê os números dele. Os grupos
 * têm a forma das funções da 4.1.4, e o que falta neles avisa em vez de calcular com a versão errada.
 */
const MOTOR_V5: Motor = {
    codigo: TipoMotorEnum.V5,
    versaoRegras: VERSAO_REGRAS_V5,
    resumirFicha: resumirFichaV5,
    resumirAgenteEmJogo: resumirAgenteEmJogoV5,
    resumirAgenteEmCombate: resumirAgenteEmCombateV5,
    ficha: semContas(FICHA_V4),
    combate: COMBATE_V5,
    cena: CENA_V5,
};

/** `Map`, e não objeto: um código como `constructor` não pode achar nada por herança. */
const MOTORES: ReadonlyMap<TipoMotorEnum, Motor> = new Map([
    [TipoMotorEnum.V4, MOTOR_V4],
    [TipoMotorEnum.V5, MOTOR_V5],
]);

/**
 * O motor de uma versão. Código desconhecido ou ausente é erro, nunca 4.1.4: quem lê um registro
 * antigo sem marca decide isso antes de chegar aqui.
 */
export function obterMotor(codigo: TipoMotorEnum): Motor {
    const motor = MOTORES.get(codigo);
    if (!motor) {
        throw new Error(`Motor de regras desconhecido: "${String(codigo)}"`);
    }
    return motor;
}
