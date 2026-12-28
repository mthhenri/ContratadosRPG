import { converterAtributoEmDados } from "../atributos";
import { dividirParaBaixo, type BonusDto, type DadoDto } from "../comum";
import {
    AtributoEnum, FuncaoBaseEnum, ModuloFragmentoEnum, NumeroAgenteEnum, PatenteEnum,
} from "../enums";
import { LIMITE_LESOES_MORTAIS } from "../estado/lesoes.dados";
import type { AposentadoriaAvaliarDto, LegadoDto } from "./carreira.dtos";
import { obterOrdemPatente } from "./patentes";

const DINHEIRO_POR_PRESTIGIO = 250;

/**
 * Se o corpo ou a mente obrigam o agente a se aposentar. É conferido na Base, depois dos
 * tratamentos.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Aposentadoria".
 */
export function avaliarAposentadoria(
    dto: AposentadoriaAvaliarDto,
): { readonly corpo: boolean; readonly mente: boolean } {
    return {
        corpo: dto.mortaisAtivas >= LIMITE_LESOES_MORTAIS,
        mente: dto.traumasSemTratamento > dto.limiteTraumas,
    };
}

/** Dinheiro que um funcionário da Base deixa ao sucessor. */
export function calcularDinheiroSucessor(prestigio: number): number {
    return Math.max(0, prestigio) * DINHEIRO_POR_PRESTIGIO;
}

/** Nível da função na Base pela patente: de 1, no Veterano, a 5, no Líder. Abaixo disso, 0. */
export function calcularNivelFuncao(patente: PatenteEnum): number {
    return Math.max(0, obterOrdemPatente(patente) - obterOrdemPatente(PatenteEnum.VETERANO) + 1);
}

const EFEITO_POR_NIVEL: Readonly<Record<FuncaoBaseEnum, readonly number[]>> = {
    /** % de desconto na categoria. */
    [FuncaoBaseEnum.FORNECEDOR_ESPECIALIZADO]: [10, 20, 30, 40, 50],
    /** Valor fixo de dano ou de cura por rolagem. */
    [FuncaoBaseEnum.TECNICO_AVANCADO]: [2, 4, 7, 10, 15],
    /** Bônus nos testes contra a criatura; a metade em ataque e reação. */
    [FuncaoBaseEnum.ANALISTA_DE_INTELIGENCIA]: [1, 2, 3, 4, 5],
    /** Missões de espera até poder ser chamado de novo. */
    [FuncaoBaseEnum.VETERANO_DE_COMBATE]: [7, 6, 5, 4, 3],
    /** % de desconto em modificação. */
    [FuncaoBaseEnum.CONSULTOR_DE_ARMAMENTO]: [10, 20, 30, 40, 50],
    /** Desconto em D$ por prótese. */
    [FuncaoBaseEnum.CIRURGIAO_PRIVADO]: [100, 200, 300, 400, 500],
    /** Pontos de atributo extras na criação. */
    [FuncaoBaseEnum.INSTRUTOR_DE_ESQUADRAO]: [1, 1, 2, 2, 3],
};

/**
 * O número que a função dá em cada nível. Duas funções iguais não somam: vale a de maior nível.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Tornar-se Funcionário".
 */
export function obterEfeitoFuncao(funcao: FuncaoBaseEnum, nivel: number): number {
    return nivel <= 0 ? 0 : EFEITO_POR_NIVEL[funcao][Math.min(5, nivel) - 1];
}

/**
 * O preço com o desconto do Fornecedor Especializado ou do Consultor de Armamento. Quem compra diz
 * se o item é da categoria escolhida.
 */
export function calcularPrecoComFuncao(
    preco: number,
    funcao: FuncaoBaseEnum.FORNECEDOR_ESPECIALIZADO | FuncaoBaseEnum.CONSULTOR_DE_ARMAMENTO,
    nivel: number,
): number {
    return dividirParaBaixo(preco * (100 - obterEfeitoFuncao(funcao, nivel)), 100);
}

/** O que o Analista soma contra a criatura da missão: inteiro no teste, metade no resto. */
export function calcularBonusAnalista(
    nivel: number,
): { readonly teste: number; readonly ataqueOuReacao: number } {
    const teste = obterEfeitoFuncao(FuncaoBaseEnum.ANALISTA_DE_INTELIGENCIA, nivel);
    return { teste, ataqueOuReacao: dividirParaBaixo(teste, 2) };
}

/** Pontos de atributo que quem Sai da Fundação dá ao sucessor, da patente Agente ao Líder. */
const PONTOS_TREINAMENTO: readonly number[] = [0, 0, 1, 2, 2, 3, 3, 4];

export const TREINAMENTO_MAXIMO = Math.max(...PONTOS_TREINAMENTO);
export const INSTRUTOR_MAXIMO =
    Math.max(...EFEITO_POR_NIVEL[FuncaoBaseEnum.INSTRUTOR_DE_ESQUADRAO]);

