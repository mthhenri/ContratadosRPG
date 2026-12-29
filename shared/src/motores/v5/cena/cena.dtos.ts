import type { AbordagemSocialEnum, ModoFurtivoEnum } from "../enums";
import type { ConversaAvaliada, TesteConversa } from "./calculador-conversa";
import type { Passo, Perseguidor, VezAgente } from "./calculador-perseguicao";
import type { CenaResistencia, RodadaFechada, RodadaResistencia } from "./calculador-resistencia";
import type { ManobraFurtiva } from "./furtiva.dados";
import type { AgenteEscondido } from "./furtividade";
import type { AcaoCalculada, AcaoInvestigacao } from "./investigacao";
import type { DefinicaoAcao } from "./investigacao.dados";
import type { Ritmo } from "./perseguicao.dados";
import type { TesteCena } from "./teste-cena";

/** Entrada de `avaliarConversa`. */
export interface ConversaAvaliarDto extends TesteConversa {
    readonly cooperacao: number;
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

/** Entrada de `calcularRuido`. */
export interface RuidoCalcularDto extends TesteCena {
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
export interface CasasCalcularDto extends Omit<VezAgente, "dianteMedo"> {
    /** A próxima casa é de Medo, e o teste foi o Teste de Medo. */
    readonly dianteDoMedo?: boolean;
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

/** Entrada de `andarPresa`. */
export interface PresaAndarDto extends Passo {
    readonly ultimaCasa: number;
}

/** Entrada de `podeSeEsconder`. */
export interface EsconderijoUsarDto {
    readonly posicao: number;
    readonly perseguidor: number;
    /** Chegou nesta mesma vez: só o Gatuno se esconde. */
    readonly acabouDeChegar?: boolean;
    readonly gatuno?: boolean;
}

/** Entrada de `fecharRodadaResistencia`. */
export interface RodadaResistenciaFecharDto extends CenaResistencia, RodadaResistencia {}

// Os nomes antigos dos formatos. Saem quando ninguém mais os usar.
export type TesteCenaDto = TesteCena;
export type AcaoInvestigacaoDefinicaoDto = DefinicaoAcao;
export type AcaoInvestigacaoCalcularDto = AcaoInvestigacao;
export type AcaoInvestigacaoCalculadaDto = AcaoCalculada;
export type ConversaAvaliadaDto = ConversaAvaliada;
export type AgenteEsconderDto = AgenteEscondido;
export type ManobraFurtivaDto = ManobraFurtiva;
export type PerseguidorAvancarDto = Perseguidor;
export type RitmoDto = Ritmo;
export type RodadaResistenciaFechadaDto = RodadaFechada;
