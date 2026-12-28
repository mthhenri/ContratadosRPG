import type { AtributosDto } from "../atributos";
import type { FormacaoDto } from "../classes";
import type {
    ContaDto, ContaFormulaDto, ModificadoresDto, ParcelaDto, ParcelaFormulaDto,
} from "../comum";
import type { AtaqueMontarDto, ExplosivoCalculadoDto } from "../dano";
import type {
    AtributoEnum, GrupoHabilidadeEnum, HabilidadeEnum, MaestriaEnum, MelhoriaNivelEnum,
    MomentoHabilidadeEnum, ReacaoEnum, TipoDanoEnum,
} from "../enums";

export interface HabilidadeDefinicaoDto {
    readonly nome: string;
    readonly grupo: GrupoHabilidadeEnum;
    /** Energia; `null` quando o custo tem conta própria. */
    readonly custo: number | null;
    /** Tag da habilidade; `null` quando ela não tem. */
    readonly momento: MomentoHabilidadeEnum | null;
    /** Habilidade inicial do arquétipo ou da subclasse: ninguém de fora a escolhe. */
    readonly inicial?: boolean;
}

/** O que foi escolhido com a melhoria de um Nível. */
export interface EscolhaNivelDto {
    readonly nivel: number;
    /** Vazia na Fortificação de Personalidade que não foi trocada. */
    readonly habilidades: readonly HabilidadeEnum[];
    /** Quantas habilidades inventadas na mesa entraram neste Nível. */
    readonly personalizadas?: number;
}

/** De onde a habilidade é, do ponto de vista de um agente. */
export type CamadaHabilidade = "PROPRIA" | "GERAL" | "OUTRA";

/** Como está a melhoria de um Nível. */
export interface MelhoriaConferidaDto {
    readonly nivel: number;
    readonly melhoria: MelhoriaNivelEnum;
    readonly situacao: "FECHADA" | "FALTA" | "SOBRA";
    /** De onde ainda pode vir uma habilidade, com as trocas. */
    readonly cabem: readonly CamadaHabilidade[];
}

/** Entrada de `escolherNivelHabilidade`. */
export interface NivelHabilidadeEscolherDto extends HabilidadesValidarDto {
    readonly habilidade: HabilidadeEnum;
}

/** Entrada de `validarHabilidades` e `conferirMelhorias`. */
export interface HabilidadesValidarDto extends FormacaoDto {
    readonly nivel: number;
    readonly escolhas: readonly EscolhaNivelDto[];
}

/** Entrada de `calcularCustoHabilidade`. */
export interface CustoHabilidadeCalcularDto {
    readonly habilidade: HabilidadeEnum;
    readonly atributos: AtributosDto;
    /** Peso do item sacado com o Sempre Preparado. */
    readonly pesoItem?: number;
    /** Dados rerolados na Memória Perfeita. */
    readonly rerolagens?: number;
    /** Segundo uso da Classificação de Campo na mesma criatura e cena. */
    readonly segundoUso?: boolean;
    /** Quantas penalidades Fora de Ritmo a Energia negativa deu: +1 E cada. */
    readonly foraDeRitmo?: number;
}

/** Quem usa a habilidade. Atributos já com as lesões Mortais. */
export interface AutorHabilidadeDto {
    readonly atributos: AtributosDto;
    readonly nivel: number;
}

/** Um número que a habilidade usa, como a redução do Couro Grosso. */
export interface NumeroHabilidadeDto {
    readonly rotulo: string;
    readonly valor: ContaDto | ContaFormulaDto;
}

/** Entrada de `calcularNumerosHabilidade`. */
export interface NumerosHabilidadeCalcularDto extends AutorHabilidadeDto, ModificadoresDto {
    readonly habilidade: HabilidadeEnum;
    /** Atributo do teste do ataque, para o Golpe Esmagador e a Ruptura. */
    readonly atributoAtaque?: AtributoEnum;
}

/** Mutação do Mutável: sobe um lado e desce o outro. */
export type MutacaoDto =
    | { readonly tipo: "MENTE"; readonly ganho: AtributoEnum; readonly perda: AtributoEnum }
    | { readonly tipo: "CORPO"; readonly ganho: TipoDanoEnum; readonly perda: TipoDanoEnum };

