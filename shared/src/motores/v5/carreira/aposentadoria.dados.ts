import type { BonusDto as Bonus } from "../comum";
import { FuncaoBaseEnum, ModuloFragmentoEnum, NumeroAgenteEnum, PatenteEnum } from "../enums";

// O que um funcionário da Base deixa ao sucessor por ponto de Prestígio.
export const DINHEIRO_POR_PRESTIGIO = 250;

// O número que cada função dá, do nível 1 ao 5. Livro: "Tornar-se Funcionário".
export const EFEITO_POR_NIVEL: Readonly<Record<FuncaoBaseEnum, readonly number[]>> = {
    // % de desconto na categoria.
    [FuncaoBaseEnum.FORNECEDOR_ESPECIALIZADO]: [10, 20, 30, 40, 50],

    // Valor fixo de dano ou de cura por rolagem.
    [FuncaoBaseEnum.TECNICO_AVANCADO]: [2, 4, 7, 10, 15],

    // Bônus nos testes contra a criatura. Em ataque e reação, vale a metade.
    [FuncaoBaseEnum.ANALISTA_DE_INTELIGENCIA]: [1, 2, 3, 4, 5],

    // Missões de espera até poder ser chamado de novo.
    [FuncaoBaseEnum.VETERANO_DE_COMBATE]: [7, 6, 5, 4, 3],

    // % de desconto em modificação.
    [FuncaoBaseEnum.CONSULTOR_DE_ARMAMENTO]: [10, 20, 30, 40, 50],

    // Desconto em D$ por prótese.
    [FuncaoBaseEnum.CIRURGIAO_PRIVADO]: [100, 200, 300, 400, 500],

    // Pontos de atributo extras na criação.
    [FuncaoBaseEnum.INSTRUTOR_DE_ESQUADRAO]: [1, 1, 2, 2, 3],
};

// O que cada patente deixa ao sucessor.
export interface DeixadoPatente {
    // Pontos de atributo de quem Sai da Fundação. Livro: "Sair da Fundação".
    readonly pontosTreinamento: number;

    // Módulo do Fragmento da carne de um Experimento. Livro: "Contido ou Exterminado".
    readonly moduloCarne: ModuloFragmentoEnum;
}

export const DEIXADO_POR_PATENTE: Readonly<Record<PatenteEnum, DeixadoPatente>> = {
    [PatenteEnum.AGENTE]: { pontosTreinamento: 0, moduloCarne: ModuloFragmentoEnum.VII },
    [PatenteEnum.OPERADOR]: { pontosTreinamento: 0, moduloCarne: ModuloFragmentoEnum.VII },
    [PatenteEnum.EXPERIENTE]: { pontosTreinamento: 1, moduloCarne: ModuloFragmentoEnum.VII },
    [PatenteEnum.VETERANO]: { pontosTreinamento: 2, moduloCarne: ModuloFragmentoEnum.VI },
    [PatenteEnum.FORCA_TAREFA]: { pontosTreinamento: 2, moduloCarne: ModuloFragmentoEnum.V },
    [PatenteEnum.FORCA_TAREFA_ESPECIAL]: {
        pontosTreinamento: 3, moduloCarne: ModuloFragmentoEnum.IV,
    },
    [PatenteEnum.OPERACOES_ESPECIAIS]: {
        pontosTreinamento: 3, moduloCarne: ModuloFragmentoEnum.III,
    },
    [PatenteEnum.LIDER_OPERACIONAL]: { pontosTreinamento: 4, moduloCarne: ModuloFragmentoEnum.II },
};

// O máximo que cada um pode dar de pontos de atributo a um sucessor.
export const TREINAMENTO_MAXIMO = Math.max(
    ...Object.values(DEIXADO_POR_PATENTE).map(({ pontosTreinamento }) => pontosTreinamento),
);
export const INSTRUTOR_MAXIMO = Math.max(
    ...EFEITO_POR_NIVEL[FuncaoBaseEnum.INSTRUTOR_DE_ESQUADRAO],
);

// Dados que o sucessor de um Experimento soma nos Testes de Medo.
export const DADOS_MEDO_AMALDICOADO = 1;

// Amaldiçoado pelo Passado, no que muda um número da ficha.
export const BONUS_AMALDICOADO: readonly Bonus[] = [
    { origem: "Amaldiçoado pelo Passado", valor: 2, numero: NumeroAgenteEnum.LIMITE_TRAUMAS },
];
