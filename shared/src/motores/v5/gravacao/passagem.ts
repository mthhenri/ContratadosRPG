import {
    CategoriaItemEnum, CondicaoEnum, DescansoEnum, ItemEnum, ModificacaoEnum, UsoFragmentoEnum,
} from "../enums";
import { ITENS, listarModificacoes, type ModificacoesItemDto } from "../equipamento";
import { calcularAgente } from "../ficha";
import {
    calcularMultiplicadoresDescanso, type DescansoMultiplicadoresCalcularDto,
} from "../recuperacao";
import { listarMudancasDano } from "./golpe";
import type { AgenteFichaDto, AgenteItemDto, MudancaDto } from "./gravacao.dtos";
import { montarAgente } from "./montar";

const { FORJADO } = UsoFragmentoEnum;
const PARTE_FRAGMENTOS = "escolhas.fragmentos";
const PARTE_ITENS = "escolhas.itens";

/** Tira empilhamentos de uma modificação; sem nenhum, ela some. */
function tirarEmpilhamentos(
    modificacoes: ModificacoesItemDto, modificacao: ModificacaoEnum, quantos: number,
): ModificacoesItemDto {
    return Object.fromEntries(listarModificacoes(modificacoes)
        .map(([atual, tem]) => [atual, atual === modificacao ? tem - quantos : tem] as const)
        .filter(([, tem]) => tem > 0));
}

/**
 * O que a cena deu a um item. A sobrecarga de uma arma desativa a modificação; a de um Explosivo, que
 * vale para um arremesso, só acaba.
 */
function encerrarNoItem(item: AgenteItemDto): readonly MudancaDto[] {
    const { id, improvisada, modificacoes, reforcado, sobrecarregada } = item;
    if (!improvisada && !reforcado && !sobrecarregada) return [];
    const ehExplosivo = item.item !== undefined
        && ITENS[item.item].categoria === CategoriaItemEnum.EXPLOSIVO;
    return [{
        tipo: "ALTERAR", parte: PARTE_ITENS, id,
        campos: {
            ...(reforcado && { reforcado: null }),
            ...(sobrecarregada && { sobrecarregada: null }),
            ...(sobrecarregada && !ehExplosivo && { desativada: sobrecarregada }),
            ...(improvisada && {
                improvisada: null,
                modificacoes: tirarEmpilhamentos(
                    modificacoes, improvisada.modificacao, improvisada.empilhamentos,
                ),
            }),
        },
    }];
}

/**
 * O que o fim da cena muda na ficha: acabam a Anomalia Biológica, o gatilho do Sustento Mental, a
 * Fúria, a Vida extra, os efeitos, os itens tomados, as condições da cena, o que a cena deu a um
 * item e a DT de Morrendo de quem já saiu dele, e os usos voltam. O dano que a Anestesia segurava
 * entra agora. A lista vem vazia quando nada muda.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Anomalia Biológica", "Dom", "Usando um Amplificador",
 * "Morrendo", "Outros Itens Medicinais", "Consumíveis" e a descrição de cada habilidade.
 */
export function encerrarCena(
    { escolhas, estado }: Pick<AgenteFichaDto, "escolhas" | "estado">,
): readonly MudancaDto[] {
    const morrendo = estado.condicoes.some(({ condicao }) => condicao === CondicaoEnum.MORRENDO);
    const zerar = (parte: string, usados: readonly { id: string; usosCena?: number }[]) =>
        usados.filter(({ usosCena }) => usosCena).map(({ id }): MudancaDto =>
            ({ tipo: "ALTERAR", parte, id, campos: { usosCena: null } }));
    const definir = (parte: keyof AgenteFichaDto["estado"], valor: unknown): MudancaDto =>
        ({ tipo: "DEFINIR", parte: `estado.${parte}`, valor });
    const tirar = (parte: string, itens: readonly { readonly id: string }[]) =>
        itens.map(({ id }): MudancaDto => ({ tipo: "TIRAR", parte, id }));
    const segurado = estado.itensAtivos.reduce((soma, { dano = 0 }) => soma + dano, 0);
    const comCargaVital = estado.itensAtivos.some(({ item }) => item === ItemEnum.CARGA_VITAL);
    return [
        ...(["emAnomaliaBiologica", "sustentoMentalAtivo", "emTurno"] as const)
            .filter((parte) => estado[parte]).map((parte) => definir(parte, false)),
        ...(["gastoTurno", "furia"] as const)
            .filter((parte) => estado[parte] > 0).map((parte) => definir(parte, 0)),
        ...(estado.acaoPadraoPerdida ? [definir("acaoPadraoPerdida", null)] : []),
        ...(segurado > 0 ? listarMudancasDano(estado, segurado) : []),
        ...(estado.vidaExtra > 0 ? [definir("vidaExtra", 0)] : []),
        ...(estado.dtMorrendo !== null && !morrendo ? [definir("dtMorrendo", null)] : []),
        ...tirar("estado.condicoes", estado.condicoes.filter(({ ateFimDaCena }) => ateFimDaCena)),
        ...tirar("estado.efeitos", estado.efeitos),
        ...tirar("estado.itensAtivos", estado.itensAtivos),
        ...tirar("estado.usos", estado.usos),
        /** O cansaço da Carga Vital vai até o fim da cena seguinte à que ela acabou. */
        ...(comCargaVital && !estado.posCargaVital ? [definir("posCargaVital", true)] : []),
        ...(estado.cargaVitalNestaCena ? [definir("cargaVitalNestaCena", false)] : []),
        ...(estado.posCargaVital && !estado.cargaVitalNestaCena && !comCargaVital
            ? [definir("posCargaVital", false)] : []),
        ...estado.lesoes.filter(({ suprimida }) => suprimida).map(({ id }): MudancaDto =>
            ({ tipo: "ALTERAR", parte: "estado.lesoes", id, campos: { suprimida: null } })),
        ...escolhas.itens.flatMap(encerrarNoItem),
        ...zerar(PARTE_FRAGMENTOS, escolhas.fragmentos),
        ...zerar("escolhas.amplificadores", escolhas.amplificadores),
    ];
}

