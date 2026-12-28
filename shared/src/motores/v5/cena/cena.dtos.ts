import type {
    AbordagemSocialEnum, AcaoInvestigacaoEnum, AtributoEnum, ModoFurtivoEnum, NivelCooperacaoEnum,
    RitmoPerseguicaoEnum, TipoAcaoEnum,
} from "../enums";

/** Um teste já rolado contra a dificuldade que o Mestre disse. */
export interface TesteCenaDto {
    readonly resultado: number;
    readonly dt: number;
    readonly critico?: boolean;
}

export interface AcaoInvestigacaoDefinicaoDto {
    readonly nome: string;
    /** Os atributos mais comuns; a mesa pode usar outro. */
    readonly atributos: readonly AtributoEnum[];
    /** Turnos seguidos que a ação leva. */
    readonly turnos: number;
    readonly dados: number;
}

/** Entrada de `calcularAcaoInvestigacao`. */
export interface AcaoInvestigacaoCalcularDto {
    readonly acao: AcaoInvestigacaoEnum;
    readonly emCombate?: boolean;
    /** Vasculhar gastando a ação completa. */
    readonly completa?: boolean;
    /** Habilidade Olho Clínico: vira uma ação livre. */
    readonly olhoClinico?: boolean;
}

export interface AcaoInvestigacaoCalculadaDto {
    /** O que gasta do turno de combate; `null` fora dele, onde vale um turno de investigação. */
    readonly gasta: TipoAcaoEnum | null;
    readonly turnos: number;
    readonly dados: number;
    readonly valor: number;
    /** Examinar em combate: qualquer dano até o próximo turno a interrompe. */
    readonly danoInterrompe: boolean;
}

/** Entrada de `avaliarConversa`. */
export interface ConversaAvaliarDto extends TesteCenaDto {
    readonly cooperacao: number;
    /** Maestria Boa Impressão. */
    readonly boaImpressao?: boolean;
    /** Eloquência Persuasiva: a falha não conta. */
    readonly falhaIgnorada?: boolean;
}

export interface ConversaAvaliadaDto {
    readonly cooperacao: number;
    readonly nivel: NivelCooperacaoEnum;
    readonly responde: boolean;
    /** A Cooperação chegou a 0. */
    readonly encerrada: boolean;
}

/** Entrada de `podeConversar`. */
export interface ConversaPermitirDto {
    readonly cooperacao: number;
    readonly comecouHostil?: boolean;
    /** Se este agente já tentou com quem começou Hostil. */
    readonly jaTentou?: boolean;
    readonly abordagem?: AbordagemSocialEnum;
    /** Abordagens que já falharam com esta pessoa. */
    readonly falharam?: readonly AbordagemSocialEnum[];
}

/** Entrada de `calcularFurtividadeMinima`. */
export interface FurtividadeMinimaCalcularDto {
    readonly destreza: number;
    /** Quem veio de um esconderijo da perseguição. */
    readonly esconderijo?: boolean;
}

/** Entrada de `calcularDadosEsconder`. */
export interface DadosEsconderCalcularDto {
    readonly reserva: number;
    readonly camuflagemRapida?: boolean;
    readonly sombraExtra?: boolean;
}

/** Entrada de `esconderAgente`. */
export interface AgenteEsconderDto {
    readonly furtividade: number;
    readonly reserva: number;
    /** Os D10 que saíram. */
    readonly rolados: readonly number[];
}

/** Entrada de `calcularRuido`. */
export interface RuidoCalcularDto extends TesteCenaDto {
    readonly modo: ModoFurtivoEnum;
    readonly passosFurtivos?: boolean;
}

/** Entrada de `calcularPerdaFurtividade`. */
export interface PerdaFurtividadeCalcularDto {
    readonly acertos: number;
    /** Perda por acerto, que o Mestre tira dos Sentidos da ameaça. */
    readonly perdaPorAcerto: number;
    /** O grupo conseguiu Observar. */
    readonly observada?: boolean;
    /** Acertos em que o agente usou Prender o Fôlego. */
    readonly comFolego?: number;
}

/** Entrada de `calcularCasas`. */
export interface CasasCalcularDto {
    readonly ritmo: RitmoPerseguicaoEnum;
    readonly passou: boolean;
    readonly critico?: boolean;
    /** A próxima casa é de Medo, e o teste foi o Teste de Medo. */
    readonly dianteDoMedo?: boolean;
    readonly segundoFolego?: boolean;
    /** Casas do Empurrão e da Formação Tática. */
    readonly extras?: number;
}

/** Entrada de `andarNaTrilha`. As casas contam de 1 até a última; 0 é antes da primeira. */
export interface TrilhaAndarDto {
    readonly posicao: number;
    readonly casas: number;
    readonly ultimaCasa: number;
    readonly casasDeMedo?: readonly number[];
    /** Passou no Teste de Medo da próxima casa. */
    readonly venceuMedo?: boolean;
}

/** Entrada de `avancarPerseguidor`. */
export interface PerseguidorAvancarDto {
    readonly posicao: number;
    readonly passo: number;
    /** Quantos agentes passaram no Atrapalhar nesta rodada. */
    readonly atrapalharam?: number;
    /** Casas de quem ainda foge, sem os escondidos. */
    readonly agentes: readonly number[];
}

/** O que cada agente fez na rodada de uma Cena de Resistência. */
export type ResultadoResistencia = "CRITICO" | "SUCESSO" | "FALHA" | "OUTRA_ACAO";

/** Entrada de `fecharRodadaResistencia`. */
export interface RodadaResistenciaFecharDto {
    readonly progresso: number;
    readonly objetivo: number;
    readonly dificuldade: number;
    /** Rodada que está acabando, a partir de 1. */
    readonly rodada: number;
    /** Rodadas que o grupo tem. */
    readonly prazo: number;
    /** Um por agente do grupo. */
    readonly resultados: readonly ResultadoResistencia[];
}

export interface RodadaResistenciaFechadaDto {
    readonly progresso: number;
    readonly dificuldade: number;
    readonly situacao: "SEGUE" | "CONSEGUIU" | "PRAZO_ACABOU";
}
