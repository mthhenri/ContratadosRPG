import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { ATRIBUTOS, NOME_ATRIBUTO, type AtributosDto } from "../atributos";
import { ARQUETIPOS, NOME_CLASSE } from "../classes";
import {
    AmplificadorEnum, ArquetipoEnum, AtributoEnum, ClasseEnum, GrauLesaoEnum, HabilidadeEnum,
    ItemEnum, MaestriaEnum, ModificacaoEnum, ModuloFragmentoEnum, MoldeDomEnum, PesoCenaEnum,
    SubtipoDanoEnum, TipoDanoEnum, UsoFragmentoEnum,
} from "../enums";
import { AMPLIFICADORES } from "../amplificadores";
import {
    ITENS, NOME_MODIFICACAO, type ItemAgenteDto, type ModificacoesItemDto,
    type TipoDanoCompletoDto,
} from "../equipamento";
import type { AgenteCalcularDto } from "../ficha";
import type { DomDto, FragmentoAgenteDto } from "../fragmentos";
import { HABILIDADES } from "../habilidades";
import { MAESTRIAS } from "../maestrias";

/**
 * As 24 fichas de prova da m12-02, com os nomes do livro trocados pelas listas do motor. Só os
 * testes usam este arquivo. Os números esperados vieram de outro programa, escrito a partir do
 * livro sem olhar o motor: se um dos dois errar, a comparação mostra.
 */
const ARQUIVO = resolve(
    __dirname,
    "../../../../../docs/specs/backlog/m12-motores-e-contas/fichas-de-prova.json",
);

interface ItemBruto {
    readonly nome: string;
    readonly q: number;
    readonly mods: Readonly<Record<string, number>>;
    /** Arma que usa a munição. */
    readonly de?: string;
    /** Posição do fragmento acoplado ou forjado neste item. */
    readonly frag?: number;
    /** Item escolhido no Compartimento da mochila. */
    readonly alvo?: string;
    readonly forjado?: boolean;
}

type AtributoSigla = "DES" | "INT" | "FOR" | "MED" | "LUT" | "SEN" | "PON" | "SOC" | "VIG" | "VON";
type PontosBrutos = Readonly<Record<AtributoSigla, number>>;

interface EntradaBruta {
    readonly classe: string;
    readonly arquetipo: string | null;
    readonly nivel: number;
    readonly prestigio: number;
    readonly atributos: PontosBrutos;
    readonly maestria: string | null;
    readonly habilidades: Readonly<Record<string, readonly string[]>>;
    readonly itens: readonly ItemBruto[];
    readonly fragmentos: readonly {
        readonly modulo: string;
        readonly moldes: readonly (readonly [string, string])[];
        readonly uso: string;
        readonly natural: boolean;
    }[];
    readonly amplificadores: readonly string[];
    readonly lesoes: readonly (readonly [string, AtributoSigla])[];
    readonly trauma: readonly [string, number] | null;
    readonly golpeRecebido: { readonly dano: number; readonly tipo: string };
}

export interface ResultadoEsperado {
    readonly grupo: string;
    readonly numero: string;
    readonly conta: string;
    readonly resultado: string;
}

interface FichaBruta {
    readonly id: string;
    readonly prova: string;
    readonly entrada: EntradaBruta;
    readonly itens: readonly {
        readonly nome: string;
        readonly vagas: number;
        readonly custo: number;
        readonly peso: number;
    }[];
    readonly esperado: readonly ResultadoEsperado[];
}

export interface FichaDeProva {
    readonly id: string;
    readonly prova: string;
    readonly agente: AgenteCalcularDto;
    readonly prestigio: number;
    readonly amplificadores: readonly AmplificadorEnum[];
    readonly golpe: { readonly dano: number; readonly tipo: TipoDanoEnum };
    readonly pesoTrauma: PesoCenaEnum | null;
    readonly itens: FichaBruta["itens"];
    readonly esperado: readonly ResultadoEsperado[];
    /** Molde e opção de cada Dom, como a ficha os escreve. */
    readonly rotulos: ReadonlyMap<DomDto, readonly [molde: string, opcao: string]>;
}

/** Chave de uma lista pelo nome do livro; nome desconhecido é erro da ficha ou da lista. */
function achar<TChave extends string>(
    nomes: Readonly<Record<TChave, string>>, nome: string,
): TChave {
    const achado = Object.entries(nomes).find(([, valor]) => valor === nome);
    if (!achado) throw new Error(`"${nome}" não está na lista do motor.`);
    return achado[0] as TChave;
}

