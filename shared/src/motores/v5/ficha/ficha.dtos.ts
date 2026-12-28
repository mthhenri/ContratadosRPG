import type { AtributosDto } from "../atributos";
import type { FormacaoDto } from "../classes";
import type {
    AjusteDto, BonusDto, ContaDto, ContaFormulaDto, DadoDto, FormulaDto,
} from "../comum";
import type {
    CondicaoAtaqueDto, DanoAtaqueDto, DanoTipadoDto, ExplosivoCalculadoDto,
} from "../dano";
import type { ResistenciasDto } from "../defesa";
import type {
    AlcanceEnum, AtributoEnum, CondicaoEnum, HabilidadeEnum, ItemEnum, MaestriaEnum,
    PenalidadeEnergiaEnum, ReacaoEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import type { ItemAgenteDto, TipoDanoCompletoDto } from "../equipamento";
import type {
    CondicaoVigenteDto, LesaoDto, MarcaSanidadeDto, RestricoesDto,
} from "../estado";
import type {
    CustoFragmentosDto, DanoFragmentoDto, DomAtivoDto, DomDto, DomNumerosDto, FragmentoAgenteDto,
    SituacaoDomDto,
} from "../fragmentos";
import type { EfeitoAtivoDto, MutacaoDto, UsoHabilidadeDto } from "../habilidades";
import type { UnidadesDescansoDto } from "../recuperacao";
import type { PercepcaoDto } from "../testes";

/**
 * Tudo que muda um número da ficha. Só escolhas e estado: nenhum número pronto entra aqui, e é por
 * isso que a ordem em que as coisas aconteceram não muda o resultado.
 */
export interface AgenteCalcularDto extends FormacaoDto {
    readonly nivel: number;
    /** Pontos do agente, sem as lesões. */
    readonly atributos: AtributosDto;
    readonly maestria?: MaestriaEnum;
    /** Habilidades escolhidas. A inicial do arquétipo ou do Experimento entra sozinha. */
    readonly habilidades: readonly HabilidadeEnum[];
    readonly mutacoes?: readonly MutacaoDto[];
    readonly vidaAtual: number;
    readonly energiaAtual: number;
    readonly itens?: readonly ItemAgenteDto[];
    readonly fragmentos?: readonly FragmentoAgenteDto[];
    readonly emAnomaliaBiologica?: boolean;
    /** O gatilho do Sustento Mental já aconteceu nesta cena. */
    readonly sustentoMentalAtivo?: boolean;
    /** Condições sofridas. Machucado e Sobrecarregado são da conta, e ficam fora daqui. */
    readonly condicoes?: readonly CondicaoEnum[];
    /** Em Morrendo, depois de um crítico no teste. */
    readonly acordado?: boolean;
    readonly lesoes?: readonly LesaoDto[];
    readonly marcasSanidade?: readonly MarcaSanidadeDto[];
    /** Diante do gatilho da Fobia da Cicatriz. */
    readonly fobiaPresente?: boolean;
    /** O Hábito da Cicatriz não foi atendido. */
    readonly habitoPendente?: boolean;
    /**
     * Penalidades de Energia negativa, uma por faixa completa. As condições que elas trazem entram
     * sozinhas, menos a da Pressão Baixa, que dura um turno e vai em `condicoes`.
     */
    readonly penalidadesEnergia?: readonly PenalidadeEnergiaEnum[];
    /** Acúmulos de Corroído, pelo tipo do golpe que os aplicou. */
    readonly corroido?: Readonly<Partial<Record<TipoDanoEnum, number>>>;
    /** O Técnico de Emergência tirou o Machucado, e a Vida ainda não passou da metade. */
    readonly machucadoRemovido?: boolean;
    /** Amaldiçoado pelo Passado: sucessor de um Experimento contido ou exterminado. */
    readonly amaldicoado?: boolean;
    /** Resultados do D12 de O que Sobrou da Vontade em vigor. */
    readonly legados?: readonly number[];
    /** Efeitos de habilidade em vigor, do próprio agente ou de um aliado. */
    readonly efeitos?: readonly EfeitoAtivoDto[];
    /** Itens tomados com o efeito em vigor. */
    readonly itensAtivos?: readonly ItemEnum[];
    /** A Carga Vital acabou, e o fim da cena seguinte ainda não chegou. */
    readonly posCargaVital?: boolean;
    /** Peso do que não está em `itens`, como um item inventado na mesa. */
    readonly pesoAvulso?: number;
    /** Bônus do que a mesa inventou, já com a origem. */
    readonly bonusAvulsos?: readonly BonusDto[];
    readonly ajustes?: readonly AjusteDto[];
}

/** Dados e valor fixo do teste de um atributo. */
export interface TesteAgenteDto {
    readonly dados: ContaDto;
    readonly valor: ContaDto;
}

/** Os números da ficha, cada um com a conta aberta. */
export interface AgenteCalculadoDto {
    /** Atributos já com as lesões Mortais e o ajuste na mão. */
    readonly atributos: AtributosDto;
    readonly contasAtributos: Readonly<Record<AtributoEnum, ContaDto>>;
    /** Todas as habilidades, com a inicial. */
    readonly habilidades: readonly HabilidadeEnum[];
    /** Todos os bônus em vigor, com a origem. */
    readonly bonus: readonly BonusDto[];

    readonly vidaMaxima: ContaDto;
    /** Nunca passa da máxima. */
    readonly vidaAtual: number;
    readonly machucado: boolean;
    readonly energiaMaxima: ContaDto;
    /** Nunca passa da máxima. */
    readonly energiaAtual: number;
    readonly energiaSemFragmentos: number;
    readonly pisoEnergia: number;
    readonly limiteGasto: ContaDto;
    readonly faixaEnergiaNegativa: number;

    readonly testes: Readonly<Record<AtributoEnum, TesteAgenteDto>>;
    readonly dts: Readonly<Record<AtributoEnum, ContaDto>>;
    readonly dtPersonagem: ContaDto;

    readonly defesa: ContaDto;
    readonly reacoes: Readonly<Record<ReacaoEnum, ContaDto>>;
    /** Defesa + Luta contra corpo a corpo; `null` sem a Maestria Aparar. */
    readonly aparar: ContaDto | null;
    readonly resistencias: ResistenciasDto;
    readonly fraquezas: Readonly<Partial<Record<TipoDanoEnum, number>>>;

    /** Vontade contra a DT da cena, com o que só vale no Teste de Medo. */
    readonly testeMedo: TesteAgenteDto;

    readonly dadosIniciativa: ContaDto;
    /** Quantos desses dados o agente pode rerolar, uma vez cada, se quiser. */
    readonly rerolagensIniciativa: number;
    /** Soma no resultado, depois dos dados. */
    readonly valorIniciativa: ContaDto;
    /** Destreza 0 ou negativa: fim da rodada, com qualquer resultado. */
    readonly agePorUltimo: boolean;
    readonly deslocamento: ContaDto;
    readonly percepcao: PercepcaoDto;

    readonly pesoCarregado: number;
    readonly inventarioMaximo: ContaDto;
    readonly sobrecarregado: boolean;

    readonly condicoes: readonly CondicaoVigenteDto[];
    readonly restricoes: RestricoesDto;
    readonly custoFragmentos: CustoFragmentosDto;
    readonly doms: readonly DomAtivoDto[];
    readonly limiteAmplificadores: ContaDto;
    readonly limiteTraumas: ContaDto;
    readonly unidadesDescanso: UnidadesDescansoDto;
}

/** O que muda um ataque e não está na ficha: as habilidades usadas e a situação do alvo. */
export interface SituacaoAtaqueDto {
    readonly usadas?: readonly UsoHabilidadeDto[];
    /** Quem ataca está Flanqueando este alvo; sem dizer, vale a condição da ficha. */
    readonly flanqueando?: boolean;
    /** Alvo na mira (Treinamento Avançado). */
    readonly naMira?: boolean;
    /** O alvo está Frágil. */
    readonly alvoFragil?: boolean;
    /** Alvo em até alcance curto (Ver Sem Olhos). */
    readonly alvoEmCurto?: boolean;
    /** Intelecto do mestre em Ponto Fraco que marcou o alvo. */
    readonly intelectoPontoFraco?: number;
}

/** Entrada de `calcularAtaqueAgente`. */
export interface AtaqueAgenteCalcularDto extends SituacaoAtaqueDto {
    readonly agente: AgenteCalcularDto;
    /** O `calcularAgente` do mesmo agente. */
    readonly calculado: AgenteCalculadoDto;
    /** Item que ataca; ausente no soco. A munição é a que aponta para ele. */
    readonly armaId?: string;
    /** Escudo arremessado no lugar de golpear. */
    readonly arremesso?: boolean;
    /** Alvo adjacente (Queima-Roupa). */
    readonly adjacente?: boolean;
}

/** Entrada de `calcularAtaquePersonalizado`. */
export interface AtaquePersonalizadoCalcularDto extends SituacaoAtaqueDto {
    readonly agente: AgenteCalcularDto;
    /** O `calcularAgente` do mesmo agente. */
    readonly calculado: AgenteCalculadoDto;
    /** O que a mesa escreveu do ataque de um item dela. */
    readonly nome: string;
    readonly ataque: {
        readonly atributo: AtributoEnum;
        readonly dano: FormulaDto;
        readonly tipo: TipoDanoCompletoDto | null;
        readonly alcance: AlcanceEnum;
    };
    /** Alvo adjacente (Queima-Roupa). */
    readonly adjacente?: boolean;
}

/** O teste de um ataque, com tudo que soma nele. */
export interface TesteAtaqueAgenteDto {
    readonly atributo: AtributoEnum;
    readonly dados: ContaDto;
    readonly valor: ContaDto;
}

/** Condição do ataque, com o limite de acúmulos de quem ataca. */
export interface CondicaoAtaqueAgenteDto extends Omit<CondicaoAtaqueDto, "dt"> {
    /** `null` com a Dose Certa: a condição de dano entra sem teste. */
    readonly dt: number | null;
    /** `null` nas condições de controle, que não acumulam. */
    readonly maximoAcumulos: number | null;
}

/** Um ataque pronto para rolar. */
export interface AtaqueAgenteCalculadoDto {
    readonly teste: TesteAtaqueAgenteDto;
    /** Margem de crítico; 1 é só o 20. */
    readonly margemCritico: number;
    readonly alcance: AlcanceEnum;
    readonly dano: DanoAtaqueDto;
    /** Cada um com o tipo do próprio fragmento. */
    readonly danoFragmentos: readonly DanoFragmentoDto[];
    /** O crítico inteiro, já repartido pelos tipos. */
    readonly danoCritico: readonly DanoTipadoDto[];
    /** O que um ataque furtivo soma. */
    readonly danoFurtivo: {
        readonly dado: DadoDto; readonly tipo: TipoDanoCompletoDto | null;
    };
    readonly resistenciaIgnorada: ContaDto;
    readonly condicoes: readonly CondicaoAtaqueAgenteDto[];
}

/** Entrada de `calcularExplosivoAgente`. */
export interface ExplosivoAgenteCalcularDto extends SituacaoAtaqueDto {
    readonly agente: AgenteCalcularDto;
    /** O `calcularAgente` do mesmo agente. */
    readonly calculado: AgenteCalculadoDto;
    readonly explosivoId: string;
    /** Bazuca que dispara o Míssil. */
    readonly lancadorId?: string;
}

/** Um explosivo pronto para o arremesso ou o disparo do agente. */
export interface ExplosivoAgenteCalculadoDto {
    readonly explosivo: ExplosivoCalculadoDto;
    readonly teste: TesteAtaqueAgenteDto;
    /** Margem de crítico; 1 é só o 20. */
    readonly margemCritico: number;
    readonly resistenciaIgnorada: ContaDto;
    /** DT de Sentidos para perceber o Posicionável instalado; `null` sem ele. */
    readonly dtPerceber: number | null;
    /** O crítico já repartido pelos tipos; vazio na Fumaça. */
    readonly danoCritico: readonly DanoTipadoDto[];
    readonly condicoes: readonly CondicaoAtaqueAgenteDto[];
}

/** Entrada de `calcularNumerosItem`. */
export interface NumerosItemCalcularDto {
    readonly agente: AgenteCalcularDto;
    /** O `calcularAgente` do mesmo agente. */
    readonly calculado: AgenteCalculadoDto;
    /** Do agente ou da loja: um que não está em `agente.itens` entra na conta sozinho. */
    readonly item: ItemAgenteDto;
}

/** Um número que a ficha mostra ao lado de um item. */
export interface NumeroItemDto {
    readonly rotulo: string;
    readonly valor: ContaDto | ContaFormulaDto;
    /** O tipo de um dano. */
    readonly tipos: readonly TipoDanoCompletoDto[];
    /** Soma em um número da ficha, no lugar de ser um. */
    readonly soma: boolean;
}

export interface NumerosItemDto {
    readonly numeros: readonly NumeroItemDto[];
    /** `null` no que não ataca. */
    readonly alcance: AlcanceEnum | null;
    /** Metros da explosão; `null` no resto. */
    readonly raio: number | null;
}

/** Entrada de `calcularNumerosFragmento`. */
export interface NumerosFragmentoCalcularDto {
    readonly agente: AgenteCalcularDto;
    /** O `calcularAgente` do mesmo agente. */
    readonly calculado: AgenteCalculadoDto;
    /** Do agente ou um que ainda não entrou: esse conta como se já estivesse na ficha. */
    readonly fragmento: FragmentoAgenteDto;
}

/** Um Dom ao lado do fragmento, com o que ele faz valendo ou não. */
export interface NumerosDomDto {
    readonly dom: DomDto;
    readonly situacao: SituacaoDomDto;
    readonly desperto: boolean;
    readonly numeros: readonly NumeroItemDto[];
    /** Alcance, duração, usos e o que mais não é um número da ficha. */
    readonly outros: DomNumerosDto;
}

export interface NumerosFragmentoDto {
    /** O fragmento como está agora: sem um Estojo inteiro só para ele, fica solto. */
    readonly uso: UsoFragmentoEnum;
    /** Energia máxima que ele tira. */
    readonly custo: number;
    readonly doms: readonly NumerosDomDto[];
}

/** O que listas e combate mostram de um agente. */
export interface AgenteResumoDto {
    readonly nivel: number;
    readonly vidaAtual: number;
    readonly vidaMaxima: number;
    readonly energiaAtual: number;
    readonly energiaMaxima: number;
    readonly defesa: number;
}

/** O agente numa lista ou num combate: o resumo, as reações, a Iniciativa e como ele está. */
export interface AgenteEmJogoDto extends AgenteResumoDto {
    readonly esquiva: number;
    readonly bloqueio: number;
    readonly destreza: number;
    /** Dados de Iniciativa além dos da Destreza. */
    readonly dadoExtraIniciativa: number;
    readonly iniciativaBonus: number;
    readonly morrendo: boolean;
    readonly machucado: boolean;
    readonly inconsciente: boolean;
    readonly sobrecarregado: boolean;
}
