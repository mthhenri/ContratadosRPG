import { converterAtributoEmDados, NOME_ATRIBUTO } from "../atributos";
import { dividirParaBaixo, montarConta, type ContaDto } from "../comum";
import { AlcanceEnum, CriterioRolagemEnum, NumeroAgenteEnum } from "../enums";
import type {
    DeslocamentoCalcularDto, DtAtributoCalcularDto, DtPersonagemCalcularDto, IniciativaCalcularDto,
    IniciativaParticipanteDto, PercepcaoCalcularDto, PercepcaoDto, RolagemTesteDto,
    TesteCalcularDto, TesteLerDto, TesteLidoDto,
} from "./testes.dtos";

const BONUS_CRITICO_TESTE = 2;
/** O que a modificação de condição soma na DT, por empilhamento. */
const DT_POR_EMPILHAMENTO = [0, 2, 5];

/**
 * Dados de um teste: o atributo convertido e os dados ganhos e perdidos. Pode passar para
 * negativo.
 */
export function calcularDadosTeste(dto: TesteCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.DADOS_TESTE, atributo: dto.atributo },
        base: [{
            origem: NOME_ATRIBUTO[dto.atributo],
            valor: converterAtributoEmDados(dto.atributos[dto.atributo]),
        }],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/** Valor fixo de um teste, somado depois da rolagem: a Proficiência, que é o Nível, e os bônus. */
export function calcularValorTeste(dto: TesteCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.VALOR_TESTE, atributo: dto.atributo },
        base: [{ origem: "Nível", valor: dto.nivel }],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/**
 * Quantos D20 rolar. Com 1 dado ou mais, vale o maior. Com 0 ou menos, rola 2 − dados e vale o
 * pior.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Testes".
 */
export function montarRolagemTeste(dados: number): RolagemTesteDto {
    return dados >= 1
        ? { quantidade: dados, criterio: CriterioRolagemEnum.MAIOR }
        : { quantidade: 2 - dados, criterio: CriterioRolagemEnum.PIOR };
}

/**
 * Lê um teste rolado: escolhe o dado, vê o crítico e soma o valor fixo. No pior dado, o crítico só
 * vale se o próprio pior dado estiver na margem.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Crítico".
 */
export function lerTeste(dto: TesteLerDto): TesteLidoDto {
    const dado = dto.criterio === CriterioRolagemEnum.MAIOR
        ? Math.max(...dto.rolados)
        : Math.min(...dto.rolados);
    const critico = dado > 20 - (dto.margemCritico ?? 1);
    return { dado, critico, total: dado + (critico ? BONUS_CRITICO_TESTE : 0) + dto.valorFixo };
}

/**
 * DT de atributo = 10 + Nível + Atributo × 2. Fonte: docs/core/sistema-v5.0.0.md — "DTs de
 * Atributos".
 */
export function calcularDtAtributo(dto: DtAtributoCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.DT_ATRIBUTO, atributo: dto.atributo },
        base: [
            { origem: "Base", valor: 10 },
            { origem: "Nível", valor: dto.nivel },
            {
                origem: NOME_ATRIBUTO[dto.atributo], valor: dto.atributos[dto.atributo] * 2,
                detalhe: `${dto.atributos[dto.atributo]} × 2`,
            },
        ],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/** DT de personagem = 10 + Nível × 1,5. Fonte: docs/core/sistema-v5.0.0.md — "DTs de Atributos". */
export function calcularDtPersonagem(dto: DtPersonagemCalcularDto): ContaDto {
    return montarConta({
        alvo: { numero: NumeroAgenteEnum.DT_PERSONAGEM },
        base: [
            { origem: "Base", valor: 10 },
            {
                origem: "Nível", valor: dividirParaBaixo(dto.nivel * 3, 2),
                detalhe: `${dto.nivel} × 1,5`,
            },
        ],
        bonus: dto.bonus,
        ajustes: dto.ajustes,
    });
}

/**
 * O que uma modificação de condição soma na DT: nada na compra, +2 no 2º empilhamento e +5 no 3º.
 */
export function obterBonusDtEmpilhamento(empilhamentos: number): number {
    const bonus = DT_POR_EMPILHAMENTO[empilhamentos - 1];
    if (bonus === undefined) throw new RangeError(`Empilhamento inválido: ${empilhamentos}`);
    return bonus;
}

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

const ALCANCES: readonly AlcanceEnum[] = Object.values(AlcanceEnum);

/** Alcance alguns níveis acima (ou abaixo), sem passar das pontas da tabela. */
export function deslocarAlcance(alcance: AlcanceEnum, niveis: number): AlcanceEnum {
    const indice = ALCANCES.indexOf(alcance) + niveis;
    return ALCANCES[Math.min(ALCANCES.length - 1, Math.max(0, indice))];
}

/**
 * Área de Percepção: a visão cresce com Sentidos, a audição é sempre curta, e vale a maior das
 * duas. A Maestria Ver Sem Olhos garante o alcance curto.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Área de Percepção" e "Maestrias".
 */
export function calcularPercepcao(dto: PercepcaoCalcularDto): PercepcaoDto {
    const { sentidos } = dto;
    const olhos = sentidos <= 0 ? AlcanceEnum.CURTO
        : sentidos <= 2 ? AlcanceEnum.MEDIO
            : sentidos <= 4 ? AlcanceEnum.LONGO : AlcanceEnum.LONGINQUO;
    const visao = dto.semVisao ? null : deslocarAlcance(olhos, dto.breu ? -1 : 0);
    const audicao = dto.semAudicao ? null : AlcanceEnum.CURTO;
    const semOlhos = dto.verSemOlhos ? AlcanceEnum.CURTO : null;
    const area = ALCANCES[Math.max(0, ...[visao, audicao, semOlhos].map((alcance) =>
        (alcance === null ? 0 : ALCANCES.indexOf(alcance))))];
    return { visao, audicao, area };
}
