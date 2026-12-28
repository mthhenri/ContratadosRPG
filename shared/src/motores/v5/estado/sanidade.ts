import { ATRIBUTOS } from "../atributos";
import {
    type BonusDto, type ContaDto, type ModificadoresDto, montarConta,
} from "../comum";
import {
    MagnitudeMorteEnum, ModificadorMorteEnum, NivelAmeacaEnum, NumeroAgenteEnum, PesoCenaEnum,
} from "../enums";
import type {
    MarcaSanidadeDto, MorteDtCalcularDto, SanidadeEfeitoCalcularDto, SanidadeEfeitoDto,
    TesteMedoAvaliarDto,
} from "./estado.dtos";

export interface PesoCenaDto {
    readonly nome: string;
    readonly dt: number;
    /** Corte no limite de gasto diante do gatilho. */
    readonly corte: number;
}

/** Fonte: docs/core/sistema-v5.0.0.md — "Teste de Medo". */
export const PESOS_CENA: Readonly<Record<PesoCenaEnum, PesoCenaDto>> = {
    [PesoCenaEnum.INQUIETANTE]: { nome: "Inquietante", dt: 15, corte: 0 },
    [PesoCenaEnum.PERTURBADORA]: { nome: "Perturbadora", dt: 20, corte: 0 },
    [PesoCenaEnum.TRAUMATICA]: { nome: "Traumática", dt: 25, corte: 1 },
    [PesoCenaEnum.DEVASTADORA]: { nome: "Devastadora", dt: 30, corte: 2 },
    [PesoCenaEnum.AVASSALADORA]: { nome: "Avassaladora", dt: 35, corte: 4 },
    [PesoCenaEnum.INCONCEBIVEL]: { nome: "Inconcebível", dt: 40, corte: 6 },
};

/**
 * Peso padrão de ver uma criatura pela primeira vez. A Nula não pede teste. O Mestre pode mudar um
 * degrau.
 */
