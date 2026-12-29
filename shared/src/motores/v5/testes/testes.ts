import { ATRIBUTOS, type Atributos } from "../atributos";
import { BaseAgente, dividirParaBaixo, montarConta, type ContaDto } from "../comum";
import { NumeroAgenteEnum } from "../enums";
import { CalculadorTestes } from "./calculador-testes";
import type {
    DeslocamentoCalcularDto, DtAtributoCalcularDto, DtPersonagemCalcularDto, IniciativaCalcularDto,
    IniciativaParticipanteDto, PercepcaoCalcularDto, PercepcaoDto, TesteCalcularDto,
} from "./testes.dtos";

// O que uma modificação de condição soma na DT, por empilhamento. Livro: "DTs de Atributos".
const DT_POR_EMPILHAMENTO = [0, 2, 5];

/** Nada na compra, +2 no 2º empilhamento e +5 no 3º. */
export function obterBonusDtEmpilhamento(empilhamentos: number): number {
    const bonus = DT_POR_EMPILHAMENTO[empilhamentos - 1];

    if (bonus === undefined) throw new RangeError(`Empilhamento inválido: ${empilhamentos}`);

    return bonus;
}

// Daqui para baixo, as funções antigas: cada uma só chama o motor e sai quando ninguém mais a usar.

/** Monta o agente de um teste para entregar ao motor. */
function criarBase({ nivel, atributos, bonus, ajustes }: TesteCalcularDto): BaseAgente {
    return new BaseAgente(nivel, atributos, { bonus, ajustes });
}

/** Põe o mesmo valor nos dez atributos, para a conta que só lê um ou nenhum. */
function repetirAtributo(valor: number): Atributos {
    return Object.fromEntries(ATRIBUTOS.map((atributo) => [atributo, valor])) as Atributos;
}

/** Repassa ao motor o agente, para saber quantos dados um teste rola. */
export function calcularDadosTeste(dto: TesteCalcularDto): ContaDto {
    return new CalculadorTestes(criarBase(dto)).calcularDados(dto.atributo);
}

/** Repassa ao motor o agente, para saber o que soma depois da rolagem. */
export function calcularValorTeste(dto: TesteCalcularDto): ContaDto {
    return new CalculadorTestes(criarBase(dto)).calcularValorFixo(dto.atributo);
}

/** Repassa ao motor o agente, para saber a DT de um atributo. */
export function calcularDtAtributo(dto: DtAtributoCalcularDto): ContaDto {
    return new CalculadorTestes(criarBase(dto)).calcularDt(dto.atributo);
}

/** Repassa ao motor o Nível, para saber a DT de personagem. */
export function calcularDtPersonagem(
    { nivel, bonus, ajustes }: DtPersonagemCalcularDto,
): ContaDto {
    const agente = new BaseAgente(nivel, repetirAtributo(0), { bonus, ajustes });

    return new CalculadorTestes(agente).calcularDtPersonagem();
}

/** Repassa ao motor os Sentidos, para saber até onde o agente percebe. */
export function calcularPercepcao({ sentidos, ...entrada }: PercepcaoCalcularDto): PercepcaoDto {
    const agente = new BaseAgente(0, repetirAtributo(sentidos));

    return new CalculadorTestes(agente).calcularPercepcao(entrada);
}

// Daqui para baixo, o que espera a vez dos motores de Combate (a Iniciativa) e de Deslocamento.

/**
 * Quantos D6 a Iniciativa rola: o valor da Destreza, sem conversão, e os dados de outras fontes.
 * Com Destreza 0 ou negativa, só rolam os dados de fora, e eles não tiram o agente do fim da
 * rodada.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações".
 */
export function calcularDadosIniciativa(dto: IniciativaCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.DADOS_INICIATIVA },
        base: [{ origem: "Destreza", valor: Math.max(0, dto.destreza) }],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/**
 * Quantos dados da Iniciativa o agente pode rerolar: até os Sentidos, uma vez cada dado, seja da
 * Destreza ou de fora. Vale o novo resultado, mesmo se for pior.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações".
 */
export function calcularRerolagensIniciativa(dados: number, sentidos: number): number {
    return Math.max(0, Math.min(dados, sentidos));
}

/** O que soma no resultado da Iniciativa, depois dos dados. */
export function calcularValorIniciativa(
    { bonus, ajustes }: Omit<IniciativaCalcularDto, "destreza">,
): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.VALOR_INICIATIVA }, base: [], bonus, ajustes,
    });
}

/**
 * Ordena a rodada: Destreza 0 ou negativa vai para o fim; depois valem o resultado, a Destreza e,
 * entre um jogador e outro ser, o jogador. Dois jogadores ainda empatados ficam na ordem em que
 * chegaram, e a mesa decide.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Combate: Iniciativa e Reações".
 */
export function ordenarIniciativa(
    participantes: readonly IniciativaParticipanteDto[],
): readonly IniciativaParticipanteDto[] {
    return [...participantes].sort((primeiro, segundo) =>
        Number(primeiro.destreza <= 0) - Number(segundo.destreza <= 0)
        || segundo.resultado - primeiro.resultado
        || segundo.destreza - primeiro.destreza
        || Number(segundo.ehJogador) - Number(primeiro.ehJogador));
}

/**
 * Deslocamento por ação de movimento: 8, 9 ou 10 m pela Destreza, mais os bônus. Lento e Furtivo
 * cortam pela metade, cada um.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Deslocamento" e "Entrar em Furtivo".
 */
export function calcularDeslocamento(dto: DeslocamentoCalcularDto): ContaDto {
    const alvo = { numero: NumeroAgenteEnum.DESLOCAMENTO };
    const metros = dto.destreza <= 0 ? 8 : dto.destreza <= 4 ? 9 : 10;
    const inteiro = montarConta({
        alvo, base: [{ origem: "Destreza", valor: metros }], bonus: dto.bonus, minimo: 0,
    });
    const parcelas = [...inteiro.parcelas];
    let { total } = inteiro;
    const cortar = (origem: string): void => {
        const metade = dividirParaBaixo(total, 2);
        parcelas.push({ origem, valor: metade - total });
        total = metade;
    };
    if (dto.lento) cortar("Lento");
    if (dto.furtivo) cortar("Furtivo");
    return montarConta({ alvo, base: parcelas, ajustes: dto.ajustes });
}