/** Entrada de `descansar`. */
export interface DescansarDto {
    readonly ficha: Pick<AgenteFichaDto, "escolhas" | "estado" | "ajustes">;
    readonly descanso: DescansoMultiplicadoresCalcularDto;
    /** Itens Forjados em par que voltam a ser um só. Vale no descanso longo. */
    readonly separar?: readonly string[];
}

/** Quanto um descanso recupera, sem olhar o que falta na barra. */
export function calcularGanhoDescanso(
    { ficha, descanso }: Pick<DescansarDto, "ficha" | "descanso">,
): { readonly energia: number; readonly vida: number } {
    const { unidadesDescanso } = calcularAgente(montarAgente(ficha));
    const { energia, vida } = calcularMultiplicadoresDescanso(descanso);
    return {
        energia: unidadesDescanso.energia.total * energia,
        vida: unidadesDescanso.vida.total * vida,
    };
}

/**
 * O que um descanso muda na ficha, depois do fim da cena: a Vida e a Energia voltam, o Forjado
 * Quebrado se refaz e, no longo, os Energéticos do dia zeram, os Despertos adormecem, a Fome volta a
 * valer e o par escolhido volta a ser um item.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Descanso", "Usos", "Forjado em par" e "Fome e Exigência".
 */
export function descansar(
    { ficha, descanso, separar = [] }: DescansarDto,
): readonly MudancaDto[] {
    const { fragmentos, itens } = ficha.escolhas;
    const longo = descanso.tipo === DescansoEnum.LONGO;
    const ganho = calcularGanhoDescanso({ ficha, descanso });
    const forjados = new Set(fragmentos.filter(({ uso }) => uso === FORJADO)
        .map(({ itemId }) => itemId));
    return [
        ...encerrarCena(ficha),
        ...(["vida", "energia"] as const).filter((barra) => ganho[barra] > 0)
            .map((barra): MudancaDto =>
                ({ tipo: "SOMAR", parte: `estado.${barra}Atual`, diferenca: ganho[barra] })),
        ...(longo && ficha.estado.energeticosDia > 0
            ? [{ tipo: "DEFINIR", parte: "estado.energeticosDia", valor: 0 } as const] : []),
        ...itens.filter(({ id }) => forjados.has(id)).flatMap((item): readonly MudancaDto[] => {
            const { [ModificacaoEnum.AKIMBO]: par, ...outras } = item.modificacoes;
            const volta = longo && Boolean(par) && separar.includes(item.id);
            if (!item.quebrado && !volta) return [];
            return [{
                tipo: "ALTERAR", parte: PARTE_ITENS, id: item.id,
                campos: {
                    ...(item.quebrado && { quebrado: null }),
                    ...(volta && { modificacoes: outras }),
                },
            }];
        }),
        ...(longo ? fragmentos : [])
            .filter(({ desperto, exigenciaQuebrada }) => desperto || exigenciaQuebrada)
            .map(({ id }): MudancaDto => ({
                tipo: "ALTERAR", parte: PARTE_FRAGMENTOS, id,
                campos: { desperto: null, exigenciaQuebrada: null },
            })),
    ];
}
