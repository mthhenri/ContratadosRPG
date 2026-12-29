import type { ItemAgente } from "../equipamento";
import type { FragmentoAgente } from "../fragmentos";
import type { Agente, AgenteCalculado, TesteAgente } from "./agente-ficha";
import type {
    AtaqueAgente, AtaquePersonalizado, CondicaoAgente, ExplosivoAgente, SituacaoAtaque,
    TesteAtaque, UsoArma, UsoExplosivo,
} from "./ataque-agente";
import type {
    NumerosDomFicha, NumerosFragmento,
} from "./calculador-numeros-fragmento";
import type { NumeroItem, NumerosItem } from "./calculador-numeros-item";

// Os nomes antigos dos formatos da ficha. Cada um sai quando ninguém mais o usar.
export type AgenteCalcularDto = Agente;
export type AgenteCalculadoDto = AgenteCalculado;
export type TesteAgenteDto = TesteAgente;
export type NumeroItemDto = NumeroItem;
export type NumerosItemDto = NumerosItem;
export type NumerosDomDto = NumerosDomFicha;
export type NumerosFragmentoDto = NumerosFragmento;
export type SituacaoAtaqueDto = SituacaoAtaque;
export type TesteAtaqueAgenteDto = TesteAtaque;
export type CondicaoAtaqueAgenteDto = CondicaoAgente;
export type AtaqueAgenteCalculadoDto = AtaqueAgente;
export type ExplosivoAgenteCalculadoDto = ExplosivoAgente;

// Um agente e os números já calculados da ficha dele. As funções antigas pedem os dois juntos.
interface AgenteComNumeros {
    readonly agente: Agente;
    readonly calculado: AgenteCalculado;
}

// Entrada de `calcularAtaqueAgente`.
export interface AtaqueAgenteCalcularDto
    extends AgenteComNumeros, SituacaoAtaque, Omit<UsoArma, "armaId"> {
    // Item que ataca. Ausente no soco. A munição é a que aponta para ele.
    readonly armaId?: string;
}

// Entrada de `calcularAtaquePersonalizado`.
export interface AtaquePersonalizadoCalcularDto extends AgenteComNumeros, SituacaoAtaque {
    // O que a mesa escreveu do ataque de um item dela.
    readonly nome: string;
    readonly ataque: Omit<AtaquePersonalizado, "nome">;

    // Alvo adjacente (Queima-Roupa).
    readonly adjacente?: boolean;
}

// Entrada de `calcularExplosivoAgente`.
export interface ExplosivoAgenteCalcularDto
    extends AgenteComNumeros, SituacaoAtaque, UsoExplosivo {}

// Entrada de `calcularNumerosItem`.
export interface NumerosItemCalcularDto extends AgenteComNumeros {
    // Do agente ou da loja: um que não está em `agente.itens` entra na conta sozinho.
    readonly item: ItemAgente;
}

// Entrada de `calcularNumerosFragmento`.
export interface NumerosFragmentoCalcularDto extends AgenteComNumeros {
    // Do agente ou um que ainda não entrou: esse conta como se já estivesse na ficha.
    readonly fragmento: FragmentoAgente;
}

// Os dois formatos abaixo usam `/** */` porque a documentação da API copia o texto deles.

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
