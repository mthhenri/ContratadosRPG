import type { AtributosDto } from "../atributos";
import type { ContaDto, DadoDto, FormulaDto, ModificadoresDto } from "../comum";
import type { DescansoEnum, HabilidadeEnum, ItemEnum, LocalDescansoEnum } from "../enums";

/** Entrada de `calcularUnidadesDescanso`. */
export interface UnidadesDescansoCalcularDto extends ModificadoresDto {
    readonly nivel: number;
    /** Vigor já com as lesões Mortais. */
    readonly vigor: number;
}

/** O que cada 1× de descanso recupera. */
export interface UnidadesDescansoDto {
    readonly energia: ContaDto;
    readonly vida: ContaDto;
}

/** Entrada de `calcularMultiplicadoresDescanso`. */
export interface DescansoMultiplicadoresCalcularDto {
    readonly tipo: DescansoEnum;
    readonly insalubre?: boolean;
    readonly confortavel?: boolean;
    /** Na Base. Já inclui o ambiente Confortável. */
    readonly local?: LocalDescansoEnum;
    readonly interrompido?: boolean;
    readonly equipamentoDescanso?: boolean;
    /** Uma refeição por descanso. */
    readonly refeicao?: ItemEnum;
}

export interface MultiplicadoresDescansoDto {
    readonly energia: number;
    readonly vida: number;
}

/** Uma barra da ficha antes de recuperar. */
export interface RecuperacaoCalcularDto {
    readonly atual: number;
    readonly maxima: number;
    readonly unidade: number;
    readonly multiplicador: number;
}

/** Quanto um Energético recupera e por quantos turnos. */
export interface EnergeticoDto {
    readonly multiplicador: number;
    readonly turnos: number;
}

/** O que um item de cura faz. */
export interface ItemCuraDto {
    readonly dados: DadoDto;
    /** Vezes que a Medicina soma na cura. */
    readonly multiplicadorMedicina: number;
    /** DT do teste de Medicina; `null` quando o livro não dá uma. */
    readonly dt: number | null;
    /** O que o item dá no teste para tirar alguém de Morrendo. */
    readonly testeMorrendo?: { readonly dados: number; readonly valor: number };
}

/** Entrada de `calcularCura`. */
export interface CuraCalcularDto {
    readonly item: ItemEnum;
    /** Atributos de quem usa o item. */
    readonly atributos: AtributosDto;
    /** Habilidades usadas nesta cura. */
    readonly habilidades?: readonly HabilidadeEnum[];
    /** Esterilizante Medicinal gasto junto. */
    readonly esterilizante?: boolean;
    /** Falhou no teste de Medicina. */
    readonly falha?: boolean;
}

/** Entrada de `listarBonusItensAtivos`. */
export interface BonusItensAtivosListarDto {
    /** Itens com o efeito em vigor. */
    readonly itens: readonly ItemEnum[];
    readonly nivel: number;
    /** Atributos de quem recebeu o item. */
    readonly atributos: AtributosDto;
    /** A Carga Vital acabou, e o fim da cena seguinte ainda não chegou. */
    readonly posCargaVital?: boolean;
}

/** Um item tomado, que age por alguns turnos. */
export interface ItemTomadoDto {
    /** Turnos que ele dura: rolados ou, sem dados, fixos. */
    readonly duracao: FormulaDto;
    /** Turnos de Cansado quando ele acaba. */
    readonly cansado: number;
    /** Conta no fim do turno do agente, e não no começo. */
    readonly noFimDoTurno?: boolean;
}
