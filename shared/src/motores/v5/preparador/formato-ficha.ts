import type {
    AgenteAjusteDto as Ajuste, AgenteFichaDto as Ficha, AgenteTextosDto as Textos,
} from "../gravacao/gravacao.dtos";
import { NUMEROS_AJUSTAVEIS } from "../ficha";
import { conferirAlvo, montarIdAjuste } from "./ajustes";
import { ATUALIZADOR_AGENTE } from "./atualizacoes-agente";
import { PRIMEIRO_FORMATO } from "./atualizador-ficha";
import {
    formato, inteiro, lista, objeto, opcional, ouNulo, texto, umDe, type Conferencia,
} from "./conferencia";
import {
    CAMPOS_ALVO, CODIGO, MAXIMO_TEXTO, MAXIMO_TEXTO_LONGO, NOME_OBRIGATORIO, PARA_RESOLVER,
    PONTOS_ATRIBUTOS,
} from "./formato-comum";
import { ESCOLHAS } from "./formato-escolhas";
import { ESTADO } from "./formato-estado";

// O formato da ficha inteira e o endereço de cada parte dela.

const TEXTOS = objeto<Textos>({
    aparencia: texto(MAXIMO_TEXTO),
    historia: texto(MAXIMO_TEXTO_LONGO),
    anotacoes: texto(MAXIMO_TEXTO_LONGO),
});

const AJUSTE = objeto<Ajuste>({
    ...CAMPOS_ALVO,
    numero: umDe(NUMEROS_AJUSTAVEIS),
    id: CODIGO,
    diferenca: inteiro(-9999, 9999),
    motivo: opcional(texto(200)),
    autorId: opcional(inteiro(1, Number.MAX_SAFE_INTEGER)),
    autorNome: opcional(texto(200)),
    data: opcional(texto(40)),
}, (ajuste) => {
    const problema = conferirAlvo(ajuste);

    if (problema) return problema;

    return ajuste.id === montarIdAjuste(ajuste) ? null : "o código não é o do número ajustado";
});

export const FICHA = objeto<Ficha>({
    formato: inteiro(PRIMEIRO_FORMATO, ATUALIZADOR_AGENTE.formato),
    nome: NOME_OBRIGATORIO,
    cor: ouNulo(formato(/^#[0-9a-fA-F]{6}$/, "uma cor como #aabbcc")),
    escolhas: ESCOLHAS,
    estado: ESTADO,
    ajustes: lista(AJUSTE, 80),
    textos: TEXTOS,
    paraResolver: PARA_RESOLVER,
});

// O que cada parte aceita, pelo endereço dela. Os atributos têm um endereço cada: duas pessoas
// mexem em dois deles sem se cruzar. O número do formato não tem endereço: ninguém o muda na mão.
const PARTES: ReadonlyMap<string, Conferencia<never>> = new Map([
    ...listarPartes("", FICHA)
        .filter(([parte, { campos }]) => parte !== "formato" && !campos),
    ...listarPartes("escolhas.", ESCOLHAS).filter(([parte]) => parte !== "escolhas.atributos"),
    ...listarPartes("estado.", ESTADO),
    ...listarPartes("textos.", TEXTOS),
    ...listarPartes("escolhas.atributos.", PONTOS_ATRIBUTOS),
]);

// O endereço de todas as partes, na ordem da ficha.
export const ENDERECOS: readonly string[] = [...PARTES.keys()];

/** O que uma parte da ficha aceita. Vazio quando o endereço não existe. */
export function obterConferencia(parte: string): Conferencia<never> | undefined {
    return PARTES.get(parte);
}

/** Os campos de um conjunto, cada um com o endereço dele. */
function listarPartes(
    prefixo: string, { campos = {} }: Pick<Conferencia<never>, "campos">,
): readonly (readonly [string, Conferencia<never>])[] {
    return Object.entries(campos).map(([campo, conferencia]) => [prefixo + campo, conferencia]);
}