/** Entrada de `listarBonusHabilidades`. */
export interface BonusHabilidadesListarDto {
    readonly atributos: AtributosDto;
    readonly habilidades: readonly HabilidadeEnum[];
    readonly maestria?: MaestriaEnum;
    readonly machucado?: boolean;
    readonly mutacoes?: readonly MutacaoDto[];
}

/** O que o Extrair Potencial dá ao aliado. */
export type PotencialExtraidoDto =
    | { readonly tipo: "TESTE"; readonly atributo: AtributoEnum }
    | { readonly tipo: "DADO_DE_DANO" | "DESLOCAMENTO" | "RESISTENCIA" | "DEFESA" | "GASTO" };

/** Um efeito ligado por um tempo, na ficha de quem o recebe. */
export interface EfeitoAtivoDto {
    readonly efeito: HabilidadeEnum | MaestriaEnum;
    /** Quem usou a habilidade, que pode ser um aliado. */
    readonly autor: AutorHabilidadeDto;
    /** Quem recebe está Machucado (Resistir à Dor). */
    readonly machucado?: boolean;
    /** Pontos de Fúria gastos na resistência; 4 de uma vez, na Defesa. */
    readonly furia?: { readonly uso: "RESISTENCIA" | "DEFESA"; readonly pontos: number };
    /** Tipos de dano da proteção (Reforço) ou do ataque recebido (Fúria). */
    readonly tiposDano?: readonly TipoDanoEnum[];
    /** Reação escolhida (Guarda). */
    readonly reacao?: ReacaoEnum;
    /** Resultado já rolado (Recuar!). */
    readonly rolado?: number;
    readonly potencial?: PotencialExtraidoDto;
}

/** Uma habilidade usada num ataque. */
export interface UsoHabilidadeDto {
    readonly habilidade: HabilidadeEnum;
    /** Nas que dão um dado ou um valor fixo, a escolha. */
    readonly escolha?: "DADO" | "VALOR";
    /** Pontos de Fúria gastos em dano, ou o bônus comprado com Vida no Esforço Extra. */
    readonly pontos?: number;
}

/** Entrada de `calcularEfeitosAtaque`. */
export interface EfeitosAtaqueCalcularDto {
    /** Ausente no soco e no explosivo. */
    readonly ataque?: AtaqueMontarDto;
    /** Explosivo arremessado ou disparado, no lugar de uma arma. */
    readonly explosivo?: ExplosivoCalculadoDto;
    /** Degraus que o dado do soco sobe (Adrenalina). O da arma vai em `ataque`. */
    readonly degrausSoco?: number;
    readonly atributos: AtributosDto;
    /** Habilidades que o agente tem, para as passivas. */
    readonly conhecidas: readonly HabilidadeEnum[];
    readonly usadas: readonly UsoHabilidadeDto[];
    readonly maestria?: MaestriaEnum;
    /** Alvo adjacente (Queima-Roupa). */
    readonly adjacente?: boolean;
    /** Alvo na mira (Treinamento Avançado). */
    readonly naMira?: boolean;
    /** Quem ataca está Flanqueando o alvo. */
    readonly flanqueando?: boolean;
    /** O alvo está Frágil. */
    readonly alvoFragil?: boolean;
    /** Quantas penalidades Braços Pesados a Energia negativa deu. */
    readonly bracosPesados?: number;
    /** Intelecto do mestre em Ponto Fraco que marcou o alvo. */
    readonly intelectoPontoFraco?: number;
}

/** O que as habilidades e a situação mudam num ataque. */
export interface EfeitosAtaqueDto {
    readonly atributoTeste: AtributoEnum;
    readonly dadosTeste: readonly ParcelaDto[];
    readonly valorTeste: readonly ParcelaDto[];
    /** Margem de crítico; 1 é só o 20. */
    readonly margemCritico: number;
    /** Entram em `parcelasDano` do ataque. */
    readonly parcelasDano: readonly ParcelaFormulaDto[];
    readonly resistenciaIgnorada: readonly ParcelaDto[];
}
