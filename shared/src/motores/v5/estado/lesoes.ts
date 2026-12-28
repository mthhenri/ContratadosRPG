import { ATRIBUTOS_FISICOS, ATRIBUTOS_MENTAIS } from "../atributos/atributos.dados";
import type { BonusDto } from "../comum";
import type { AtributoEnum, GrauLesaoEnum } from "../enums";
import { CalculadorLesoes } from "./calculador-lesoes";
import type {
    EfeitoLesaoDto, LesaoDto, LesaoGolpeCalcularDto, ProteseCustoCalcularDto,
} from "./estado.dtos";

/** Atributos que um golpe pode lesionar: mentais no dano Mental, físicos nos outros. */
export function listarAtributosLesao(danoMental: boolean): readonly AtributoEnum[] {
    return danoMental ? ATRIBUTOS_MENTAIS : ATRIBUTOS_FISICOS;
}

// Daqui para baixo, as funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Repassa ao motor o golpe, para saber que lesão ele causa. */
export function calcularLesaoGolpe(
    { dano, vidaMaxima }: LesaoGolpeCalcularDto,
): GrauLesaoEnum | null {
    return new CalculadorLesoes([]).calcularGrau(dano, vidaMaxima);
}

/** Repassa ao motor uma lesão, para saber o grau que ela pesa agora. */
export function obterGrauVigente(lesao: LesaoDto): GrauLesaoEnum {
    return new CalculadorLesoes([lesao]).obterGrauVigente(lesao);
}

/** Repassa ao motor uma lesão, para saber o que ela tira agora. */
export function obterEfeitoLesao(lesao: LesaoDto): EfeitoLesaoDto {
    return new CalculadorLesoes([lesao]).calcularEfeito(lesao);
}

/** Repassa ao motor as lesões, para saber o que elas mudam nos testes e no limite de gasto. */
export function listarBonusLesoes(lesoes: readonly LesaoDto[]): readonly BonusDto[] {
    return new CalculadorLesoes(lesoes).listarBonus();
}

/** Repassa ao motor as lesões, para saber o peso das próteses. */
export function calcularPesoProteses(lesoes: readonly LesaoDto[]): number {
    return new CalculadorLesoes(lesoes).calcularPesoProteses();
}

/** Repassa ao motor a lesão nova, para juntá-la às que o agente já tem. */
export function adicionarLesao(
    lesoes: readonly LesaoDto[], nova: LesaoDto,
): readonly LesaoDto[] {
    return new CalculadorLesoes(lesoes).adicionarLesao(nova);
}

/** Repassa ao motor as lesões, para contar as Mortais ativas. */
export function contarMortaisAtivas(lesoes: readonly LesaoDto[]): number {
    return new CalculadorLesoes(lesoes).contarMortais();
}

/** Repassa ao motor a prótese, para saber o preço dela. */
export function calcularCustoProtese(
    { grau, tipo, nivelCirurgiao = 0 }: ProteseCustoCalcularDto,
): number | null {
    return new CalculadorLesoes([]).calcularCusto(grau, tipo, nivelCirurgiao);
}
