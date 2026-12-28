import { dividirParaBaixo, montarConta, type ContaDto, type ModificadoresDto } from "../comum";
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
        base: [...calcularDefesa(dto).parcelas, { origem, valor: dto.atributos[atributo] }],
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
 * Dano que passa de um golpe. A ordem é a do livro: primeiro o que corta pela metade; depois, cada
 * parte contra a resistência do seu tipo; por fim, o que vale uma vez no golpe inteiro: a
 * resistência a dano, que não age no Mental, e as reduções fixas.
 *
 * - Ignorar resistência age só na resistência ao tipo, nunca na resistência a dano.
 * - A Fraqueza soma o valor dela a cada golpe daquele tipo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Resistências" e "Cálculos".
 */
export function calcularDanoRecebido(dto: DanoRecebidoCalcularDto): DanoRecebidoDto {
    let resistenciaDano = dto.resistenciaDano;
    let reducoes = dto.reducoes ?? 0;
    const inteiras = dto.metade ? cortarPelaMetade(dto.partes) : dto.partes;
    const partes = inteiras.map(({ dano, tipo }): GolpeParteDto => {
        let passa = dano;
        if (tipo && passa > 0) {
            const resistencia = (dto.resistencias[tipo] ?? 0) - (dto.resistenciaIgnorada ?? 0);
            passa = Math.max(0, passa + (dto.fraquezas?.[tipo] ?? 0) - Math.max(0, resistencia));
        }
        if (tipo !== TipoDanoEnum.MENTAL) {
            const barrado = Math.min(resistenciaDano, passa);
            resistenciaDano -= barrado;
            passa -= barrado;
        }
        const reduzido = Math.min(reducoes, passa);
        reducoes -= reduzido;
        return { dano: passa - reduzido, ...(tipo && { tipo }) };
    });
    return { total: partes.reduce((total, parte) => total + parte.dano, 0), partes };
}
