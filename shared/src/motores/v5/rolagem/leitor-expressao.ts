import { ATRIBUTOS, NOME_ATRIBUTO } from "../atributos/atributos.dados";
import { SubtipoDanoEnum, TipoDanoEnum, type AtributoEnum } from "../enums";
import { REPETICOES_MAXIMAS, TAMANHO_MAXIMO_EXPRESSAO, TIPO_POR_SUBTIPO } from "./expressao.dados";

// Um número escrito na expressão, ou o que saiu de um passo anterior.
export type Valor = { readonly numero: number } | { readonly passo: number };

export type Operacao = "somar" | "subtrair" | "multiplicar" | "dividir";

// Uma caixa do fluxograma.
export interface Passo {
    readonly acao: "consultar" | "converter" | "rolar" | "testar" | Operacao;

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

    // Em "rolar": cada dado que sai no máximo rola mais um.
    readonly explode?: boolean;

    // Em "testar": a margem de crítico. 1 é só o 20.
    readonly margem?: number;
}

// Um pedaço do resultado, com o tipo de dano dele. Sem colchetes, não há tipo.
export interface Parte {
    readonly valor: Valor;
    readonly tipo?: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

// Separa o texto em pedaços: números, `kh`, `kl`, `cm`, o `d` do dado, nomes e sinais.
const PEDACOS = /\d+|kh|kl|cm|d(?=\d)|[a-z]+?(?=d\d|[^a-z]|$)|\S/gi;

// Lê uma expressão, como `2d6 + FOR*2`, e devolve os passos para chegar no resultado.
// Ele não rola nada: quem rola segue os passos na ordem.
//
//     2d6 + FOR*2          dados, atributos, Nível e contas
//     DESd6                tantos D6 quanto a Destreza, somados
//     4d6kh3               ficam os 3 maiores; com `kl`, os menores
//     1d6!                 no máximo, rola mais um
//     {LUT+1}d20cm2 + NIV  teste de Luta com +1 dado e margem de crítico 2
//     2d8 [Corte] + 1d6    o tipo vale para o que vem antes dele
//     (1d6+2)#3            a expressão inteira, 3 vezes
//
// Livro: "Testes", "Crítico", "Dano" e "Cálculos".
export class LeitorExpressao {
    readonly passos: Passo[] = [];

    // O resultado. Uma expressão sem tipo de dano tem uma parte só.
    readonly partes: Parte[] = [];

    // Quantas vezes fazer a rolagem inteira, cada uma com o próprio resultado.
    readonly repeticoes: number;

    // O que ainda falta ler.
    private readonly pedacos: string[];

    // Entre chaves, cada atributo vira os dados de teste dele.
    private dentroTeste = false;

    /** Lê a expressão inteira. Se algo não fizer sentido, o erro diz o quê. */
    constructor(expressao: string) {
        if (expressao.length > TAMANHO_MAXIMO_EXPRESSAO) {
            throw new Error(`A expressão passa de ${TAMANHO_MAXIMO_EXPRESSAO} letras.`);
        }

        this.pedacos = this.separarPedacos(expressao);
        this.repeticoes = this.lerRepeticoes();

        // Depois de um tipo de dano, um sinal começa outra parte.
        do {
            this.partes.push(this.lerParte());
        } while (this.temProximo("+") || this.temProximo("-"));

        // Sobrou pedaço: a expressão tem algo fora de lugar.
        if (this.pedacos.length > 0) {
            throw new Error(`Não entendi "${this.pedacos[0]}".`);
        }
    }

    /** Separa o texto em pedaços, sem acento e com os sinais do livro (×, ÷ e −) trocados. */
    private separarPedacos(expressao: string): string[] {
        const texto = expressao
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/×/g, "*")
            .replace(/÷/g, "/")
            .replace(/−/g, "-");

        const pedacos = texto.match(PEDACOS);

        if (!pedacos) throw new Error("A expressão está vazia.");

        return pedacos;
    }

    /** Lê o `#3` de `(1d6 + 2)#3` e tira os parênteses de fora. */
    private lerRepeticoes(): number {
        const posicao = this.pedacos.indexOf("#");

        if (posicao < 0) return 1;

        const [, vezes, ...resto] = this.pedacos.splice(posicao);
        const abre = this.pedacos.shift();
        const fecha = this.pedacos.pop();

        if (abre !== "(" || fecha !== ")" || resto.length > 0) {
            throw new Error("A repetição vale para a expressão inteira, como em (1d6+2)#3.");
        }

        const repeticoes = Number(vezes);

        if (!(repeticoes >= 1 && repeticoes <= REPETICOES_MAXIMAS)) {
            throw new Error(`A repetição vai de 1 a ${REPETICOES_MAXIMAS}.`);
        }

        return repeticoes;
    }

    /** Lê uma conta e o tipo de dano que vem depois dela, se houver. */
    private lerParte(): Parte {
        const valor = this.lerSomas();

        return { valor, ...this.lerTipo() };
    }

    /** Lê `[Fogo]`, `[Químico]` ou, como no livro, `Químico[Fogo]`. */
    private lerTipo(): Pick<Parte, "tipo" | "subtipo"> {
        const tipos = Object.values(TipoDanoEnum);
        const subtipos = Object.values(SubtipoDanoEnum);

        // No livro, o tipo vem antes do colchete, e dentro fica só o subtipo.
        const deFora = this.pedacos[1] === "[" ? this.buscarNome(tipos, this.pedacos[0]) : undefined;

        if (deFora) this.pedacos.shift();
        if (!this.pegar("[")) return {};

        const escrito = this.pedacos.shift() ?? "";
        const subtipo = this.buscarNome(subtipos, escrito);
        const tipo = subtipo ? TIPO_POR_SUBTIPO[subtipo] : this.buscarNome(tipos, escrito);

        if (!tipo) throw new Error(`Não conheço o tipo de dano "${escrito}".`);
        if (deFora && !(subtipo && tipo === deFora)) {
            throw new Error(`"${escrito}" não é um subtipo desse dano.`);
        }
        if (!this.pegar("]")) throw new Error("Falta fechar um colchete.");

        return subtipo ? { tipo, subtipo } : { tipo };
    }