function listarNomes<TChave extends string>(
    lista: Readonly<Record<TChave, { readonly nome: string }>>,
): Readonly<Record<TChave, string>> {
    const nomes = Object.entries<{ readonly nome: string }>(lista)
        .map(([chave, { nome }]) => [chave, nome]);
    return Object.fromEntries(nomes) as Record<TChave, string>;
}

export const NOME_TIPO: Readonly<Record<TipoDanoEnum, string>> = {
    [TipoDanoEnum.FISICO]: "Físico", [TipoDanoEnum.BALISTICO]: "Balístico",
    [TipoDanoEnum.EXPLOSAO]: "Explosão", [TipoDanoEnum.QUIMICO]: "Químico",
    [TipoDanoEnum.MENTAL]: "Mental",
};
const NOME_SUBTIPO: Readonly<Record<SubtipoDanoEnum, string>> = {
    [SubtipoDanoEnum.CORTE]: "Corte", [SubtipoDanoEnum.IMPACTO]: "Impacto",
    [SubtipoDanoEnum.PERFURACAO]: "Perfuração", [SubtipoDanoEnum.FOGO]: "Fogo",
    [SubtipoDanoEnum.FRIO]: "Frio", [SubtipoDanoEnum.ELETRICO]: "Elétrico",
    [SubtipoDanoEnum.ACIDO]: "Ácido", [SubtipoDanoEnum.TOXICO]: "Tóxico",
};
const NOME_GRAU: Readonly<Record<GrauLesaoEnum, string>> = {
    [GrauLesaoEnum.LEVE]: "Leve", [GrauLesaoEnum.GRAVE]: "Grave", [GrauLesaoEnum.MORTAL]: "Mortal",
};
const NOME_PESO: Readonly<Record<PesoCenaEnum, string>> = {
    [PesoCenaEnum.INQUIETANTE]: "Inquietante", [PesoCenaEnum.PERTURBADORA]: "Perturbadora",
    [PesoCenaEnum.TRAUMATICA]: "Traumática", [PesoCenaEnum.DEVASTADORA]: "Devastadora",
    [PesoCenaEnum.AVASSALADORA]: "Avassaladora", [PesoCenaEnum.INCONCEBIVEL]: "Inconcebível",
};
const NOME_USO: Readonly<Record<UsoFragmentoEnum, string>> = {
    [UsoFragmentoEnum.NA_CARNE]: "Na carne", [UsoFragmentoEnum.ACOPLADO]: "Acoplado",
    [UsoFragmentoEnum.FORJADO]: "Forjado", [UsoFragmentoEnum.SOLTO]: "Solto",
    [UsoFragmentoEnum.NO_ESTOJO]: "No Estojo",
};
const SIGLAS: Readonly<Record<AtributoEnum, AtributoSigla>> = {
    [AtributoEnum.DESTREZA]: "DES", [AtributoEnum.INTELECTO]: "INT", [AtributoEnum.FORCA]: "FOR",
    [AtributoEnum.MEDICINA]: "MED", [AtributoEnum.LUTA]: "LUT", [AtributoEnum.SENTIDOS]: "SEN",
    [AtributoEnum.PONTARIA]: "PON", [AtributoEnum.SOCIAL]: "SOC", [AtributoEnum.VIGOR]: "VIG",
    [AtributoEnum.VONTADE]: "VON",
};
const MODULO_POR_NOME = (nome: string): ModuloFragmentoEnum =>
    (nome === "Zero" ? ModuloFragmentoEnum.ZERO : nome as ModuloFragmentoEnum);

export { MODULO_POR_NOME };

/** `Físico[Corte]`, `Balístico` ou `sem tipo`. */
export function escreverTipo(tipo: TipoDanoCompletoDto | null): string {
    if (!tipo) return "sem tipo";
    return NOME_TIPO[tipo.tipo] + (tipo.subtipo ? `[${NOME_SUBTIPO[tipo.subtipo]}]` : "");
}

