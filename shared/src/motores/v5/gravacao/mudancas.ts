import { calcularAgente } from "../ficha";
import { ehObjeto, type Conferencia } from "./conferencia";
import { obterConferencia } from "./formato";
import type {
    AgenteFichaDto, ComCodigoDto, FichaAgenteAssinarDto, MudancaDto, MudancaSomarDto, MudancasAssinarDto,
} from "./gravacao.dtos";
import { montarAgente } from "./montar";

const PARTE_AJUSTES = "ajustes";
const PARTE_VIDA = "estado.vidaAtual";
const PARTE_ENERGIA = "estado.energiaAtual";

/** Mudança que a ficha não aceita, com o motivo para quem a pediu. */
export class MudancaInvalidaErro extends Error {
    constructor(motivo: string) {
        super(motivo);
        this.name = "MudancaInvalidaErro";
    }
}

function ehLista(conferencia: Conferencia<never>): boolean {
    return conferencia.elemento !== undefined;
}

function acharConferencia(mudanca: MudancaDto): Conferencia<never> {
    const conferencia = typeof mudanca?.parte === "string"
        ? obterConferencia(mudanca.parte) : undefined;
    if (!conferencia) {
        throw new MudancaInvalidaErro(`A ficha não tem a parte "${String(mudanca?.parte)}".`);
    }
    return conferencia;
}

function exigir(problema: string | null): void {
    if (problema) throw new MudancaInvalidaErro(problema);
}

/** O valor de uma parte, pelo endereço. */
export function lerParte(ficha: AgenteFichaDto, parte: string): unknown {
    return parte.split(".").reduce<unknown>(
        (valor, campo) => (valor as Readonly<Record<string, unknown>>)[campo], ficha,
    );
}

/** Copia só o caminho até a parte: o resto da ficha continua sendo o mesmo objeto. */
function trocarParte(ficha: AgenteFichaDto, parte: string, valor: unknown): AgenteFichaDto {
    const trocar = (alvo: unknown, [campo, ...resto]: readonly string[]): unknown => ({
        ...(alvo as object),
        [campo]: resto.length === 0
            ? valor : trocar((alvo as Readonly<Record<string, unknown>>)[campo], resto),
    });
    return trocar(ficha, parte.split(".")) as AgenteFichaDto;
}

function lerLista(ficha: AgenteFichaDto, parte: string): readonly ComCodigoDto[] {
    // A lista que entrou depois não existe na ficha guardada antes dela.
    return (lerParte(ficha, parte) ?? []) as readonly ComCodigoDto[];
}

function limitar(valor: number, { limites }: Conferencia<never>): number {
    if (!limites) return valor;
    return Math.min(limites.maximo, Math.max(limites.minimo, valor));
}

/** Vida e Energia somam a partir do valor em jogo e nunca passam da máxima. */
function somarAoAtual(
    ficha: AgenteFichaDto, { parte, diferenca }: MudancaSomarDto, conferencia: Conferencia<never>,
): number {
    if (parte !== PARTE_VIDA && parte !== PARTE_ENERGIA) {
        return limitar(lerParte(ficha, parte) as number + diferenca, conferencia);
    }
    const agente = calcularAgente(montarAgente(ficha));
    const [atual, maxima] = parte === PARTE_VIDA
        ? [agente.vidaAtual, agente.vidaMaxima.total]
        : [agente.energiaAtual, agente.energiaMaxima.total];
    return limitar(Math.min(maxima, atual + diferenca), conferencia);
}

function trocarElemento(
    ficha: AgenteFichaDto, parte: string, id: string, elemento: Conferencia<never>,
    trocar: (atual: Readonly<Record<string, unknown>>) => unknown,
): AgenteFichaDto {
    const itens = lerLista(ficha, parte);
    if (!itens.some((item) => item.id === id)) return ficha;
    return trocarParte(ficha, parte, itens.map((item) => {
        if (item.id !== id) return item;
        const novo = trocar(item as unknown as Readonly<Record<string, unknown>>);
        exigir(elemento.conferir(novo, parte));
        return novo;
    }));
}

function somar(ficha: AgenteFichaDto, mudanca: MudancaSomarDto): AgenteFichaDto {
    const conferencia = acharConferencia(mudanca);
    const { parte, id, campo, diferenca } = mudanca;
    if (!Number.isInteger(diferenca)) {
        throw new MudancaInvalidaErro(`${parte}: a diferença é um número inteiro.`);
    }
    if (!ehLista(conferencia)) {
        if (!conferencia.limites) throw new MudancaInvalidaErro(`${parte}: não é um número.`);
        return trocarParte(ficha, parte, somarAoAtual(ficha, mudanca, conferencia));
    }
    const doCampo = campo === undefined ? undefined : conferencia.elemento!.campos?.[campo];
    if (id === undefined || campo === undefined || !doCampo?.limites) {
        throw new MudancaInvalidaErro(`${parte}: diga o elemento e o campo de número que soma.`);
    }
    return trocarElemento(ficha, parte, id, conferencia.elemento!, (atual) => ({
        ...atual, [campo]: limitar((atual[campo] as number | undefined ?? 0) + diferenca, doCampo),
    }));
}

