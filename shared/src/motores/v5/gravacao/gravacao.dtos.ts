import type { AmplificadorAgenteDto } from "../amplificadores";
import type { AtributosDto, PontosHerdadosDto } from "../atributos";
import type { AjusteDto, BonusDto, FormulaDto } from "../comum";
import type {
    AlcanceEnum, ArquetipoEnum, AtributoEnum, CicatrizEnum, ClasseEnum, CondicaoEnum,
    HabilidadeEnum, ItemEnum, MaestriaEnum, ModificacaoEnum, MomentoHabilidadeEnum, PatenteEnum,
    PenalidadeEnergiaEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import type { ItemAgenteDto, TipoDanoCompletoDto } from "../equipamento";
import type { LesaoDto, MarcaSanidadeDto } from "../estado";
import type { AgenteResumoDto } from "../ficha";
import type { FragmentoAgenteDto } from "../fragmentos";
import type { EfeitoAtivoDto, MutacaoDto, UsoHabilidadeDto } from "../habilidades";
import type { EscolhaPerdida } from "../preparador/atualizador-ficha";

/** Tudo que mora numa lista da ficha tem código próprio, criado por quem o pôs. */
export interface ComCodigoDto {
    readonly id: string;
}

export interface AgenteFormacaoDto {
    readonly classe: ClasseEnum;
    /** `null` nos Experimentos, que abdicam do arquétipo. */
    readonly arquetipo: ArquetipoEnum | null;
}

/** A palavra, a frase que a explica e a habilidade dela, com um estágio por Fortificação. */
export interface AgentePersonalidadeDto {
    readonly palavra: string;
    readonly significado: string;
    readonly estagios: readonly { readonly custo: number; readonly texto: string }[];
}

export interface AgenteOrigemDto {
    readonly nome: string;
    /** Os assuntos da Área. */
    readonly area: readonly string[];
    /** A Área que Amaldiçoado pelo Passado dá. */
    readonly areaExtra?: readonly string[];
    readonly cicatriz: { readonly tipo: CicatrizEnum; readonly texto: string } | null;
}

/** Bônus de um conteúdo inventado na mesa. A origem é o nome dele. */
export type BonusPersonalizadoDto = Omit<BonusDto, "origem">;

/** Habilidade inventada na mesa: o texto e os números moram na ficha. */
export interface HabilidadePersonalizadaDto {
    readonly nome: string;
    readonly texto: string;
    readonly custo: number | null;
    readonly momento: MomentoHabilidadeEnum | null;
    readonly bonus: readonly BonusPersonalizadoDto[];
    /** A Peculiaridade do Experimento. */
    readonly peculiaridade?: boolean;
}

/** Uma habilidade da ficha: do livro, só pelo código, ou inventada. */
export interface AgenteHabilidadeDto extends ComCodigoDto {
    readonly habilidade?: HabilidadeEnum;
    readonly personalizado?: HabilidadePersonalizadaDto;
    /** Nível da melhoria com que ela veio; ausente em quem a ganhou de outro jeito. */
    readonly nivel?: number;
}

export interface ItemPersonalizadoDto {
    readonly nome: string;
    readonly texto: string;
    readonly peso: number;
    readonly custo: number;
    /** Valem só com o item em uso e inteiro. */
    readonly bonus: readonly BonusPersonalizadoDto[];
    /** Só em quem ataca. */
    readonly ataque?: {
        readonly atributo: AtributoEnum;
        readonly dano: FormulaDto;
        readonly tipo: TipoDanoCompletoDto | null;
        readonly alcance: AlcanceEnum;
    };
}

/** Um item da ficha: do livro, só pelo código, ou inventado. */
export interface AgenteItemDto extends Omit<ItemAgenteDto, "item"> {
    readonly item?: ItemEnum;
    readonly personalizado?: ItemPersonalizadoDto;
    /** O nome que o agente dá a ele. */
    readonly apelido?: string;
    /** Cenas da munição, ou usos do item, já gastos da unidade aberta. */
    readonly gastos?: number;
    /** Veio no equipamento inicial. */
    readonly inicial?: boolean;
    /** Modificação Improvisada: sai no fim da cena. */
    readonly improvisada?: {
        readonly modificacao: ModificacaoEnum; readonly empilhamentos: number;
    };
    /** Passou do limite da Patente no fim da missão, e o agente ficou com ele. */
    readonly irregular?: boolean;
}

/** O que o jogador escreve e marca num fragmento. As contas só usam o que vem de fora daqui. */
export interface AgenteFragmentoDto extends FragmentoAgenteDto {
    readonly nome?: string;
    /** Escolhida na extração: é o único uso em que o Dom dele vale. */
    readonly forma?: FormaFragmentoDto;
    /** O gatilho e o jeito do Dom, escritos a partir da criatura. */
    readonly efeito?: string;
    readonly fome?: string;
    readonly exigencia?: string;
    /** Só volta a aceitar a Fome depois do próximo descanso longo. */
    readonly exigenciaQuebrada?: boolean;
    /** Usos do Fenômeno nesta cena. */
    readonly usosCena?: number;
}

export type FormaFragmentoDto = Exclude<
    UsoFragmentoEnum, UsoFragmentoEnum.SOLTO | UsoFragmentoEnum.NO_ESTOJO
>;

export interface AgenteAmplificadorDto extends ComCodigoDto, AmplificadorAgenteDto {
    /** Do segundo em diante, cada uso na cena pede o 1D6. */
    readonly usosCena?: number;
}

/** Uma condição sofrida. Machucado e Sobrecarregado são contas, e não entram aqui. */
export interface AgenteCondicaoDto extends ComCodigoDto {
    readonly condicao: Exclude<
        CondicaoEnum, CondicaoEnum.MACHUCADO | CondicaoEnum.SOBRECARREGADO
    >;
    /** Nas condições de dano e no Corroído. */
    readonly acumulos?: number;
    /** Corroído: o tipo do golpe que o aplicou. */
    readonly tipoDano?: TipoDanoEnum;
    /** Condição de dano: as faces do dado de cada acúmulo. */
    readonly faces?: number;
    /** DT para sair dela. */
    readonly dt?: number;
    /** Quantos fins de turno do agente faltam para ela sair sozinha. */
    readonly turnos?: number;
    /** Sai sozinha no fim da cena. */
    readonly ateFimDaCena?: boolean;
}

/** Um efeito em vigor. Sem `turnos`, ele dura até o fim da cena. */
export interface AgenteEfeitoDto extends ComCodigoDto, EfeitoAtivoDto {
    /** Quantos inícios de turno do agente faltam. */
    readonly turnos?: number;
}

/** Um item tomado, com o efeito em vigor. */
export interface AgenteItemAtivoDto extends ComCodigoDto {
    readonly item: ItemEnum;
    readonly turnos?: number;
    /** Anestesia: o dano que espera o fim dela. */
    readonly dano?: number;
    /** Analgésico: a lesão que ele suprime. */
    readonly lesaoId?: string;
}

/** Quantas vezes algo já foi usado. O código é o da habilidade, do livro ou da ficha. */
export interface AgenteUsoDto extends ComCodigoDto {
    readonly turno: number;
    readonly cena: number;
}

/** Um golpe de um combo. Sem item, é o soco. */
export interface AgenteGolpeDto extends ComCodigoDto {
    readonly itemId?: string;
    /** Escudo arremessado no lugar de golpear. */
    readonly arremesso?: boolean;
    readonly habilidades: readonly UsoHabilidadeDto[];
}

/** Uma sequência de golpes guardada para usar de novo. */
export interface AgenteComboDto extends ComCodigoDto {
    readonly nome: string;
    readonly golpes: readonly AgenteGolpeDto[];
}

/** Uma rolagem guardada para repetir: o nome dela e a expressão. */
export interface AgenteRolagemSalvaDto extends ComCodigoDto {
    readonly nome: string;
    readonly expressao: string;
}

/** Um ataque dentro de uma combinação. Sem item, é o soco. */
export interface AgentePassoAtaqueDto extends ComCodigoDto {
    readonly tipo: "ATAQUE";
    readonly itemId?: string;
    readonly arremesso?: boolean;
    readonly habilidades: readonly UsoHabilidadeDto[];
    /** Os códigos das da mesa e da Personalidade, que não são do livro. */
    readonly daMesa?: readonly string[];
    /** Dados a mais ou a menos no teste. */
    readonly dados?: number;
}

export interface AgentePassoTesteDto extends ComCodigoDto {
    readonly tipo: "TESTE";
    readonly atributo: AtributoEnum;
    readonly nome?: string;
    readonly dt?: number;
    readonly dados?: number;
    readonly bonus?: number;
    readonly habilidades?: readonly UsoHabilidadeDto[];
    readonly daMesa?: readonly string[];
}

export interface AgentePassoRolagemDto extends ComCodigoDto {
    readonly tipo: "ROLAGEM";
    readonly expressao: string;
    readonly nome?: string;
    readonly habilidades?: readonly UsoHabilidadeDto[];
    readonly daMesa?: readonly string[];
}

/** Uma habilidade usada sozinha, só pelo custo e pelo efeito dela. */
export interface AgentePassoHabilidadeDto extends ComCodigoDto {
    readonly tipo: "HABILIDADE";
    /** O do livro, o da ficha ou o da Personalidade. */
    readonly codigo: string;
}

export type AgentePassoDto =
    | AgentePassoAtaqueDto
    | AgentePassoTesteDto
    | AgentePassoRolagemDto
    | AgentePassoHabilidadeDto;

/** O que o agente faz sempre, na ordem. */
export interface AgenteCombinacaoDto extends ComCodigoDto {
    readonly nome: string;
    readonly passos: readonly AgentePassoDto[];
}

/** O que o jogador decidiu. */
export interface AgenteEscolhasDto {
    readonly formacao: AgenteFormacaoDto;
    readonly nivel: number;
    /** Pontos do agente, sem lesões nem ajustes. */
    readonly atributos: AtributosDto;
    readonly pontosHerdados: PontosHerdadosDto;
    readonly maestria: MaestriaEnum | null;
    /** A condição a que o Organismo Teimoso deixa imune. */
    readonly condicaoMaestria: CondicaoEnum | null;
    readonly personalidade: AgentePersonalidadeDto | null;
    readonly origem: AgenteOrigemDto | null;
    readonly habilidades: readonly AgenteHabilidadeDto[];
    readonly mutacoes: readonly (ComCodigoDto & MutacaoDto)[];
    readonly itens: readonly AgenteItemDto[];
    readonly fragmentos: readonly AgenteFragmentoDto[];
    readonly amplificadores: readonly AgenteAmplificadorDto[];
    readonly combos: readonly AgenteComboDto[];
    /** As combinações salvas. A ficha guardada antes delas não tem o campo. */
    readonly rolagensSalvas?: readonly AgenteRolagemSalvaDto[];
    /**
     * As combinações com passos. `combos` e `rolagensSalvas` são o jeito de antes: continuam sendo
     * lidos, e passam para cá na primeira mudança.
     */
    readonly combinacoes?: readonly AgenteCombinacaoDto[];
}

/** O que muda no jogo. */
export interface AgenteEstadoDto {
    readonly vidaAtual: number;
    readonly energiaAtual: number;
    /** Energia já gasta no turno, contra o limite de gasto. */
    readonly gastoTurno: number;
    /** O turno do agente está em andamento. */
    readonly emTurno: boolean;
    /** Insolação: a ação padrão do próximo turno, ou a deste, está perdida. */
    readonly acaoPadraoPerdida: "PROXIMO" | "AGORA" | null;
    /** Pontos de Fúria (Musculatura de Impacto). */
    readonly furia: number;
    /** Carapaça Excessiva: sai antes da Vida e some no fim da cena. */
    readonly vidaExtra: number;
    /** Memória Perfeita: os D20 guardados. */
    readonly dadosGuardados: readonly (ComCodigoDto & { readonly valor: number })[];
    readonly usos: readonly AgenteUsoDto[];
    /** Energéticos usados desde o último descanso longo. */
    readonly energeticosDia: number;
    readonly dinheiro: number;
    readonly divida: number;
    readonly prestigio: number;
    /** A patente que o agente tem hoje, que não cai na hora em que o Prestígio cai. */
    readonly patente: PatenteEnum;
    readonly segundaChanceUsada: boolean;
    readonly condicoes: readonly AgenteCondicaoDto[];
    /** Em Morrendo, depois de um crítico no teste. */
    readonly acordado: boolean;
    /** DT do próximo teste de Morrendo. Fica até o fim da cena; `null` quando não houve queda. */
    readonly dtMorrendo: number | null;
    readonly lesoes: readonly LesaoDto[];
    readonly marcasSanidade: readonly MarcaSanidadeDto[];
    readonly fobiaPresente: boolean;
    readonly habitoPendente: boolean;
    readonly penalidadesEnergia: readonly (ComCodigoDto & {
        readonly penalidade: PenalidadeEnergiaEnum;
    })[];
    readonly emAnomaliaBiologica: boolean;
    readonly sustentoMentalAtivo: boolean;
    /** Arrancou um fragmento da carne: até o fim do dia, não impõe outro nela. */
    readonly rejeicaoBiologica: boolean;
    readonly machucadoRemovido: boolean;
    readonly amaldicoado: boolean;
    readonly posCargaVital: boolean;
    /** A Carga Vital acabou nesta cena: o cansaço dela vai até o fim da próxima. */
    readonly cargaVitalNestaCena: boolean;
    readonly efeitos: readonly AgenteEfeitoDto[];
    readonly itensAtivos: readonly AgenteItemAtivoDto[];
    readonly legados: readonly (ComCodigoDto & { readonly resultado: number })[];
}

/** Um ajuste na mão. O código é o do número: há no máximo um por número. */
export interface AgenteAjusteDto extends ComCodigoDto, AjusteDto {
    readonly motivo?: string;
    /** Postos pela API, com quem pediu e a hora em que ela recebeu. */
    readonly autorId?: number;
    readonly autorNome?: string;
    readonly data?: string;
}

/** `historia` e `anotacoes` são só do dono e do mestre. */
export interface AgenteTextosDto {
    readonly aparencia: string;
    readonly historia: string;
    readonly anotacoes: string;
}

/**
 * A ficha 5.0.0 inteira. Guarda escolhas, estado e ajustes, nunca um total: os números saem de
 * `montarAgente` e `calcularAgente` a cada leitura.
 */
export interface AgenteFichaDto {
    /** O formato em que ela foi guardada. O motor da ficha a leva até o de hoje. */
    readonly formato: number;
    readonly nome: string;
    readonly cor: string | null;
    readonly escolhas: AgenteEscolhasDto;
    readonly estado: AgenteEstadoDto;
    readonly ajustes: readonly AgenteAjusteDto[];
    readonly textos: AgenteTextosDto;
    /** O que saiu do jogo sem substituto. Não entra em conta nenhuma. */
    readonly paraResolver: readonly EscolhaPerdida[];
}

/** O que vai no JSONB: a ficha sem o que tem coluna própria. */
export type AgenteDadosDto = Omit<AgenteFichaDto, "nome" | "cor">;

/** Troca o valor de uma parte única. */
export interface MudancaDefinirDto {
    readonly tipo: "DEFINIR";
    readonly parte: string;
    readonly valor: unknown;
}

/** Soma uma diferença: "tirou 12", e não "ficou 40". */
export interface MudancaSomarDto {
    readonly tipo: "SOMAR";
    readonly parte: string;
    /** Numa lista, o elemento e o campo dele. */
    readonly id?: string;
    readonly campo?: string;
    readonly diferenca: number;
}

/** Põe um elemento no fim da lista, ou no lugar do que tem o mesmo código. */
export interface MudancaPorDto {
    readonly tipo: "POR";
    readonly parte: string;
    readonly elemento: ComCodigoDto;
}

/** Troca campos de um elemento. `null` apaga o campo. */
export interface MudancaAlterarDto {
    readonly tipo: "ALTERAR";
    readonly parte: string;
    readonly id: string;
    readonly campos: Readonly<Record<string, unknown>>;
}

export interface MudancaTirarDto {
    readonly tipo: "TIRAR";
    readonly parte: string;
    readonly id: string;
}

/** Nova ordem da lista. Quem não está em `ids` fica no fim. */
export interface MudancaOrdenarDto {
    readonly tipo: "ORDENAR";
    readonly parte: string;
    readonly ids: readonly string[];
}

export type MudancaDto =
    | MudancaDefinirDto | MudancaSomarDto | MudancaPorDto | MudancaAlterarDto | MudancaTirarDto
    | MudancaOrdenarDto;

/** Entrada de `assinarMudancas`. */
export interface MudancasAssinarDto {
    readonly mudancas: readonly MudancaDto[];
    readonly autorId: number;
    readonly autorNome: string;
    readonly data: string;
}

export interface FichaAgenteCriarDto {
    readonly ficha: AgenteFichaDto;
}

/** Entrada de `assinarFichaAgente`: a ficha nova e quem a está criando. */
export interface FichaAgenteAssinarDto {
    readonly ficha: AgenteFichaDto;
    readonly autorId: number;
    readonly autorNome: string;
    readonly data: string;
}

/** De qual ficha da 4.1.4 uma cópia veio, e quando (m14-02). */
export interface FichaCopiaOrigemDto {
    readonly fichaId: number;
    readonly data: string;
}

export interface FichaAgenteRecuperadaDto {
    readonly id: number;
    readonly usuarioId: number;
    readonly campanhaId: number | null;
    readonly imagemUrl: string | null;
    readonly podeEditar: boolean;
    readonly revisao: number;
    /** Só numa ficha trazida da 4.1.4. */
    readonly copiaDe: FichaCopiaOrigemDto | null;
    readonly resumo: AgenteResumoDto;
    readonly ficha: AgenteFichaDto;
}

/** A ficha da 4.1.4 a trazer. */
export interface FichaAgenteCopiaCriarDto {
    readonly fichaId: number;
}

/** Uma ficha da 4.1.4 que dá para trazer, com a cópia dela, se já houver uma. */
export interface FichaAgenteOriginalResumoDto {
    readonly id: number;
    readonly nome: string;
    readonly cor: string | null;
    readonly imagemUrl: string | null;
    readonly campanhaNome: string | null;
    readonly nivel: number;
    /** Com os nomes novos. `null` no Civil, que não vem. */
    readonly formacao: AgenteFormacaoDto | null;
    readonly copia: { readonly id: number; readonly data: string } | null;
}

/** Uma gravação pedida: as mudanças e a revisão que a tela tinha. */
export interface FichaAgenteAlterarDto {
    readonly id: number;
    /** Criado na tela: o mesmo envio repetido vale uma vez. */
    readonly codigo: string;
    readonly revisao: number;
    readonly mudancas: readonly MudancaDto[];
}

/** Uma gravação feita. */
export interface FichaAgenteRevisaoDto {
    readonly revisao: number;
    /** A revisão que a tela de quem mudou tinha. */
    readonly revisaoBase: number;
    readonly codigo: string;
    readonly autorId: number;
    readonly autorNome: string;
    readonly data: string;
    readonly mudancas: readonly MudancaDto[];
    /** A revisão a que a ficha voltou, quando a gravação foi uma volta. */
    readonly revisaoRestaurada?: number;
}

/** O que mudou desde a revisão de quem pediu. */
export interface FichaAgenteRevisoesDto {
    readonly id: number;
    /** A revisão da ficha depois de tudo que está em `revisoes`. */
    readonly revisao: number;
    /** Os números da API nessa revisão, para a tela conferir os seus. */
    readonly resumo: AgenteResumoDto;
    /** `null` quando faltam revisões demais: a tela abre a ficha de novo. */
    readonly revisoes: readonly FichaAgenteRevisaoDto[] | null;
}

export interface FichaAgenteRevisoesListarDto {
    readonly id: number;
    readonly depoisDe: number;
}

export interface FichaAgenteHistoricoListarDto {
    readonly id: number;
    /** Só as revisões anteriores a esta; ausente, das mais novas. */
    readonly antesDe?: number;
}

export interface FichaAgenteRestaurarDto {
    readonly id: number;
    readonly codigo: string;
    /** O ponto a que a ficha volta. */
    readonly revisao: number;
}
