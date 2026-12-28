import {
    dividirParaBaixo, montarConta, ORIGEM_AJUSTE, type ContaDto, type ModificadoresDto,
    type ParcelaDto,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum, ReacaoEnum, TipoDanoEnum } from "../enums";
import type {
    DanoRecebidoCalcularDto, DanoRecebidoDto, DefesaCalcularDto, GolpeParteDto, ReacaoCalcularDto,
    ResistenciasDto,
} from "./defesa.dtos";

const TIPOS_DANO: readonly TipoDanoEnum[] = Object.values(TipoDanoEnum);

const REACOES: Readonly<Record<ReacaoEnum, {
    readonly atributo: AtributoEnum;
    readonly origem: string;
    readonly numero: NumeroAgenteEnum;
}>> = {
    [ReacaoEnum.ESQUIVAR]: {
        atributo: AtributoEnum.DESTREZA, origem: "Destreza", numero: NumeroAgenteEnum.ESQUIVAR,
    },
    [ReacaoEnum.BLOQUEAR]: {
        atributo: AtributoEnum.VIGOR, origem: "Vigor", numero: NumeroAgenteEnum.BLOQUEAR,
    },
    [ReacaoEnum.RESISTIR]: {
        atributo: AtributoEnum.VONTADE, origem: "Vontade", numero: NumeroAgenteEnum.RESISTIR,
    },
};

/** Defesa = 10 + Nível + bônus. Fonte: docs/core/sistema-v5.0.0.md — "Defesa". */
export function calcularDefesa(dto: DefesaCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.DEFESA },
        base: [{ origem: "Base", valor: 10 }, { origem: "Nível", valor: dto.nivel }],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/** As partes da Defesa dentro de outra conta: o ajuste dela não se confunde com o da outra. */
export function listarParcelasDefesa({ parcelas }: ContaDto): readonly ParcelaDto[] {
    return parcelas.map((parcela) =>
        (parcela.origem === ORIGEM_AJUSTE ? { ...parcela, origem: "Ajuste na Defesa" } : parcela));
}

/**
 * Reação = Defesa + atributo. Ela parte das parcelas da própria Defesa: tudo que sobe a Defesa,
 * inclusive o ajuste na mão, sobe as três reações, venha de onde vier.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações".
 */
export function calcularReacao(dto: ReacaoCalcularDto): ContaDto {
    const { atributo, origem, numero } = REACOES[dto.reacao];
    return montarConta({
        alvo: { numero },
        base: [...listarParcelasDefesa(calcularDefesa(dto)), { origem, valor: dto.atributos[atributo] }],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/**
 * Soma a resistência a dano e a de cada tipo. Fonte: docs/core/sistema-v5.0.0.md — "Resistências".
 */
export function calcularResistencias(dto: ModificadoresDto): ResistenciasDto {
    const conta = (numero: NumeroAgenteEnum, tipoDano?: TipoDanoEnum): ContaDto => montarConta({
        alvo: { numero, ...(tipoDano && { tipoDano }) },
        base: [],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
        minimo: 0,
    });
    return {
        dano: conta(NumeroAgenteEnum.RESISTENCIA_DANO),
        tipos: Object.fromEntries(TIPOS_DANO.map((tipo) =>
            [tipo, conta(NumeroAgenteEnum.RESISTENCIA_TIPO, tipo)])) as ResistenciasDto["tipos"],
    };
}

/** Junta as partes de um mesmo tipo: contra a resistência, elas são uma só. */
function juntarPorTipo(partes: readonly GolpeParteDto[]): readonly GolpeParteDto[] {
    const danos = new Map<TipoDanoEnum | undefined, number>();
    for (const { dano, tipo } of partes) danos.set(tipo, (danos.get(tipo) ?? 0) + dano);
    return [...danos].map(([tipo, dano]) => ({ dano, ...(tipo && { tipo }) }));
}

/** Metade do golpe inteiro, para baixo, repartida entre as partes sem perder ponto na divisão. */
function cortarPelaMetade(partes: readonly GolpeParteDto[]): readonly GolpeParteDto[] {
    let somado = 0;
    return partes.map((parte) => {
        const antes = dividirParaBaixo(somado, 2);
        somado += parte.dano;
        return { ...parte, dano: dividirParaBaixo(somado, 2) - antes };
    });
}

/**
 * Dano que passa de um golpe. A ordem é a do livro: primeiro o que corta pela metade; depois, em
 * cada tipo do golpe, a resistência àquele tipo somada à resistência a dano; por fim, as reduções
 * fixas, que valem uma vez no golpe inteiro.
 *
 * - Num golpe de dois tipos, a resistência a dano desconta em cada parte (autor, 28/12/2026).
 * - Duas fontes de metade valem as duas, cada uma para baixo (autor, 28/12/2026).
 * - Contra Mental, só a resistência Mental reduz.
 * - Ignorar resistência age só na resistência ao tipo, nunca na resistência a dano.
 * - A Fraqueza soma o valor dela a cada golpe daquele tipo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Resistências" e "Cálculos".
 */
export function calcularDanoRecebido(dto: DanoRecebidoCalcularDto): DanoRecebidoDto {
    let reducoes = dto.reducoes ?? 0;
    const juntas = juntarPorTipo(dto.partes);
    const cortadas = Array.from({ length: dto.metades ?? 0 }).reduce(cortarPelaMetade, juntas);
    const partes = cortadas.map(({ dano, tipo }): GolpeParteDto => {
        const doTipo = tipo
            ? Math.max(0, (dto.resistencias[tipo] ?? 0) - (dto.resistenciaIgnorada ?? 0))
            : 0;
        const geral = tipo === TipoDanoEnum.MENTAL ? 0 : dto.resistenciaDano;
        const fraqueza = tipo && dano > 0 ? dto.fraquezas?.[tipo] ?? 0 : 0;
        const passa = Math.max(0, dano + fraqueza - doTipo - geral);
        const reduzido = Math.min(reducoes, passa);
        reducoes -= reduzido;
        return { dano: passa - reduzido, ...(tipo && { tipo }) };
    });
    return { total: partes.reduce((total, parte) => total + parte.dano, 0), partes };
}