/** Tira os campos `null`: num elemento de lista, campo que falta não existe. */
function apagarNulos(elemento: Readonly<Record<string, unknown>>, campos: readonly string[]): object {
    return Object.fromEntries(Object.entries(elemento)
        .filter(([campo, valor]) => valor !== null || !campos.includes(campo)));
}

/**
 * Aplica uma mudança e devolve a ficha nova. A que não tem mais onde cair, porque outra pessoa tirou
 * o elemento, devolve a mesma ficha. A que não faz sentido lança `MudancaInvalidaErro`.
 */
export function aplicarMudanca(ficha: AgenteFichaDto, mudanca: MudancaDto): AgenteFichaDto {
    const conferencia = acharConferencia(mudanca);
    const { parte } = mudanca;
    if (mudanca.tipo === "SOMAR") return somar(ficha, mudanca);
    if (mudanca.tipo === "DEFINIR") {
        if (ehLista(conferencia)) {
            throw new MudancaInvalidaErro(`${parte}: numa lista, mude um elemento de cada vez.`);
        }
        exigir(conferencia.conferir(mudanca.valor, parte));
        return trocarParte(ficha, parte, mudanca.valor);
    }
    if (!ehLista(conferencia)) throw new MudancaInvalidaErro(`${parte}: não é uma lista.`);
    const itens = lerLista(ficha, parte);
    switch (mudanca.tipo) {
        case "POR": {
            const { elemento } = mudanca;
            exigir(conferencia.elemento!.conferir(elemento, parte));
            const novos = itens.some(({ id }) => id === elemento.id)
                ? itens.map((item) => (item.id === elemento.id ? elemento : item))
                : [...itens, elemento];
            exigir(conferencia.conferir(novos, parte));
            return trocarParte(ficha, parte, novos);
        }
        case "ALTERAR": {
            const { id, campos } = mudanca;
            if (!ehObjeto(campos) || "id" in campos) {
                throw new MudancaInvalidaErro(`${parte}: os campos da mudança não servem.`);
            }
            return trocarElemento(ficha, parte, id, conferencia.elemento!, (atual) =>
                apagarNulos({ ...atual, ...campos }, Object.keys(campos)));
        }
        case "TIRAR":
            return itens.some(({ id }) => id === mudanca.id)
                ? trocarParte(ficha, parte, itens.filter(({ id }) => id !== mudanca.id)) : ficha;
        case "ORDENAR": {
            if (!Array.isArray(mudanca.ids)) {
                throw new MudancaInvalidaErro(`${parte}: a ordem é uma lista de códigos.`);
            }
            const posicoes = new Map(mudanca.ids.map((id, posicao) => [id, posicao]));
            const posicao = ({ id }: ComCodigoDto): number => posicoes.get(id) ?? posicoes.size;
            const novos = [...itens].sort((primeiro, segundo) =>
                posicao(primeiro) - posicao(segundo));
            return novos.every((item, indice) => item === itens[indice])
                ? ficha : trocarParte(ficha, parte, novos);
        }
        default:
            throw new MudancaInvalidaErro("Esta operação não existe.");
    }
}

export function aplicarMudancas(
    ficha: AgenteFichaDto, mudancas: readonly MudancaDto[],
): AgenteFichaDto {
    return mudancas.reduce(aplicarMudanca, ficha);
}

/** Põe em cada ajuste quem o fez e quando. O que veio nesses campos é ignorado. */
export function assinarMudancas(dto: MudancasAssinarDto): readonly MudancaDto[] {
    const { autorId, autorNome, data } = dto;
    return dto.mudancas.map((mudanca): MudancaDto => {
        if (mudanca?.parte !== PARTE_AJUSTES) return mudanca;
        if (mudanca.tipo === "POR") {
            return { ...mudanca, elemento: { ...mudanca.elemento, autorId, autorNome, data } as never };
        }
        if (mudanca.tipo === "ALTERAR") {
            return { ...mudanca, campos: { ...mudanca.campos, autorId, autorNome, data } };
        }
        return mudanca;
    });
}

/** Põe em cada ajuste de uma ficha nova quem a criou e quando. O que veio nesses campos é ignorado. */
export function assinarFichaAgente(dto: FichaAgenteAssinarDto): AgenteFichaDto {
    const { autorId, autorNome, data } = dto;
    const ajustes = dto.ficha.ajustes.map((ajuste) => ({ ...ajuste, autorId, autorNome, data }));
    return { ...dto.ficha, ajustes };
}