export const PESO_POR_AMEACA: Readonly<Record<NivelAmeacaEnum, PesoCenaEnum | null>> = {
    [NivelAmeacaEnum.NULA]: null,
    [NivelAmeacaEnum.BAIXA]: PesoCenaEnum.INQUIETANTE,
    [NivelAmeacaEnum.MEDIA]: PesoCenaEnum.PERTURBADORA,
    [NivelAmeacaEnum.ALTA]: PesoCenaEnum.TRAUMATICA,
    [NivelAmeacaEnum.EXTREMA]: PesoCenaEnum.DEVASTADORA,
    [NivelAmeacaEnum.CATASTROFICA]: PesoCenaEnum.AVASSALADORA,
    [NivelAmeacaEnum.APOCALIPTICA]: PesoCenaEnum.INCONCEBIVEL,
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Lidando com a Morte". */
export const DT_MAGNITUDE_MORTE: Readonly<Record<MagnitudeMorteEnum, number>> = {
    [MagnitudeMorteEnum.IRRELEVANTE]: 15,
    [MagnitudeMorteEnum.PERIFERICA]: 20,
    [MagnitudeMorteEnum.OPERACIONAL]: 25,
    [MagnitudeMorteEnum.PESSOAL]: 30,
    [MagnitudeMorteEnum.IMPORTANTE]: 35,
};
export const DT_MODIFICADOR_MORTE: Readonly<Record<ModificadorMorteEnum, number>> = {
    [ModificadorMorteEnum.BRUTAL]: 5,
    [ModificadorMorteEnum.ABANDONO]: 10,
    [ModificadorMorteEnum.CULPADO]: 15,
    [ModificadorMorteEnum.SACRIFICIO_HEROICO]: -5,
    [ModificadorMorteEnum.METAMORFOSE]: 10,
};
export const DT_MAXIMA_MORTE = 40;
export const CUSTO_TRATAMENTO_TRAUMA = 300;
/** Falhar por isto ou mais já cria o Trauma. */
const FALHA_GRAVE_MEDO = 10;

/** DT do Teste de Medo no fim da cena em que alguém morreu. */
export function calcularDtMorte({ magnitude, modificadores = [] }: MorteDtCalcularDto): number {
    const soma = modificadores.reduce(
        (total, modificador) => total + DT_MODIFICADOR_MORTE[modificador],
        DT_MAGNITUDE_MORTE[magnitude],
    );
    return Math.min(DT_MAXIMA_MORTE, soma);
}

/** Peso que corresponde a uma DT: o maior que ela alcança. Abaixo de 15, o menor. */
export function obterPesoPorDt(dt: number): PesoCenaEnum {
    return Object.values(PesoCenaEnum)
        .filter((peso) => PESOS_CENA[peso].dt <= dt)
        .at(-1) ?? PesoCenaEnum.INQUIETANTE;
}

/**
 * O que o agente ganha no Teste de Medo: nada, um Medo ou um Trauma.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Medo" e "Trauma".
 */
export function avaliarTesteMedo(dto: TesteMedoAvaliarDto): MarcaSanidadeDto["tipo"] | null {
    const falta = dto.dt - dto.resultado;
    if (falta <= 0) return null;
    return falta >= FALHA_GRAVE_MEDO || dto.jaTemMedo || dto.falhaViraTrauma ? "TRAUMA" : "MEDO";
}

/**
 * O que os gatilhos presentes tiram: 1 dado, ou 2 com dois ou mais gatilhos, e só o maior corte. O
 * Experimento perde 1 dado a mais diante de um Medo ou Trauma. A Fobia da Cicatriz conta como um
 * gatilho, sem corte.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Vários Gatilhos" e "Experimentos".
 */
export function calcularEfeitoSanidade(dto: SanidadeEfeitoCalcularDto): SanidadeEfeitoDto {
    const presentes = dto.marcas.filter(({ presente, suprimido }) =>
        presente && suprimido !== "TUDO");
    const comDado = presentes.filter(({ suprimido }) => suprimido !== "DADO").length;
    const gatilhos = Math.min(2, comDado + (dto.fobiaPresente ? 1 : 0));
    const extra = dto.ehExperimento && comDado > 0 ? 1 : 0;
    const cortes = presentes.filter(({ tratado }) => !tratado)
        .map(({ peso }) => PESOS_CENA[peso].corte);
    return { dados: 0 - gatilhos - extra, corte: Math.max(0, ...cortes) };
}

/** Os dados perdidos diante dos gatilhos, em todos os testes. */
export function listarBonusSanidade(dto: SanidadeEfeitoCalcularDto): readonly BonusDto[] {
    const { dados } = calcularEfeitoSanidade(dto);
    if (dados === 0) return [];
    return ATRIBUTOS.map((atributo) => ({
        origem: "Medo ou Trauma", valor: dados, numero: NumeroAgenteEnum.DADOS_TESTE, atributo,
    }));
}

/** Entrada de `calcularLimiteTraumas`. */
export interface LimiteTraumasCalcularDto extends ModificadoresDto {
    readonly vontade: number;
    readonly ehExperimento?: boolean;
}

/**
 * Traumas não tratados que o agente suporta: Vontade + 1, ou Vontade − 1 num Experimento.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Trauma" e "Experimentos".
 */
export function calcularLimiteTraumas(dto: LimiteTraumasCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.LIMITE_TRAUMAS },
        base: [
            { origem: "Vontade", valor: dto.vontade },
            dto.ehExperimento
                ? { origem: "Experimento", valor: -1 }
                : { origem: "Base", valor: 1 },
        ],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
        minimo: 0,
    });
}

/** Traumas que contam para o limite. */
export function contarTraumasSemTratamento(marcas: readonly MarcaSanidadeDto[]): number {
    return marcas.filter(({ tipo, tratado }) => tipo === "TRAUMA" && !tratado).length;
}
