/**
 * Conferência de um valor que chega de fora. Devolve o problema, com o endereço dele, ou `null`. O
 * tipo só existe para o compilador garantir que a conferência acompanha a interface.
 */
export interface Conferencia<TValor> {
    readonly conferir: (valor: unknown, onde: string) => string | null;
    readonly aceitaAusente?: boolean;
    /** Limites de um número, para uma soma parar neles. */
    readonly limites?: { readonly minimo: number; readonly maximo: number };
    /** O que cada elemento de uma lista aceita. */
    readonly elemento?: Conferencia<never>;
    /** O que cada campo de um objeto aceita. */
    readonly campos?: Readonly<Record<string, Conferencia<never>>>;
    /** Só para o compilador: nunca é preenchido. */
    readonly tipo?: (valor: TValor) => void;
}

type CamposDe<TValor> = {
    readonly [TCampo in keyof TValor]-?: Conferencia<Exclude<TValor[TCampo], undefined>>;
};

export function ehObjeto(valor: unknown): valor is Readonly<Record<string, unknown>> {
    return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

export const booleano: Conferencia<boolean> = {
    conferir: (valor, onde) => (typeof valor === "boolean" ? null : `${onde}: esperava sim ou não`),
};

export function inteiro(minimo: number, maximo: number): Conferencia<number> {
    return {
        limites: { minimo, maximo },
        conferir: (valor, onde) =>
            (Number.isInteger(valor) && (valor as number) >= minimo && (valor as number) <= maximo
                ? null : `${onde}: esperava um número inteiro de ${minimo} a ${maximo}`),
    };
}

/** Número com até uma casa, como o peso de meio espaço. */
export function decimal(minimo: number, maximo: number): Conferencia<number> {
    return {
        conferir: (valor, onde) =>
            (typeof valor === "number" && Number.isInteger(Math.round(valor * 10000) / 1000)
                && valor >= minimo && valor <= maximo
                ? null : `${onde}: esperava um número de ${minimo} a ${maximo}, com até uma casa`),
    };
}

export function texto(maximo: number, minimo = 0): Conferencia<string> {
    return {
        conferir: (valor, onde) => {
            if (typeof valor !== "string") return `${onde}: esperava um texto`;
            if (valor.trim().length < minimo) return `${onde}: não pode ficar vazio`;
            return valor.length <= maximo ? null : `${onde}: passa de ${maximo} caracteres`;
        },
    };
}

export function formato(padrao: RegExp, descricao: string): Conferencia<string> {
    return {
        conferir: (valor, onde) => (typeof valor === "string" && padrao.test(valor)
            ? null : `${onde}: esperava ${descricao}`),
    };
}

/** Um valor de uma lista fechada: `Object.values` de um enum ou literais. */
export function umDe<TValor extends string>(valores: readonly TValor[]): Conferencia<TValor> {
    const aceitos = new Set<unknown>(valores);
    return {
        conferir: (valor, onde) =>
            (aceitos.has(valor) ? null : `${onde}: "${String(valor)}" não existe no Contratados 5`),
    };
}

/** Campo que pode faltar. */
export function opcional<TValor>(conferencia: Conferencia<TValor>): Conferencia<TValor> {
    return { ...conferencia, aceitaAusente: true };
}

export function ouNulo<TValor>(conferencia: Conferencia<TValor>): Conferencia<TValor | null> {
    return {
        conferir: (valor, onde) => (valor === null ? null : conferencia.conferir(valor, onde)),
    };
}

export function lista<TValor>(
    elemento: Conferencia<TValor>, maximo: number, minimo = 0,
): Conferencia<readonly TValor[]> {
    return {
        elemento: elemento,
        conferir: (valor, onde) => {
            if (!Array.isArray(valor)) return `${onde}: esperava uma lista`;
            if (valor.length < minimo || valor.length > maximo) {
                return `${onde}: esperava de ${minimo} a ${maximo} elementos`;
            }
            for (let indice = 0; indice < valor.length; indice++) {
                const problema = elemento.conferir(valor[indice], `${onde}[${indice}]`);
                if (problema) return problema;
            }
            return null;
        },
    };
}

/** Objeto com exatamente estes campos: um campo a mais também é recusado. */
export function objeto<TValor extends object>(
    campos: CamposDe<TValor>, regra?: (valor: TValor) => string | null,
): Conferencia<TValor> {
    const esperados = Object.entries<Conferencia<unknown>>(
        campos as Readonly<Record<string, Conferencia<unknown>>>,
    );
    const nomes = new Set(esperados.map(([nome]) => nome));
    return {
        campos: campos,
        conferir: (valor, onde) => {
            if (!ehObjeto(valor)) return `${onde}: esperava um conjunto de campos`;
            const sobra = Object.keys(valor).find((nome) => !nomes.has(nome));
            if (sobra !== undefined) return `${onde}.${sobra}: este campo não existe`;
            for (const [nome, conferencia] of esperados) {
                const campo = valor[nome];
                if (campo === undefined && conferencia.aceitaAusente) continue;
                const problema = conferencia.conferir(campo, `${onde}.${nome}`);
                if (problema) return problema;
            }
            const problema = regra?.(valor as TValor) ?? null;
            return problema && `${onde}: ${problema}`;
        },
    };
}

/** Registro com chaves de uma lista fechada, cada uma podendo faltar. */
export function registroParcial<TChave extends string, TValor>(
    chaves: readonly TChave[], conferencia: Conferencia<TValor>,
): Conferencia<Readonly<Partial<Record<TChave, TValor>>>> {
    const campos = Object.fromEntries(chaves.map((chave) => [chave, opcional(conferencia)]));
    return objeto(campos as never);
}

/** Objetos diferentes conforme o valor de um campo, como o molde de um Dom. */
export function conforme<TValor extends object>(
    campo: keyof TValor & string, opcoes: Readonly<Record<string, Conferencia<never>>>,
): Conferencia<TValor> {
    return {
        conferir: (valor, onde) => {
            if (!ehObjeto(valor)) return `${onde}: esperava um conjunto de campos`;
            const escolha = valor[campo];
            const opcao = typeof escolha === "string" && Object.hasOwn(opcoes, escolha)
                ? opcoes[escolha] : undefined;
            return opcao ? opcao.conferir(valor, onde)
                : `${onde}.${campo}: "${String(escolha)}" não existe no Contratados 5`;
        },
    };
}
