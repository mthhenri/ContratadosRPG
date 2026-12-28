import type { AtributosDto, PontosHerdadosDto } from "../atributos";
import type { ContaDto } from "../comum";
import type {
    AtributoEnum, ComecoAgenteEnum, PassoCriacaoEnum, PatenteEnum, SituacaoNovoAgenteEnum,
} from "../enums";
import type { AgenteFichaDto, AgenteFormacaoDto } from "../gravacao";

export interface MembroEsquadraoDto {
    readonly nivel: number;
    readonly prestigio: number;
}

/** O que se decide ao criar um agente. Não vai para a ficha, que só guarda o resultado. */
export interface AgenteCriacaoDto {
    readonly formacao: AgenteFormacaoDto;
    readonly comeco: ComecoAgenteEnum;
    /** Os membros ativos, sem quem está saindo. */
    readonly esquadrao: readonly MembroEsquadraoDto[];
    readonly situacao: SituacaoNovoAgenteEnum;
    /** O Nível e o Prestígio ditos pelo Mestre. */
    readonly escolhido: MembroEsquadraoDto;
    readonly pontosHerdados: PontosHerdadosDto;
    /** O que o antecessor deixou em dinheiro. */
    readonly dinheiroHerdado: number;
    /** O atributo de cada ponto do arquétipo; `null` enquanto o jogador não escolhe. */
    readonly bonus: readonly (AtributoEnum | null)[];
    /** Pontos livres em cada atributo. −1 é o ponto base passado para outro. */
    readonly pontosLivres: AtributosDto;
    /** Pontos que os Níveis deram a cada atributo. */
    readonly pontosNiveis: AtributosDto;
    /** A soma dos 4D4; `null` antes de rolar. */
    readonly dadosDinheiro: number | null;
}

/** Quantos pontos já saíram e quantos há. */
export interface PontosGastosDto {
    readonly usados: number;
    readonly total: number;
}

export interface AgenteCriacaoCalculadaDto {
    readonly nivel: number;
    readonly prestigio: number;
    readonly patente: PatenteEnum;
    /** Sucessor de um Experimento contido. */
    readonly amaldicoado: boolean;
    /** Os pontos do arquétipo já escolhidos. */
    readonly bonus: readonly AtributoEnum[];
    readonly atributosCriacao: AtributosDto;
    readonly atributos: AtributosDto;
    readonly pontosLivres: PontosGastosDto;
    readonly pontosNiveis: PontosGastosDto;
    /** Os que valem: quem começa do zero não tem. */
    readonly pontosHerdados: PontosHerdadosDto;
    /** Tudo com que o agente começa, antes de gastar. */
    readonly dinheiro: ContaDto;
}

/** Entrada de `aplicarCriacao`. */
export interface AgenteCriacaoAplicarDto {
    readonly ficha: AgenteFichaDto;
    readonly antes: AgenteCriacaoDto;
    readonly depois: AgenteCriacaoDto;
}

/** Entrada de `listarPendencias`. */
export interface AgenteCriacaoConferirDto {
    readonly ficha: AgenteFichaDto;
    readonly criacao: AgenteCriacaoDto;
}

/** O que uma ficha já criada ainda não tem. */
export interface FaltasFichaDto {
    /** Quantas ainda entram pelos Níveis. */
    readonly habilidades: number;
    /** Só nos Experimentos. */
    readonly peculiaridade: boolean;
    readonly personalidade: boolean;
    readonly origem: boolean;
}

/** Algo que falta ou que não fecha. Nenhuma impede de criar a ficha. */
export interface PendenciaCriacaoDto {
    readonly passo: PassoCriacaoEnum;
    readonly texto: string;
}
