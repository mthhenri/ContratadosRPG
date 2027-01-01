import { ENDERECOS, obterConferencia } from "./formato";
import type {
    AgenteFichaDto, ComCodigoDto, FichaAgenteRevisaoDto, MudancaDto,
} from "./gravacao.dtos";
import { lerParte } from "./mudancas";

/** Igualdade de valores do JSON; campo ausente e `undefined` são a mesma coisa. */
export function saoIguais(primeiro: unknown, segundo: unknown): boolean {
    if (primeiro === segundo) return true;
    if (typeof primeiro !== "object" || typeof segundo !== "object") return false;
    if (primeiro === null || segundo === null) return false;
    if (Array.isArray(primeiro) !== Array.isArray(segundo)) return false;
    const [um, outro] = [primeiro, segundo] as readonly Readonly<Record<string, unknown>>[];
    return [...new Set([...Object.keys(um), ...Object.keys(outro)])]
        .every((campo) => saoIguais(um[campo], outro[campo]));
}

function compararElementos(
    parte: string, de: Readonly<Record<string, unknown>>, para: Readonly<Record<string, unknown>>,
): readonly MudancaDto[] {
    const campos: Record<string, unknown> = {};
    for (const campo of new Set([...Object.keys(de), ...Object.keys(para)])) {
        if (!saoIguais(de[campo], para[campo])) campos[campo] = para[campo] ?? null;
    }
    return Object.keys(campos).length === 0
        ? [] : [{ tipo: "ALTERAR", parte, id: para["id"] as string, campos }];
}

function compararListas(
    parte: string, de: readonly ComCodigoDto[], para: readonly ComCodigoDto[],
): readonly MudancaDto[] {
    const antes = new Map(de.map((elemento) => [elemento.id, elemento]));
    const depois = new Set(para.map(({ id }) => id));
    const ficam = de.filter(({ id }) => depois.has(id)).map(({ id }) => id);
    const entram = para.filter(({ id }) => !antes.has(id));
    const ordem = para.map(({ id }) => id);
    const natural = [...ficam, ...entram.map(({ id }) => id)];
    return [
        ...de.filter(({ id }) => !depois.has(id))
            .map(({ id }): MudancaDto => ({ tipo: "TIRAR", parte, id })),
        ...para.flatMap((elemento): readonly MudancaDto[] => {
            const anterior = antes.get(elemento.id);
            return anterior ? compararElementos(parte, anterior as never, elemento as never)
                : [{ tipo: "POR", parte, elemento }];
        }),
        ...(saoIguais(ordem, natural) ? [] : [{ tipo: "ORDENAR", parte, ids: ordem } as const]),
    ];
}

/** As mudanças que levam uma ficha à outra. Aplicadas em `de`, dão exatamente `para`. */
export function compararFichas(de: AgenteFichaDto, para: AgenteFichaDto): readonly MudancaDto[] {
    if (de === para) return [];
    return ENDERECOS.flatMap((parte): readonly MudancaDto[] => {
        const [antes, depois] = [lerParte(de, parte), lerParte(para, parte)];
        if (saoIguais(antes, depois)) return [];
        return obterConferencia(parte)!.elemento
            ? compararListas(
                parte, (antes ?? []) as readonly ComCodigoDto[], (depois ?? []) as never,
            )
            : [{ tipo: "DEFINIR", parte, valor: depois }];
    });
}

/** Os lugares que uma mudança toca, do mais largo ao mais fino. */
function listarToques(mudanca: MudancaDto): readonly string[] {
    const { parte } = mudanca;
    switch (mudanca.tipo) {
        case "DEFINIR": return [parte];
        case "SOMAR": return [mudanca.id ? `${parte}/${mudanca.id}/${mudanca.campo}` : parte];
        case "POR": return [`${parte}/${mudanca.elemento.id}`];
        case "ALTERAR":
            return Object.keys(mudanca.campos).map((campo) => `${parte}/${mudanca.id}/${campo}`);
        case "TIRAR": return [`${parte}/${mudanca.id}`];
        case "ORDENAR": return [`${parte}#ordem`];
    }
}

function seCruzam(uma: string, outra: string): boolean {
    return uma === outra || uma.startsWith(`${outra}/`) || outra.startsWith(`${uma}/`);
}

/**
 * As partes em que `nova` passou por cima de `minha` sem a ver: quem mandou a `nova` ainda tinha a
 * ficha de antes da `minha`. Duas somas não se perdem, porque as duas contam.
 */
export function listarPartesPerdidas(
    minha: FichaAgenteRevisaoDto, nova: FichaAgenteRevisaoDto,
): readonly string[] {
    if (nova.revisao <= minha.revisao || nova.revisaoBase >= minha.revisao) return [];
    const perdidas = minha.mudancas.filter((minhaMudanca) => nova.mudancas.some((outra) =>
        !(minhaMudanca.tipo === "SOMAR" && outra.tipo === "SOMAR")
        && listarToques(minhaMudanca).some((meuToque) =>
            listarToques(outra).some((toque) => seCruzam(meuToque, toque)))));
    return [...new Set(perdidas.map(({ parte }) => parte))];
}