/** Fonte: docs/core/sistema-v5.0.0.md — "Sair da Fundação". */
export function calcularPontosTreinamento(patente: PatenteEnum): number {
    return PONTOS_TREINAMENTO[obterOrdemPatente(patente)];
}

/** Módulo do Fragmento da carne de um Experimento, pela patente. */
const MODULO_DA_CARNE: Readonly<Record<PatenteEnum, ModuloFragmentoEnum>> = {
    [PatenteEnum.AGENTE]: ModuloFragmentoEnum.VII,
    [PatenteEnum.OPERADOR]: ModuloFragmentoEnum.VII,
    [PatenteEnum.EXPERIENTE]: ModuloFragmentoEnum.VII,
    [PatenteEnum.VETERANO]: ModuloFragmentoEnum.VI,
    [PatenteEnum.FORCA_TAREFA]: ModuloFragmentoEnum.V,
    [PatenteEnum.FORCA_TAREFA_ESPECIAL]: ModuloFragmentoEnum.IV,
    [PatenteEnum.OPERACOES_ESPECIAIS]: ModuloFragmentoEnum.III,
    [PatenteEnum.LIDER_OPERACIONAL]: ModuloFragmentoEnum.II,
};

/** Fonte: docs/core/sistema-v5.0.0.md — "Contido ou Exterminado". */
export function obterModuloDaCarne(patente: PatenteEnum): ModuloFragmentoEnum {
    return MODULO_DA_CARNE[patente];
}

/** Dados que o sucessor de um Experimento soma nos Testes de Medo. */
export const DADOS_MEDO_AMALDICOADO = 1;
/** Amaldiçoado pelo Passado, no que muda um número da ficha. */
export const BONUS_AMALDICOADO: readonly BonusDto[] = [
    { origem: "Amaldiçoado pelo Passado", valor: 2, numero: NumeroAgenteEnum.LIMITE_TRAUMAS },
];

const { INTELECTO, MEDICINA, SOCIAL, SENTIDOS } = AtributoEnum;

/** Os doze legados, na ordem do D12. Os três sem número não mudam conta nenhuma. */
export const LEGADOS: readonly LegadoDto[] = [
    { nome: "Ainda de Pé", resistirCondicoes: 2 },
    { nome: "Alguém Vai Pagar", testeAtaque: 2 },
    { nome: "Encarando a Morte", defesa: 2 },
    { nome: "Inquebrável", resistenciaDano: 2 },
    {
        nome: "Sem Tempo para Chorar",
        testes: { atributos: [INTELECTO, MEDICINA, SOCIAL], valor: 2 },
    },
    { nome: "Além do Limite", limiteGasto: 2 },
    { nome: "Ninguém Mais Morre Hoje", dadosMorrendo: 1 },
    { nome: "Não Pode Ser em Vão" },
    { nome: "Olhos Sempre Abertos", testes: { atributos: [SENTIDOS], valor: 2 }, iniciativa: 3 },
    { nome: "O Peso da Perda", danoAtaque: 2 },
    { nome: "Brasas de Esperança" },
    { nome: "Em Nome de Quem Caiu" },
];

/** Energia que cada colega recupera na hora com as Brasas de Esperança. */
export function calcularEnergiaBrasas(nivel: number): number {
    return 2 + nivel;
}

/** Dados que quem morre rola: os de Vontade, no mínimo 1, em D12. */
export function calcularDadosLegado(vontade: number): DadoDto {
    return { quantidade: Math.max(1, converterAtributoEmDados(vontade)), faces: 12 };
}

/**
 * O que um legado muda na ficha de cada colega. O que age só no ataque ou em um teste
 * específico fica em `LEGADOS`.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "O que Sobrou da Vontade".
 */
export function listarBonusLegado(d12: number): readonly BonusDto[] {
    const legado = LEGADOS[d12 - 1];
    if (!legado) throw new RangeError(`Resultado de D12 inválido: ${d12}`);
    const { nome: origem, defesa, resistenciaDano, limiteGasto, testes, iniciativa } = legado;
    return [
        { origem, valor: defesa ?? 0, numero: NumeroAgenteEnum.DEFESA },
        { origem, valor: resistenciaDano ?? 0, numero: NumeroAgenteEnum.RESISTENCIA_DANO },
        { origem, valor: limiteGasto ?? 0, numero: NumeroAgenteEnum.LIMITE_GASTO },
        { origem, valor: iniciativa ?? 0, numero: NumeroAgenteEnum.VALOR_INICIATIVA },
        ...(testes?.atributos ?? []).map((atributo) => ({
            origem, valor: testes!.valor, numero: NumeroAgenteEnum.VALOR_TESTE, atributo,
        })),
    ].filter(({ valor }) => valor !== 0);
}
