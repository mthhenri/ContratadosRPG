// As peças que dizem o que cada campo da ficha aceita. O formato inteiro, montado com elas, está em
// `formato-ficha.ts`.

// Um lugar da ficha que precisa de correção.
export interface Falha {
    // Onde está, como "escolhas.atributos.VIGOR" ou "escolhas.itens[2].quantidade".
    readonly lugar: string;

    // O que corrigir, em português.
    readonly texto: string;
}

// O que um valor de fora precisa ser. O tipo só existe para o compilador garantir que a conferência
// acompanha a interface.
export interface Conferencia<TValor> {
    /** Todos os problemas do valor, na ordem dos campos. Vazio quando ele está no formato. */
    readonly listarProblemas: (valor: unknown, lugar: string) => readonly Falha[];

    /** Só o primeiro problema, escrito "lugar: texto". Vazio quando está no formato. */
    readonly conferir: (valor: unknown, lugar: string) => string | null;

    readonly aceitaAusente?: boolean;

    // De um número, para uma soma parar neles.
    readonly limites?: { readonly minimo: number; readonly maximo: number };

    // O que cada elemento de uma lista aceita.
    readonly elemento?: Conferencia<never>;

    // O que cada campo de um objeto aceita.
    readonly campos?: Readonly<Record<string, Conferencia<never>>>;

    // Os códigos que um valor de lista fechada aceita.
    readonly valores?: readonly string[];

    // Os formatos que o valor pode ter, pelo nome. Sem nome no que só pode ficar em branco.
    readonly opcoes?: Readonly<Record<string, Conferencia<never>>>;

    // Só para o compilador: nunca é preenchido.
    readonly tipo?: (valor: TValor) => void;
}

type CamposDe<TValor> = {
    readonly [TCampo in keyof TValor]-?: Conferencia<Exclude<TValor[TCampo], undefined>>;
};

