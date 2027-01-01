import { LimiteCreditoEnum, PatenteEnum } from "../enums";

// O que uma patente libera para o agente.
export interface Patente {
    readonly patente: PatenteEnum;
    readonly nome: string;

    // O Prestígio em que ela começa.
    readonly prestigioMinimo: number;

    // Até quantos empilhamentos cada modificação pode ter.
    readonly empilhamentos: number;

    // Quantas vagas cada item tem. Cada empilhamento ocupa uma.
    readonly vagas: number;

    // O valor de um salário, em dinheiro.
    readonly salario: number;

    // O padrão de gasto civil que a Fundação cobre.
    readonly limiteCredito: LimiteCreditoEnum;
}

// Da patente mais baixa para a mais alta.
//
// Livro: "Patentes e Limite de Modificações" e "Salário e Limite de Crédito".
export const PATENTES: readonly Patente[] = [
    {
        patente: PatenteEnum.AGENTE, nome: "Agente", prestigioMinimo: 0,
        empilhamentos: 1, vagas: 2, salario: 1000, limiteCredito: LimiteCreditoEnum.BAIXO,
    },
    {
        patente: PatenteEnum.OPERADOR, nome: "Operador", prestigioMinimo: 3,
        empilhamentos: 1, vagas: 4, salario: 1500, limiteCredito: LimiteCreditoEnum.MEDIO,
    },
    {
        patente: PatenteEnum.EXPERIENTE, nome: "Experiente", prestigioMinimo: 6,
        empilhamentos: 1, vagas: 6, salario: 2000, limiteCredito: LimiteCreditoEnum.CONFORTAVEL,
    },
    {
        patente: PatenteEnum.VETERANO, nome: "Veterano", prestigioMinimo: 12,
        empilhamentos: 2, vagas: 6, salario: 2800, limiteCredito: LimiteCreditoEnum.ALTO,
    },
    {
        patente: PatenteEnum.FORCA_TAREFA, nome: "Força Tarefa", prestigioMinimo: 21,
        empilhamentos: 2, vagas: 8, salario: 3600, limiteCredito: LimiteCreditoEnum.ELEVADO,
    },
    {
        patente: PatenteEnum.FORCA_TAREFA_ESPECIAL, nome: "Força Tarefa Especial", prestigioMinimo: 33,
        empilhamentos: 2, vagas: 10, salario: 4200, limiteCredito: LimiteCreditoEnum.PRESTIGIADO,
    },
    {
        patente: PatenteEnum.OPERACOES_ESPECIAIS, nome: "Operações Especiais", prestigioMinimo: 48,
        empilhamentos: 3, vagas: 10, salario: 5000, limiteCredito: LimiteCreditoEnum.EXCLUSIVO,
    },
    {
        patente: PatenteEnum.LIDER_OPERACIONAL, nome: "Líder Operacional", prestigioMinimo: 66,
        empilhamentos: 3, vagas: 12, salario: 6000, limiteCredito: LimiteCreditoEnum.IRRESTRITO,
    },
];

// O que uma faixa do Limite de Crédito paga.
export interface FaixaCredito {
    readonly limite: LimiteCreditoEnum;
    readonly nome: string;
    readonly vidaCivil: string;
    readonly emMissao: string;
    readonly quemPaga: string;
}

// Da faixa mais baixa para a mais alta.
//
// Livro: "Salário e Limite de Crédito".
export const FAIXAS_CREDITO: readonly FaixaCredito[] = [
    {
        limite: LimiteCreditoEnum.BAIXO, nome: "Baixo",
        vidaCivil: "Quarto alugado, transporte público",
        emMissao: "Ônibus de viagem, pensão, refeição",
        quemPaga: "Gorjeta a porteiro, garçom, funcionário",
    },
    {
        limite: LimiteCreditoEnum.MEDIO, nome: "Médio",
        vidaCivil: "Apartamento simples, carro popular",
        emMissao: "Voo nacional marcado, hotel comum, carro alugado",
        quemPaga: "Informante de rua, entrada em evento pago",
    },
    {
        limite: LimiteCreditoEnum.CONFORTAVEL, nome: "Confortável",
        vidaCivil: "Apartamento bom, plano de saúde particular",
        emMissao: "Voo nacional na hora, hotel bom, van alugada",
        quemPaga: "Perito, advogado, detetive particular",
    },
    {
        limite: LimiteCreditoEnum.ALTO, nome: "Alto",
        vidaCivil: "Bairro nobre, carro de alto padrão",
        emMissao: "Voo internacional, hotel de luxo",
        quemPaga: "Funcionário de balcão (cartório, delegacia, hospital)",
    },
    {
        limite: LimiteCreditoEnum.ELEVADO, nome: "Elevado",
        vidaCivil: "Casa própria com segurança",
        emMissao: "Imóvel ou galpão alugado na missão, barco",
        quemPaga: "Gerente de empresa, segurança privada por um dia",
    },
    {
        limite: LimiteCreditoEnum.PRESTIGIADO, nome: "Prestigiado",
        vidaCivil: "Propriedade privada, clubes fechados",
        emMissao: "Helicóptero ou avião fretado",
        quemPaga: "Autoridade local, entrada em evento fechado",
    },
    {
        limite: LimiteCreditoEnum.EXCLUSIVO, nome: "Exclusivo",
        vidaCivil: "Vida de magnata",
        emMissao: "Fechar um local inteiro para o esquadrão",
        quemPaga: "Imprensa local, testemunha que esquece o que viu",
    },
    {
        limite: LimiteCreditoEnum.IRRESTRITO, nome: "Irrestrito",
        vidaCivil: "Qualquer luxo civil",
        emMissao: "Qualquer gasto civil",
        quemPaga: "Qualquer um que se compra com dinheiro",
    },
];

export const DEFINICAO_CREDITO = "O padrão de gasto civil que a Fundação cobre, sem custo para você, "
    + "enquanto você estiver a serviço.";

// As regras do crédito nas palavras do livro, para a janela da ficha.
export const REGRAS_CREDITO: readonly { readonly titulo: string; readonly texto: string }[] = [
    {
        titulo: "Dentro do limite.",
        texto: "Um gasto civil que cabe na sua faixa ou numa faixa abaixo é coberto: diga o que faz "
            + "e siga em frente, sem contas.",
    },
    {
        titulo: "Acima do limite.",
        texto: "A Fundação não cobre. O caminho é Pedir Apoio à Fundação (taxa e sigilo) ou "
            + "desistir.",
    },
    {
        titulo: "Não cobre",
        texto: "nada que exista na Loja da Fundação; armas, Munição, Explosivos e Proteções; "
            + "Fragmentos; taxas e dívidas com a Fundação. O crédito nunca vira Dinheiro (D$).",
    },
    {
        titulo: "Não se soma.",
        texto: "Cada gasto usa o limite de quem paga; o esquadrão não junta faixas.",
    },
    {
        titulo: "É emprestado.",
        texto: "O que o crédito paga pertence à Fundação: não entra no inventário como equipamento, "
            + "não é vendido e fica para trás ao fim da missão.",
    },
    {
        titulo: "Deixa rastro.",
        texto: "Todo gasto fica registrado no nome que você usa. Quem procurar, acha.",
    },
    {
        titulo: "Caindo de patente.",
        texto: "Durante a segunda chance, o crédito continua o da patente atual.",
    },
    {
        titulo: "Irrestrito",
        texto: "tem um teto: o crédito nunca paga o que exporia a Fundação, como comprar uma "
            + "empresa, um jornal ou uma eleição.",
    },
];
