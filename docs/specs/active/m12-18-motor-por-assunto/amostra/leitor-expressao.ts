import { ATRIBUTOS, NOME_ATRIBUTO } from "../atributos";
import type { AtributoEnum } from "../enums";

// Um número escrito na expressão, ou o que saiu de um passo anterior.
export type Valor = { readonly numero: number } | { readonly passo: number };

export type Operacao = "somar" | "subtrair" | "multiplicar" | "dividir";

// Uma caixa do fluxograma.
export interface Passo {
    readonly acao: "consultar" | "rolar" | Operacao;

    // De onde vêm os valores: são as setas que chegam na caixa.
    readonly usa: readonly Valor[];

    // O passo escrito em português.
    readonly texto: string;

    // Em "consultar": o que buscar na ficha.
    readonly fonte?: AtributoEnum | "NIVEL";

    // Em "rolar": o tipo do dado. A quantidade está em `usa`.
    readonly faces?: number;

    // Em "rolar": quais dados ficam. Sem isso, ficam todos.
    readonly manter?: { readonly quantos: number; readonly quais: "maiores" | "menores" };
}

// Separa o texto em pedaços: números, `kh`, `kl`, o `d` do dado, nomes e sinais.
const PEDACOS = /\d+|kh|kl|d(?=\d)|[a-z]+?(?=d\d|[^a-z]|$)|\S/gi;

// Lê uma expressão, como `2d6 + FOR*2`, e devolve os passos para chegar no resultado.
// Ele não rola nada: quem rola segue os passos na ordem.
export class LeitorExpressao {
    readonly passos: Passo[] = [];

    // Onde está o resultado da expressão inteira.
    readonly resultado: Valor;

    // O que ainda falta ler.
    private readonly pedacos: string[];

    /** Lê a expressão inteira. Se algo não fizer sentido, o erro diz o quê. */
    constructor(expressao: string) {
        this.pedacos = expressao.match(PEDACOS) ?? [];
        this.resultado = this.lerSomas();

        // Sobrou pedaço: a expressão tem algo fora de lugar.
        if (this.pedacos.length > 0) {
            throw new Error(`Não entendi "${this.pedacos[0]}".`);
        }
    }

    /** Lê `a + b − c`. */
    private lerSomas(): Valor {
        let valor = this.lerProdutos();

        for (;;) {
            if (this.pegar("+")) {
                valor = this.anotarConta("somar", valor, this.lerProdutos());
            } else if (this.pegar("-")) {
                valor = this.anotarConta("subtrair", valor, this.lerProdutos());
            } else {
                return valor;
            }
        }
    }

    /** Lê `a * b / c`, que se resolve antes das somas. */
    private lerProdutos(): Valor {
        let valor = this.lerDados();

        for (;;) {
            if (this.pegar("*")) {
                valor = this.anotarConta("multiplicar", valor, this.lerDados());
            } else if (this.pegar("/")) {
                valor = this.anotarConta("dividir", valor, this.lerDados());
            } else {
                return valor;
            }
        }
    }

    /** Lê `2d6`, `d20` ou `3d20kh1`. Sem o `d`, é só um valor. */
    private lerDados(): Valor {
        // `d20` sozinho é 1 dado.
        const quantidade = this.temProximo("d") ? { numero: 1 } : this.lerValor();

        if (!this.pegar("d")) return quantidade;

        const faces = this.lerNumero();
        const manter = this.lerMantidos();

        // A quantidade pode ser um número ou sair de outro passo, como em `(1d4)d6`.
        const dados = "numero" in quantidade
            ? `${quantidade.numero}D${faces}`
            : `tantos D${faces} quanto ${this.nomear(quantidade)}`;

        const texto = manter
            ? `Rolar ${dados}, valendo ${this.nomearMantidos(manter)}`
            : `Rolar ${dados}`;

        return this.anotar({ acao: "rolar", usa: [quantidade], texto, faces, manter });
    }

    /** Lê `kh1`, que fica com o maior dado, ou `kl1`, que fica com o menor. */
    private lerMantidos(): Passo["manter"] {
        if (this.pegar("kh")) return { quais: "maiores", quantos: this.lerNumero() };
        if (this.pegar("kl")) return { quais: "menores", quantos: this.lerNumero() };

        return undefined;
    }

    /** Lê um número, um atributo, o Nível ou uma conta entre parênteses. */
    private lerValor(): Valor {
        if (this.pegar("(")) {
            const valor = this.lerSomas();

            if (!this.pegar(")")) throw new Error("Falta fechar um parêntese.");

            return valor;
        }

        const comecaNumero = /^\d/.test(this.pedacos[0] ?? "");

        return comecaNumero ? { numero: this.lerNumero() } : this.lerFonte();
    }

    /** Lê um número inteiro. */
    private lerNumero(): number {
        const pedaco = this.pedacos.shift() ?? "";

        if (!/^\d+$/.test(pedaco)) throw new Error("Falta um número na expressão.");

        return Number(pedaco);
    }

    /** Lê `FOR`, `LUT` ou `NIV`: as três primeiras letras já bastam. */
    private lerFonte(): Valor {
        const escrito = this.pedacos.shift() ?? "";
        const sigla = escrito.toUpperCase();

        if (!escrito) throw new Error("A conta parou no meio.");

        const fontes = [...ATRIBUTOS, "NIVEL" as const];
        const fonte = fontes.find((nome) => sigla.length >= 3 && nome.startsWith(sigla));

        if (!fonte) throw new Error(`Não entendi "${escrito}".`);

        const nome = fonte === "NIVEL" ? "Nível" : NOME_ATRIBUTO[fonte];

        return this.anotar({ acao: "consultar", usa: [], texto: `Pegar ${nome} na ficha`, fonte });
    }

    /** Guarda uma das quatro contas, já com o texto dela. */
    private anotarConta(acao: Operacao, primeiro: Valor, segundo: Valor): Valor {
        const um = this.nomear(primeiro);
        const outro = this.nomear(segundo);

        const textos: Readonly<Record<Operacao, string>> = {
            somar: `Somar ${um} com ${outro}`,
            subtrair: `Começar com ${um} e tirar ${outro}`,
            multiplicar: `Multiplicar ${um} por ${outro}`,
            dividir: `Dividir ${um} por ${outro}, para baixo`,
        };

        return this.anotar({ acao, usa: [primeiro, segundo], texto: textos[acao] });
    }

    /** Guarda o passo e devolve o número dele, para os próximos usarem. */
    private anotar(passo: Passo): Valor {
        this.passos.push(passo);

        return { passo: this.passos.length };
    }

    /** Escreve "o maior" ou "os 2 maiores". */
    private nomearMantidos({ quantos, quais }: NonNullable<Passo["manter"]>): string {
        if (quantos > 1) return `os ${quantos} ${quais}`;

        return quais === "maiores" ? "o maior" : "o menor";
    }

    /** Escreve um valor dentro da frase: "2" ou "o passo 3". */
    private nomear(valor: Valor): string {
        return "numero" in valor ? String(valor.numero) : `o passo ${valor.passo}`;
    }

    /** Se o próximo pedaço é este, sem tirá-lo da fila. */
    private temProximo(pedaco: string): boolean {
        return this.pedacos[0]?.toLowerCase() === pedaco;
    }

    /** Tira o próximo pedaço da fila, se for este. */
    private pegar(pedaco: string): boolean {
        const achou = this.temProximo(pedaco);

        if (achou) this.pedacos.shift();

        return achou;
    }
}
