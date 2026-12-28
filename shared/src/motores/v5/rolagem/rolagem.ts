import { sortearDado } from "../comum";
import { CriterioRolagemEnum } from "../enums";
import { lerTeste, montarRolagemTeste } from "../testes";
import type {
    DadoRoladoDto, FormulaRoladaDto, FormulaRolarDto, SorteioDado, TesteRoladoDto, TesteRolarDto,
} from "./rolagem.dtos";

function montarTesteRolado(
    { dados, valorFixo, margemCritico }: TesteRolarDto, rolados: readonly number[],
): TesteRoladoDto {
    const { criterio } = montarRolagemTeste(dados);
    return {
        dados, valorFixo, margemCritico, rolados, criterio,
        ...lerTeste({ rolados, criterio, valorFixo, margemCritico }),
    };
}

/**
 * Rola um teste: os D20, o que vale, o crítico e o valor fixo.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Testes" e "Crítico".
 */
export function rolarTeste(
    dto: TesteRolarDto, sortear: SorteioDado = sortearDado,
): TesteRoladoDto {
    const { quantidade } = montarRolagemTeste(dto.dados);
    return montarTesteRolado(dto, Array.from({ length: quantidade }, () => sortear(20)));
}

/** Memória Perfeita: o teste não é rolado, e o resultado do dado é o valor guardado. */
export function usarDadoGuardado(dto: TesteRolarDto, valor: number): TesteRoladoDto {
    const rolado = montarTesteRolado({ ...dto, dados: 1 }, [valor]);
    return { ...rolado, dados: dto.dados };
}

/**
 * Segunda Chance: mais 1D20, como se ele estivesse no teste desde o início. Com 0
 * dados ou menos, em vez disso ela descarta o pior que saiu, e a regra segue com os que sobram.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Especialista".
 */
export function usarSegundaChance(
    teste: TesteRoladoDto, sortear: SorteioDado = sortearDado,
): TesteRoladoDto {
    const { criterio, margemCritico, rolados, valorFixo } = teste;
    const pior = rolados.indexOf(Math.min(...rolados));
    const novos = criterio === CriterioRolagemEnum.PIOR
        ? rolados.filter((_, indice) => indice !== pior) : [...rolados, sortear(20)];
    return {
        ...teste, rolados: novos,
        ...lerTeste({ rolados: novos, criterio, valorFixo, margemCritico }),
    };
}

/** Mimado: troca um dos dados do teste. */
export function rerolarDadoTeste(
    teste: TesteRoladoDto, indice: number, sortear: SorteioDado = sortearDado,
): TesteRoladoDto {
    const rolados = teste.rolados.map((dado, posicao) => (posicao === indice ? sortear(20) : dado));
    const { criterio, margemCritico, valorFixo } = teste;
    return { ...teste, rolados, ...lerTeste({ rolados, criterio, valorFixo, margemCritico }) };
}

function somarRolados(
    dados: readonly DadoRoladoDto[], fixo: number, maximizada?: boolean,
): FormulaRoladaDto {
    /** Um valor fixo negativo não transforma dano nem cura em número abaixo de 0. */
    const total = Math.max(0, dados.reduce((soma, { valor }) => soma + valor, fixo));
    return { dados, fixo, total, ...(maximizada && { maximizada }) };
}

/**
 * Rola um dano ou uma cura. O crítico põe todos os dados no máximo, e o valor fixo não muda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Crítico".
 */
export function rolarFormula(
    { formula, maximizar }: FormulaRolarDto, sortear: SorteioDado = sortearDado,
): FormulaRoladaDto {
    const dados = formula.dados.flatMap(({ quantidade, faces }) =>
        Array.from({ length: quantidade }, (): DadoRoladoDto =>
            ({ faces, valor: maximizar ? faces : sortear(faces) })));
    return somarRolados(dados, formula.fixo, maximizar);
}

/** Troca um dado que já saiu, e o novo vale. */
export function rerolarDadoFormula(
    rolada: FormulaRoladaDto, indice: number, sortear: SorteioDado = sortearDado,
): FormulaRoladaDto {
    const dados = rolada.dados.map((dado, posicao) => (posicao === indice
        ? { faces: dado.faces, valor: sortear(dado.faces), rerolado: true } : dado));
    return somarRolados(dados, rolada.fixo, rolada.maximizada);
}

/** Junta outra rolagem na mesma conta, como o dano furtivo no dano da arma. */
export function juntarRoladas(
    primeira: FormulaRoladaDto, segunda: FormulaRoladaDto,
): FormulaRoladaDto {
    return somarRolados(
        [...primeira.dados, ...segunda.dados], primeira.fixo + segunda.fixo, primeira.maximizada,
    );
}
