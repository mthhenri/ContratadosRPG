import { repetirAtributo } from "../atributos";
import { CalculadorIniciativa, limitarRerolagens } from "../combate/calculador-iniciativa";
import { ordenarRodada } from "../combate/ordem-rodada";
import { BaseAgente, type ContaDto } from "../comum";
import { CalculadorDeslocamento } from "../deslocamento/calculador-deslocamento";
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

/** Repassa ao motor a Destreza, para saber quantos metros o agente anda. */
export function calcularDeslocamento(
    { destreza, lento, furtivo, bonus, ajustes }: DeslocamentoCalcularDto,
): ContaDto {
    const agente = new BaseAgente(0, repetirAtributo(destreza), { bonus, ajustes });

    return new CalculadorDeslocamento(agente).calcularMetros({ lento, furtivo });
}

/** Repassa ao motor a Destreza, para saber quantos D6 a Iniciativa rola. */
export function calcularDadosIniciativa(
    { ajustes, bonus, destreza }: IniciativaCalcularDto,
): ContaDto {
    const agente = new BaseAgente(0, repetirAtributo(destreza), { bonus, ajustes });

    return new CalculadorIniciativa(agente).calcularDados();
}

/** Repassa ao motor os dados e os Sentidos, para saber quantos podem ser rolados de novo. */
export function calcularRerolagensIniciativa(dados: number, sentidos: number): number {
    return limitarRerolagens(dados, sentidos);
}

/** Repassa ao motor os bônus, para saber o que soma depois dos dados da Iniciativa. */
export function calcularValorIniciativa(
    modificadores: Omit<IniciativaCalcularDto, "destreza">,
): ContaDto {
    const agente = new BaseAgente(0, repetirAtributo(0), modificadores);

    return new CalculadorIniciativa(agente).calcularValor();
}

/** Repassa ao motor quem está na rodada, para saber a ordem. */
export function ordenarIniciativa(
    participantes: readonly IniciativaParticipanteDto[],
): readonly IniciativaParticipanteDto[] {
    return ordenarRodada(participantes);
}