function lerTipo(texto: string): TipoDanoCompletoDto | null {
    if (texto === "sem tipo") return null;
    const [, tipo, subtipo] = /^([^[]+)(?:\[(.+)\])?$/.exec(texto)!;
    return {
        tipo: achar(NOME_TIPO, tipo), ...(subtipo && { subtipo: achar(NOME_SUBTIPO, subtipo) }),
    };
}

function lerDom(molde: string, opcao: string): DomDto {
    switch (molde) {
        case "Dano": return { molde: MoldeDomEnum.DANO, tipo: lerTipo(opcao) };
        case "Teste": return { molde: MoldeDomEnum.TESTE, atributo: achar(NOME_ATRIBUTO, opcao) };
        case "Proteção":
            return { molde: MoldeDomEnum.PROTECAO, opcao: opcao === "RD" ? "RD" : "DEFESA" };
        case "Sustento":
            return {
                molde: MoldeDomEnum.SUSTENTO,
                opcao: opcao.toUpperCase() as "VIDA" | "ENERGIA" | "MENTAL",
            };
        case "Domínio":
            return {
                molde: MoldeDomEnum.DOMINIO,
                atributo: achar(NOME_ATRIBUTO, opcao.replace("DT de ", "")),
            };
        case "Controle": return { molde: MoldeDomEnum.CONTROLE };
        case "Percepção": return { molde: MoldeDomEnum.PERCEPCAO };
        case "Movimento": return { molde: MoldeDomEnum.MOVIMENTO };
        case "Vitalidade": return { molde: MoldeDomEnum.VITALIDADE };
        case "Fenômeno": return { molde: MoldeDomEnum.FENOMENO };
        default: throw new Error(`Molde desconhecido: ${molde}`);
    }
}

function lerModificacoes(mods: ItemBruto["mods"]): ModificacoesItemDto {
    return Object.fromEntries(Object.entries(mods).map(([nome, empilhamentos]) =>
        [achar(NOME_MODIFICACAO, nome), empilhamentos] as [ModificacaoEnum, number]));
}

const NOME_ITEM = listarNomes<ItemEnum>(ITENS);

/** Nenhuma ficha repete um item: o nome dele serve de id. */
function lerItem(bruto: ItemBruto): ItemAgenteDto {
    return {
        id: bruto.nome,
        item: achar(NOME_ITEM, bruto.nome),
        quantidade: bruto.q,
        modificacoes: lerModificacoes(bruto.mods),
        emUso: true,
        armaId: bruto.de,
        alvos: bruto.alvo ? [achar(NOME_ITEM, bruto.alvo)] : undefined,
        forjado: bruto.forjado,
    };
}

function lerFicha({ id, prova, entrada, itens, esperado }: FichaBruta): FichaDeProva {
    const rotulos = new Map<DomDto, readonly [string, string]>();
    const fragmentos = entrada.fragmentos.map((bruto, indice): FragmentoAgenteDto => ({
        id: `fragmento-${indice}`,
        modulo: MODULO_POR_NOME(bruto.modulo),
        doms: bruto.moldes.map(([molde, opcao]) => {
            const dom = lerDom(molde, opcao);
            rotulos.set(dom, [molde, opcao]);
            return dom;
        }),
        uso: achar(NOME_USO, bruto.uso),
        formaNatural: bruto.natural,
        itemId: bruto.uso === "No Estojo" ? ITENS[ItemEnum.ESTOJO_DE_CONTENCAO].nome
            : entrada.itens.find(({ frag }) => frag === indice)?.nome,
    }));
    const atributos = Object.fromEntries(ATRIBUTOS.map((atributo) =>
        [atributo, entrada.atributos[SIGLAS[atributo]]])) as AtributosDto;
    return {
        id, prova, itens, esperado, rotulos,
        agente: {
            classe: achar<ClasseEnum>(NOME_CLASSE, entrada.classe),
            arquetipo: entrada.arquetipo
                ? achar(listarNomes<ArquetipoEnum>(ARQUETIPOS), entrada.arquetipo) : undefined,
            nivel: entrada.nivel,
            atributos,
            maestria: entrada.maestria
                ? achar(listarNomes<MaestriaEnum>(MAESTRIAS), entrada.maestria) : undefined,
            habilidades: Object.values(entrada.habilidades).flat()
                .map((nome) => achar(listarNomes<HabilidadeEnum>(HABILIDADES), nome)),
            vidaAtual: Infinity,
            energiaAtual: Infinity,
            itens: entrada.itens.map(lerItem),
            fragmentos,
            lesoes: entrada.lesoes.map(([grau, sigla], indice) => ({
                id: `lesao-${indice}`, grau: achar(NOME_GRAU, grau), atributo: achar(SIGLAS, sigla),
            })),
        },
        prestigio: entrada.prestigio,
        amplificadores: entrada.amplificadores
            .map((nome) => achar(listarNomes<AmplificadorEnum>(AMPLIFICADORES), nome)),
        golpe: {
            dano: entrada.golpeRecebido.dano, tipo: achar(NOME_TIPO, entrada.golpeRecebido.tipo),
        },
        pesoTrauma: entrada.trauma ? achar(NOME_PESO, entrada.trauma[0]) : null,
    };
}

export const FICHAS_DE_PROVA: readonly FichaDeProva[] =
    (JSON.parse(readFileSync(ARQUIVO, "utf8")) as FichaBruta[]).map(lerFicha);
