import { AtributoEnum } from "../enums";

// O que sobra da vontade de quem morreu, até o fim da missão.
export interface Legado {
    readonly nome: string;

    // Valor somado nos testes destes atributos.
    readonly testes?: { readonly atributos: readonly AtributoEnum[]; readonly valor: number };

    readonly testeAtaque?: number;
    readonly danoAtaque?: number;
    readonly defesa?: number;
    readonly resistenciaDano?: number;
    readonly limiteGasto?: number;
    readonly iniciativa?: number;

    // Valor nos testes para resistir a condições.
    readonly resistirCondicoes?: number;

    // Dados nos testes de Morrendo e nos de tirar alguém de Morrendo.
    readonly dadosMorrendo?: number;
}

const { INTELECTO, MEDICINA, SENTIDOS, SOCIAL } = AtributoEnum;

// Os doze, na ordem do D12. Os três sem número não mudam conta nenhuma.
//
// Livro: "O que Sobrou da Vontade".
export const LEGADOS: readonly Legado[] = [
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
