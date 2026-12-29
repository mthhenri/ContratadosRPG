import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Conferencia } from "../preparador/conferencia";

// A trava do formato: um arquivo por tipo de ficha guarda os campos e os códigos que o formato de
// hoje aceita. O teste compara o motor com ele, e falha quando algo sumiu sem uma atualização.
//
// Cada linha é um lugar da ficha. "escolhas.itens[].item = PISTOLA" é um código que o lugar aceita,
// e "(obrigatório)" é um campo que o motor não completa sozinho.

// O que o formato aceita num momento.
export interface RetratoFormato {
    readonly formato: number;
    readonly linhas: readonly string[];
}

// Um campo de uma ficha, com o que ele aceita.
type Campo = Pick<
    Conferencia<never>, "aceitaAusente" | "campos" | "elemento" | "opcoes" | "valores"
>;

const OBRIGATORIO = " (obrigatório)";

/** O retrato do formato que está no código. As partes são os grupos que o motor completa. */
export function retratarFormato(
    formato: number, ficha: Campo, partes: readonly string[] = [],
): RetratoFormato {
    const completas = new Set(["", ...partes]);

    return { formato, linhas: [...new Set(listarLinhas(ficha, "", completas))] };
}

/** O que mudou de um retrato para outro sem o número do formato subir. */
export function listarFaltas(
    antes: RetratoFormato, agora: RetratoFormato,
): readonly string[] {
    // Com um formato novo, a atualização já foi escrita.
    if (agora.formato > antes.formato) return [];

    const eram = new Set(antes.linhas.map(tirarMarca));
    const sao = new Set(agora.linhas.map(tirarMarca));

    const sumiram = [...eram].filter((linha) => !sao.has(linha))
        .map((linha) => `${linha}: saiu do formato`);

    // Uma ficha guardada não tem o campo novo. Se o grupo dele também é novo, nenhuma o usa ainda.
    const exigidos = agora.linhas
        .filter((linha) => linha.endsWith(OBRIGATORIO) && !antes.linhas.includes(linha))
        .map(tirarMarca)
        .filter((linha) => eram.has(obterGrupo(linha)))
        .map((linha) => `${linha}: virou obrigatório`);

    return [...sumiram, ...exigidos];
}

/** O retrato guardado de um tipo de ficha. Vazio na primeira vez. */
export function lerRetrato(tipo: string): RetratoFormato | null {
    const caminho = montarCaminho(tipo);

    if (!existsSync(caminho)) return null;

    const [cabecalho, ...linhas] = readFileSync(caminho, "utf8").trimEnd().split(/\r?\n/);

    return { formato: Number(cabecalho.replace("formato ", "")), linhas };
}

export function gravarRetrato(tipo: string, { formato, linhas }: RetratoFormato): void {
    writeFileSync(montarCaminho(tipo), [`formato ${formato}`, ...linhas, ""].join("\n"));
}

function montarCaminho(tipo: string): string {
    return join(__dirname, "formatos", `${tipo}.txt`);
}

/** As linhas de um lugar da ficha e do que há dentro dele. */
function listarLinhas(
    { campos = {}, elemento, opcoes = {}, valores = [] }: Campo, lugar: string,
    completas: ReadonlySet<string>,
): readonly string[] {
    const dosCampos = Object.entries(campos).flatMap(([nome, campo]) => {
        const endereco = lugar ? `${lugar}.${nome}` : nome;
        const falta = !campo.aceitaAusente && !completas.has(lugar);

        return [
            endereco + (falta ? OBRIGATORIO : ""), ...listarLinhas(campo, endereco, completas),
        ];
    });

    // O molde de um Dom, por exemplo, muda os campos dele: "doms[]<DANO>.tipo".
    const dasOpcoes = Object.entries(opcoes).flatMap(([nome, opcao]) => {
        const endereco = nome ? `${lugar}<${nome}>` : lugar;

        return [...(nome ? [endereco] : []), ...listarLinhas(opcao, endereco, completas)];
    });

    return [
        ...valores.map((valor) => `${lugar} = ${valor}`),
        ...dosCampos,
        ...dasOpcoes,
        ...(elemento ? listarLinhas(elemento, `${lugar}[]`, completas) : []),
    ];
}

function tirarMarca(linha: string): string {
    return linha.replace(OBRIGATORIO, "");
}

/** Onde um campo mora: o de "escolhas.itens[].id" é "escolhas.itens". */
function obterGrupo(linha: string): string {
    return linha.slice(0, linha.lastIndexOf(".")).replace(/(\[\])+$/, "");
}