/** Se o valor é um conjunto de campos, e não uma lista ou um valor solto. */
export function ehObjeto(valor: unknown): valor is Readonly<Record<string, unknown>> {
    return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Os problemas que um motor achou, todos no mesmo lugar da ficha. */
export function apontar(lugar: string, textos: readonly string[]): readonly Falha[] {
    return textos.map((texto) => ({ lugar, texto }));
}

export const booleano: Conferencia<boolean> = criarSimples(
    (valor) => (typeof valor === "boolean" ? null : "esperava sim ou não"),
);

export function inteiro(minimo: number, maximo: number): Conferencia<number> {
    const esperado = `esperava um número inteiro de ${minimo} a ${maximo}`;

    const conferencia = criarSimples<number>((valor) => {
        const cabe = ehNumero(valor) && Number.isInteger(valor)
            && valor >= minimo && valor <= maximo;

        return cabe ? null : esperado;
    });

    return { ...conferencia, limites: { minimo, maximo } };
}

/** Um número com até uma casa, como o peso de meio espaço. */
export function decimal(minimo: number, maximo: number): Conferencia<number> {
    const esperado = `esperava um número de ${minimo} a ${maximo}, com até uma casa`;

    return criarSimples((valor) => {
        // Arredondado na quarta casa, o resto que o computador deixa em 0,1 × 3 não atrapalha.
        const cabe = ehNumero(valor) && Number.isInteger(Math.round(valor * 10000) / 1000)
            && valor >= minimo && valor <= maximo;

        return cabe ? null : esperado;
    });
}

export function texto(maximo: number, minimo = 0): Conferencia<string> {
    return criarSimples((valor) => {
        if (typeof valor !== "string") return "esperava um texto";
        if (valor.trim().length < minimo) return "não pode ficar vazio";

        return valor.length <= maximo ? null : `passa de ${maximo} caracteres`;
    });
}

/** Um texto com um desenho certo, como o de uma cor. */
export function formato(padrao: RegExp, descricao: string): Conferencia<string> {
    return criarSimples((valor) =>
        (typeof valor === "string" && padrao.test(valor) ? null : `esperava ${descricao}`));
}

/** Um valor de uma lista fechada: `Object.values` de um enum ou literais. */
export function umDe<TValor extends string>(valores: readonly TValor[]): Conferencia<TValor> {
    const aceitos = new Set<unknown>(valores);

    const conferencia = criarSimples<TValor>((valor) =>
        (aceitos.has(valor) ? null : descreverInexistente(valor)));

    return { ...conferencia, valores };
}

/** O campo pode faltar. */
export function opcional<TValor>(conferencia: Conferencia<TValor>): Conferencia<TValor> {
    return { ...conferencia, aceitaAusente: true };
}

/** O campo pode estar vazio de propósito. */
export function ouNulo<TValor>(conferencia: Conferencia<TValor>): Conferencia<TValor | null> {
    const comNulo = criarConferencia<TValor | null>((valor, lugar) =>
        (valor === null ? [] : conferencia.listarProblemas(valor, lugar)));

    return { ...comNulo, opcoes: { "": conferencia } };
}

export function lista<TValor>(
    elemento: Conferencia<TValor>, maximo: number, minimo = 0,
): Conferencia<readonly TValor[]> {
    const conferencia = criarConferencia<readonly TValor[]>((valor, lugar) => {
        if (!Array.isArray(valor)) return [{ lugar, texto: "esperava uma lista" }];

        // Numa lista grande demais, os elementos nem são lidos.
        if (valor.length < minimo || valor.length > maximo) {
            return [{ lugar, texto: `esperava de ${minimo} a ${maximo} elementos` }];
        }

        // `Array.from` também passa pelos lugares vazios de uma lista.
        return Array.from(valor as readonly unknown[]).flatMap((item, indice) =>
            elemento.listarProblemas(item, `${lugar}[${indice}]`));
    });

    return { ...conferencia, elemento };
}

/**
 * Um conjunto com exatamente estes campos: um a mais também é problema. A regra confere os campos
 * juntos, e só quando cada um já está certo.
 */
export function objeto<TValor extends object>(
    campos: CamposDe<TValor>, regra?: (valor: TValor) => string | null,
): Conferencia<TValor> {
    const esperados = Object.entries(campos as Readonly<Record<string, Conferencia<unknown>>>);
    const nomes = new Set(esperados.map(([nome]) => nome));

    const conferencia = criarConferencia<TValor>((valor, lugar) => {
        if (!ehObjeto(valor)) return [{ lugar, texto: "esperava um conjunto de campos" }];

        const sobras = Object.keys(valor)
            .filter((nome) => !nomes.has(nome))
            .map((nome) => ({ lugar: juntarLugar(lugar, nome), texto: "este campo não existe" }));

        const errados = esperados.flatMap(([nome, campo]) => {
            if (valor[nome] === undefined && campo.aceitaAusente) return [];

            return campo.listarProblemas(valor[nome], juntarLugar(lugar, nome));
        });

        const problemas = [...sobras, ...errados];

        if (problemas.length > 0) return problemas;

        const quebrada = regra?.(valor as TValor) ?? null;

        return quebrada === null ? [] : [{ lugar, texto: quebrada }];
    });

    return { ...conferencia, campos };
}

/** Um conjunto com chaves de uma lista fechada, cada uma podendo faltar. */
export function registroParcial<TChave extends string, TValor>(
    chaves: readonly TChave[], conferencia: Conferencia<TValor>,
): Conferencia<Readonly<Partial<Record<TChave, TValor>>>> {
    const campos = Object.fromEntries(chaves.map((chave) => [chave, opcional(conferencia)]));

    return objeto(campos as never);
}

/** Conjuntos diferentes conforme o valor de um campo, como o molde de um Dom. */
export function conforme<TValor extends object>(
    campo: keyof TValor & string, opcoes: Readonly<Record<string, Conferencia<never>>>,
): Conferencia<TValor> {
    const conferencia = criarConferencia<TValor>((valor, lugar) => {
        if (!ehObjeto(valor)) return [{ lugar, texto: "esperava um conjunto de campos" }];

        const escolha = valor[campo];
        const existe = typeof escolha === "string" && Object.hasOwn(opcoes, escolha);

        if (existe) return opcoes[escolha].listarProblemas(valor, lugar);

        return [{ lugar: juntarLugar(lugar, campo), texto: descreverInexistente(escolha) }];
    });

    return { ...conferencia, opcoes };
}

/** Uma conferência que só olha o próprio valor, e tem no máximo um problema. */
function criarSimples<TValor>(
    examinar: (valor: unknown) => string | null,
): Conferencia<TValor> {
    return criarConferencia((valor, lugar) => {
        const problema = examinar(valor);

        return problema === null ? [] : [{ lugar, texto: problema }];
    });
}

function criarConferencia<TValor>(
    listarProblemas: Conferencia<TValor>["listarProblemas"],
): Conferencia<TValor> {
    return {
        listarProblemas,
        conferir: (valor, onde) => {
            const primeiro = listarProblemas(valor, onde).at(0);

            return primeiro ? `${primeiro.lugar}: ${primeiro.texto}` : null;
        },
    };
}

/** O endereço de um campo. No topo da ficha, é só o nome dele. */
function juntarLugar(lugar: string, campo: string): string {
    return lugar ? `${lugar}.${campo}` : campo;
}

function descreverInexistente(valor: unknown): string {
    return `"${String(valor)}" não existe no Contratados 5`;
}

function ehNumero(valor: unknown): valor is number {
    return typeof valor === "number";
}
