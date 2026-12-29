import type {
    AtributosCriacaoValidarDto, AtributosDto, AtributosNivelValidarDto, PontosAtributoContarDto,
    PontosAtributoDto,
} from "./atributos.dtos";
import {
    ATRIBUTOS, CUSTO_MAESTRIA, PONTOS_LIVRES_CRIACAO, TETO_ATRIBUTO, TETO_DEMAIS_ATRIBUTOS_CRIACAO,
    TETO_MAIOR_ATRIBUTO_CRIACAO,
} from "./atributos.dados";
import { CalculadorAtributos } from "./calculador-atributos";
import { calcularPontosAtributo } from "./niveis";

function somarPontos(atributos: AtributosDto): number {
    return new CalculadorAtributos({ pontos: atributos, lesoes: [] }).contarPontosUsados();
}

/** "Falta distribuir 2 pontos da criação." ou "1 ponto a mais que os dos Níveis." */
function descreverSobra(sobra: number, origem: string): string {
    const pontos = `${Math.abs(sobra)} ${Math.abs(sobra) === 1 ? "ponto" : "pontos"}`;
    return sobra > 0
        ? `Falta distribuir ${pontos} ${origem}.` : `${pontos} a mais que os ${origem}.`;
}

/** Põe o mesmo valor nos dez atributos, para os repasses de contas que só leem um ou nenhum. */
export function repetirAtributo(valor: number): AtributosDto {
    return Object.fromEntries(ATRIBUTOS.map((nome) => [nome, valor])) as AtributosDto;
}

/** Repassa ao motor um atributo já calculado, fora da ficha. */
export function converterAtributoEmDados(atributo: number): number {
    const pontos = repetirAtributo(atributo);

    return new CalculadorAtributos({ pontos, lesoes: [] }).calcularDados(ATRIBUTOS[0]);
}

/** Se os atributos cabem nos limites da criação: um até 3, e os demais, até 2. */
export function cabeNaCriacao(atributos: AtributosDto): boolean {
    const [maior, segundo] = ATRIBUTOS.map((atributo) => atributos[atributo])
        .sort((primeiro, outro) => outro - primeiro);
    return maior <= TETO_MAIOR_ATRIBUTO_CRIACAO && segundo <= TETO_DEMAIS_ATRIBUTOS_CRIACAO;
}

/**
 * Confere a distribuição da criação. Devolve os problemas em texto; vazio quando está certa.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos".
 */
export function validarAtributosCriacao(dto: AtributosCriacaoValidarDto): readonly string[] {
    const { atributos, bonus } = dto;
    const problemas: string[] = [];
    const esperado = ATRIBUTOS.length + PONTOS_LIVRES_CRIACAO + bonus.length
        + (dto.pontosExtras ?? 0);
    const soma = somarPontos(atributos);
    if (soma !== esperado) problemas.push(descreverSobra(esperado - soma, "da criação"));

    if (!cabeNaCriacao(atributos)) {
        problemas.push("Na criação, um atributo vai até 3, e os demais, até 2.");
    }
    if (ATRIBUTOS.some((atributo) => atributos[atributo] < 0)) {
        problemas.push("Na criação, nenhum atributo fica abaixo de 0.");
    }
    if (ATRIBUTOS.filter((atributo) => atributos[atributo] === 0).length > 1) {
        problemas.push("Só um atributo pode ser zerado na criação.");
    }
    return problemas;
}

/**
 * Confere os pontos gastos depois da criação: teto 6 e a soma dos Níveis, com a Maestria valendo 2
 * pontos.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Atributos", "Maestrias" e "Níveis e Melhorias de Agente".
 */
export function validarAtributosNivel(dto: AtributosNivelValidarDto): readonly string[] {
    const problemas: string[] = [];
    if (ATRIBUTOS.some((atributo) => dto.atributos[atributo] > TETO_ATRIBUTO)) {
        problemas.push(`Nenhum atributo passa de ${TETO_ATRIBUTO}.`);
    }
    if (ATRIBUTOS.some((atributo) => dto.atributos[atributo] < dto.criacao[atributo])) {
        problemas.push("Um atributo está abaixo do valor da criação.");
    }
    const gastos = somarPontos(dto.atributos) - somarPontos(dto.criacao)
        + (dto.temMaestria ? CUSTO_MAESTRIA : 0);
    const ganhos = calcularPontosAtributo(dto.nivel);
    if (gastos !== ganhos) {
        problemas.push(descreverSobra(ganhos - gastos, "dos Níveis"));
    }
    return problemas;
}

/** Repassa ao motor os pontos que o agente distribuiu e os que ele tem. */
export function contarPontosAtributo(dto: PontosAtributoContarDto): PontosAtributoDto {
    const motor = new CalculadorAtributos({ pontos: dto.atributos, lesoes: [] });

    return {
        usados: motor.contarPontosUsados(),
        previstos: motor.calcularPontosDisponiveis({
            nivel: dto.nivel,
            classe: dto.bonusCriacao,
            treinamento: dto.herdados.treinamento,
            instrutor: dto.herdados.instrutor,
            temMaestria: dto.temMaestria,
        }),
        acimaDoTeto: motor.listarAcimaTeto(),
    };
}