    /** Lê `a + b − c`, que pode começar com um sinal. */
    private lerSomas(): Valor {
        const comecaNegativo = this.pegar("-");

        if (!comecaNegativo) this.pegar("+");

        let valor = this.lerProdutos();

        if (comecaNegativo) valor = this.anotarConta("subtrair", { numero: 0 }, valor);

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
                const divisor = this.lerDados();

                if ("numero" in divisor && divisor.numero === 0) {
                    throw new Error("Não dá para dividir por 0.");
                }

                valor = this.anotarConta("dividir", valor, divisor);
            } else {
                return valor;
            }
        }
    }

    /** Lê `2d6`, `d20`, `1d6!`, `3d20kh1` ou um teste. Sem o `d`, é só um valor. */
    private lerDados(): Valor {
        if (this.pegar("{")) return this.lerTeste();

        // `d20` sozinho é 1 dado.
        const quantidade = this.temProximo("d") ? { numero: 1 } : this.lerValor();

        if (!this.pegar("d")) return quantidade;

        const faces = this.lerPositivo("O dado");
        const explode = this.pegar("!");
        const manter = this.lerMantidos();

        if (explode && faces === 1) throw new Error("Um D1 explodiria para sempre.");
        if (this.temProximo("cm")) {
            throw new Error("A margem de crítico é só do teste, como em {LUT}d20cm2.");
        }

        // A quantidade pode ser um número ou sair de outro passo, como em `(1d4)d6`.
        const dados = "numero" in quantidade
            ? `${quantidade.numero}D${faces}`
            : `tantos D${faces} quanto ${this.nomear(quantidade)}`;

        const texto = [
            `Rolar ${dados}`,
            explode ? `rolando mais um a cada ${faces}` : "",
            manter ? `valendo ${this.nomearMantidos(manter)}` : "",
        ].filter(Boolean).join(", ");

        return this.anotar({
            acao: "rolar",
            usa: [quantidade],
            texto,
            faces,
            ...(manter && { manter }),
            ...(explode && { explode }),
        });
    }

    /** Lê `{LUT + 1}d20cm2`. Entre chaves tudo é dado, e o atributo já entra convertido. */
    private lerTeste(): Valor {
        if (this.dentroTeste) throw new Error("Um teste não cabe dentro de outro.");

        this.dentroTeste = true;
        const dados = this.lerSomas();
        this.dentroTeste = false;

        if (!this.pegar("}")) throw new Error("Falta fechar uma chave.");
        if (!this.pegar("d") || this.lerNumero() !== 20) {
            throw new Error("Depois das chaves vem d20, como em {LUT}d20.");
        }

        const margem = this.pegar("cm") ? this.lerPositivo("A margem de crítico") : 1;

        const quantos = "numero" in dados
            ? `${dados.numero} ${dados.numero === 1 ? "dado" : "dados"}`
            : `tantos dados quanto ${this.nomear(dados)}`;
        const critico = margem > 1 ? `, com crítico de ${21 - margem} para cima` : "";

        return this.anotar({
            acao: "testar", usa: [dados], texto: `Rolar um teste com ${quantos}${critico}`, margem,
        });
    }

    /** Lê `kh1`, que fica com o maior dado, ou `kl1`, que fica com o menor. */
    private lerMantidos(): Passo["manter"] {
        if (this.pegar("kh")) {
            return { quais: "maiores", quantos: this.lerPositivo("O kh") };
        }

        if (this.pegar("kl")) {
            return { quais: "menores", quantos: this.lerPositivo("O kl") };
        }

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

    /** Lê um número de 1 para cima. `dono` diz, no erro, de quem ele é. */
    private lerPositivo(dono: string): number {
        const numero = this.lerNumero();

        if (numero < 1) throw new Error(`${dono} pede um número de 1 para cima.`);

        return numero;
    }

    /** Lê `FOR`, `LUT` ou `NIV`. Entre chaves, o atributo já sai em dados de teste. */
    private lerFonte(): Valor {
        const escrito = this.pedacos.shift();

        if (!escrito) throw new Error("A conta parou no meio.");

        const fonte = this.buscarNome([...ATRIBUTOS, "NIVEL" as const], escrito);

        if (!fonte) throw new Error(`Não entendi "${escrito}".`);

        const nome = fonte === "NIVEL" ? "Nível" : NOME_ATRIBUTO[fonte];
        const valor = this.anotar({
            acao: "consultar", usa: [], texto: `Pegar ${nome} na ficha`, fonte,
        });

        // O Nível não é atributo: ele entra como está.
        if (!this.dentroTeste || fonte === "NIVEL") return valor;

        return this.anotar({
            acao: "converter",
            usa: [valor],
            texto: `Converter ${this.nomear(valor)} em dados de teste`,
        });
    }

    /** Acha um nome pelo começo dele: as três primeiras letras já bastam. */
    private buscarNome<Nome extends string>(
        nomes: readonly Nome[], escrito: string,
    ): Nome | undefined {
        if (escrito.length < 3) return undefined;

        return nomes.find((nome) => nome.startsWith(escrito.toUpperCase()));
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
