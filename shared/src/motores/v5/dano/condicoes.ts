import type { DadoDto as Dado } from "../comum";
import {
    NOME_MODIFICACAO, type CondicaoFabrica, type TipoDanoCompleto,
} from "../equipamento";
import type { CondicaoEnum, ModificacaoEnum, TipoDanoEnum } from "../enums";
import { obterBonusDtEmpilhamento } from "../testes";
import {
    CONDICAO_MODIFICACAO, CONDICOES_DANO, TIPO_CONDICAO_DANO, TURNOS_CONDICAO_DANO,
} from "./dano.dados";

// As condições que um golpe aplica e o dano que elas causam.
//
// Livro: "Resistindo às Condições", "Condições de Dano" e "Condições de Controle".

// Uma condição que o ataque aplica.
export interface CondicaoAtaque {
    readonly condicao: CondicaoEnum;
    readonly origem: string;
    readonly dt: number;

    // O dado de cada acúmulo. Vazio nas de controle, que não acumulam.
    readonly dadoPorAcumulo: Dado | null;

    readonly turnos: number;
}

// Uma modificação do golpe e quantas vezes o número dela conta: 2 com o Sobrecarregar.
export interface ModificacaoGolpe {
    readonly modificacao: ModificacaoEnum;
    readonly empilhamentos: number;
    readonly vezes: number;
}

// O que a conta das condições precisa saber de um golpe.
export interface GolpeCondicoes {
    // Vazia na Fumaça: sem dado, não há condição de dano.
    readonly base: Dado | null;

    readonly fabrica?: CondicaoFabrica;
    readonly modificacoes: readonly ModificacaoGolpe[];

    // A DT de quem causa, antes dos empilhamentos.
    readonly obterDt: (condicao: CondicaoEnum) => number;
}

// O dano que uma condição rolou no turno do alvo e o que o alvo tem contra ele.
export interface TurnoCondicao {
    // Soma dos dados de todos os acúmulos.
    readonly dano: number;

    // Resistência ao tipo + resistência a dano.
    readonly resistencia: number;

    readonly fraqueza?: number;
}

/** Se a condição acumula e causa dano no início do turno do alvo. */
export function ehCondicaoDano(condicao: CondicaoEnum): boolean {
    return CONDICOES_DANO.includes(condicao);
}

/** O tipo e o subtipo do dano por turno, como Químico[Fogo] no Em Chamas. */
export function obterTipoCondicao(condicao: CondicaoEnum): TipoDanoCompleto {
    const tipo = TIPO_CONDICAO_DANO[condicao];

    if (!tipo) throw new RangeError(`${condicao} não causa dano por turno.`);

    return tipo;
}

/** Só o tipo, sem o subtipo. Função antiga: sai quando as telas usarem a de cima. */
export function obterTipoCondicaoDano(condicao: CondicaoEnum): TipoDanoEnum {
    return obterTipoCondicao(condicao).tipo;
}

/** As condições de um golpe, de fábrica e das modificações. Na repetida, vale a de maior DT. */
export function listarCondicoesGolpe(golpe: GolpeCondicoes): readonly CondicaoAtaque[] {
    const maiores = new Map<CondicaoEnum, CondicaoAtaque>();

    for (const nova of [...lerFabrica(golpe), ...lerModificacoes(golpe)]) {
        const atual = maiores.get(nova.condicao);

        if (!atual || nova.dt > atual.dt) maiores.set(nova.condicao, nova);
    }

    return [...maiores.values()];
}

/** Dano no turno = dados + Fraqueza − resistência, uma vez só, e não por acúmulo. */
export function calcularDanoCondicao({ dano, fraqueza = 0, resistencia }: TurnoCondicao): number {
    if (dano <= 0) return 0;

    return Math.max(0, dano + fraqueza - resistencia);
}

/** Máximo de acúmulos por condição = o Intelecto de quem causa. */
export function calcularMaximoAcumulos(intelecto: number): number {
    return Math.max(0, intelecto);
}

function lerFabrica({ base, fabrica, obterDt }: GolpeCondicoes): readonly CondicaoAtaque[] {
    if (!fabrica) return [];

    const { condicao, turnos } = fabrica;

    return montarCondicao({ condicao, origem: "De fábrica", dt: obterDt(condicao), turnos }, base);
}

/** DT da modificação = a de quem causa + 0 na compra, 2 no 2º e 5 no 3º empilhamento. */
function lerModificacoes(
    { base, modificacoes, obterDt }: GolpeCondicoes,
): readonly CondicaoAtaque[] {
    return modificacoes.flatMap(({ modificacao, empilhamentos, vezes }) => {
        const condicao = CONDICAO_MODIFICACAO[modificacao];

        if (!condicao) return [];

        const origem = NOME_MODIFICACAO[modificacao];
        const dt = obterDt(condicao) + obterBonusDtEmpilhamento(empilhamentos) * vezes;

        return montarCondicao({ condicao, origem, dt }, base);
    });
}

/** Põe a duração e o dado. A de dano dura 3 turnos e só existe em golpe com base. */
function montarCondicao(
    { turnos = 1, ...condicao }: Pick<CondicaoAtaque, "condicao" | "origem" | "dt">
        & { readonly turnos?: number },
    base: Dado | null,
): readonly CondicaoAtaque[] {
    if (!ehCondicaoDano(condicao.condicao)) {
        return [{ ...condicao, dadoPorAcumulo: null, turnos }];
    }

    if (!base) return [];

    const dadoPorAcumulo = { quantidade: 1, faces: base.faces };

    return [{ ...condicao, dadoPorAcumulo, turnos: TURNOS_CONDICAO_DANO }];
}
