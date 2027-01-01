import { NOME_TIPO_DANO } from "../defesa/nomes";
import { NOME_SUBTIPO_DANO } from "../ficha/numeros.dados";
import type { LeitorExpressao, Passo, Valor } from "./leitor-expressao";
import type { ExpressaoPecasDto, FontePeca, PecaExpressaoDto } from "./pecas.dtos";

// Um trecho escrito e a força do que o segura junto: soma, produto ou uma coisa só.
interface Trecho {
    readonly texto: string;
    readonly forca: 1 | 2 | 3;
}

/** A sigla de um atributo ou do Nível, como o livro escreve: FOR, LUT, NIV. */
export function escreverSigla(fonte: FontePeca): string {
    return fonte.slice(0, 3);
}

// Escreve de volta o que o leitor entendeu, em peças ou em texto. Não lê texto nenhum: quem lê é o
// `LeitorExpressao`, e por isso os dois não divergem.
export class EscritorExpressao {
    /** Separa a expressão lida nas peças que se somam. */
    separarPecas({ partes, passos, repeticoes }: LeitorExpressao): ExpressaoPecasDto {
        const pecas = partes.flatMap(({ valor, tipo, subtipo }) => {
            const dano = tipo && { dano: { tipo, ...(subtipo && { subtipo }) } };

            return this.listarPecas(passos, valor, 1).map((peca) => ({ ...peca, ...dano }));
        });

        return { pecas, repeticoes };
    }

    /**
     * Escreve a expressão das peças. O tipo de dano vale para o que vem antes dele, e por isso o
     * que não tem tipo vai para o fim: a soma é a mesma.
     */
    escrever({ pecas, repeticoes }: ExpressaoPecasDto): string {
        const comTipo = pecas.filter(({ dano }) => dano);
        const ordenadas = [...comTipo, ...pecas.filter(({ dano }) => !dano)];
        const corpo = ordenadas.map((peca, indice) => {
            const termo = this.escreverPeca(peca);
            const sinal = peca.sinal === 1 ? "+ " : "- ";
            const comSinal = indice > 0 ? `${sinal}${termo}` : `${peca.sinal === 1 ? "" : "-"}${termo}`;
            const proxima = ordenadas[indice + 1];
            const tipo = this.nomearDano(peca);
            const fecha = tipo && (!proxima || this.nomearDano(proxima) !== tipo);

            return fecha ? `${comSinal} [${tipo}]` : comSinal;
        }).join(" ");

        return repeticoes > 1 && corpo ? `(${corpo})#${repeticoes}` : corpo;
    }

    /** Uma peça, sem o sinal e sem o tipo. */
    escreverPeca(peca: PecaExpressaoDto): string {
        switch (peca.forma) {
            case "DADO": {
                const { quantidade, faces, explode, manter } = peca;
                const solta = typeof quantidade === "string" && !/^(\d+|[A-Z]+)$/i.test(quantidade);
                const mantidos = manter
                    ? `${manter.quais === "maiores" ? "kh" : "kl"}${manter.quantos}`
                    : "";

                return `${solta ? `(${quantidade})` : quantidade}D${faces}${explode ? "!" : ""}`
                    + mantidos;
            }
            case "FONTE": {
                const sigla = escreverSigla(peca.fonte);

                if (peca.multiplicador !== undefined) return `${sigla}*${peca.multiplicador}`;

                return peca.divisor === undefined ? sigla : `${sigla}/${peca.divisor}`;
            }
            case "NUMERO":
                return String(peca.valor);
            case "CONTA":
                // Uma soma solta vira várias peças ao ser lida, e o sinal valeria só na primeira.
                return this.temSomaSolta(peca.texto) ? `(${peca.texto})` : peca.texto;
            case "TESTE":
                return `{${peca.dados}}d20${peca.margem > 1 ? `cm${peca.margem}` : ""}`;
        }
    }

    /** As peças de um valor: somas e subtrações se abrem, o resto fica inteiro. */
    private listarPecas(
        passos: readonly Passo[], valor: Valor, sinal: 1 | -1,
    ): PecaExpressaoDto[] {
        if ("numero" in valor) return [{ forma: "NUMERO", sinal, valor: valor.numero }];

        const passo = passos[valor.passo - 1];
        const [primeiro, segundo] = passo.usa;

        switch (passo.acao) {
            case "somar":
                return [
                    ...this.listarPecas(passos, primeiro, sinal),
                    ...this.listarPecas(passos, segundo, sinal),
                ];
            case "subtrair": {
                // O sinal de menos no começo é uma conta que parte do 0.
                const antes = "numero" in primeiro && primeiro.numero === 0
                    ? []
                    : this.listarPecas(passos, primeiro, sinal);

                return [...antes, ...this.listarPecas(passos, segundo, sinal === 1 ? -1 : 1)];
            }
            case "rolar":
                return [{
                    forma: "DADO",
                    sinal,
                    quantidade: "numero" in primeiro
                        ? primeiro.numero
                        : this.escreverValor(passos, primeiro).texto,
                    faces: passo.faces ?? 0,
                    ...(passo.manter && { manter: passo.manter }),
                    ...(passo.explode && { explode: true }),
                }];
            case "consultar":
                return [{ forma: "FONTE", sinal, fonte: passo.fonte! }];
            case "testar":
                return [{
                    forma: "TESTE",
                    sinal,
                    dados: this.escreverValor(passos, primeiro).texto,
                    margem: passo.margem ?? 1,
                }];
            default:
                return [this.lerProduto(passos, valor, sinal)];
        }
    }

    /** `FOR*2` e `FOR/2` são peças do atributo; o resto das contas fica como conta. */
    private lerProduto(
        passos: readonly Passo[], valor: { readonly passo: number }, sinal: 1 | -1,
    ): PecaExpressaoDto {
        const { acao, usa: [primeiro, segundo] } = passos[valor.passo - 1];
        const base = "passo" in primeiro ? passos[primeiro.passo - 1] : undefined;

        if (base?.acao === "consultar" && "numero" in segundo) {
            const escala = acao === "multiplicar"
                ? { multiplicador: segundo.numero }
                : { divisor: segundo.numero };

            return { forma: "FONTE", sinal, fonte: base.fonte!, ...escala };
        }

        return { forma: "CONTA", sinal, texto: this.escreverValor(passos, valor).texto };
    }

    /** Escreve uma conta inteira, com os parênteses de que ela precisa. */
    private escreverValor(passos: readonly Passo[], valor: Valor): Trecho {
        if ("numero" in valor) return { texto: String(valor.numero), forca: 3 };

        const passo = passos[valor.passo - 1];
        const [primeiro, segundo] = passo.usa;
        // Entre parênteses o que segura menos do que a conta de fora pede.
        const ler = (parte: Valor, minima: number): string => {
            const { texto, forca } = this.escreverValor(passos, parte);

            return forca < minima ? `(${texto})` : texto;
        };

        switch (passo.acao) {
            case "consultar":
                return { texto: escreverSigla(passo.fonte!), forca: 3 };
            case "converter":
                return this.escreverValor(passos, primeiro);
            case "somar":
                return { texto: `${ler(primeiro, 1)}+${ler(segundo, 1)}`, forca: 1 };
            case "subtrair":
                return "numero" in primeiro && primeiro.numero === 0
                    ? { texto: `-${ler(segundo, 2)}`, forca: 1 }
                    : { texto: `${ler(primeiro, 1)}-${ler(segundo, 2)}`, forca: 1 };
            case "multiplicar":
                return { texto: `${ler(primeiro, 2)}*${ler(segundo, 3)}`, forca: 2 };
            case "dividir":
                return { texto: `${ler(primeiro, 2)}/${ler(segundo, 3)}`, forca: 2 };
            case "rolar": {
                const quantidade = ler(primeiro, 3);
                const mantidos = passo.manter
                    ? `${passo.manter.quais === "maiores" ? "kh" : "kl"}${passo.manter.quantos}`
                    : "";

                return {
                    texto: `${quantidade}D${passo.faces}${passo.explode ? "!" : ""}${mantidos}`,
                    forca: 3,
                };
            }
            case "testar": {
                const margem = (passo.margem ?? 1) > 1 ? `cm${passo.margem}` : "";

                return { texto: `{${ler(primeiro, 1)}}d20${margem}`, forca: 3 };
            }
        }
    }

    private nomearDano({ dano }: PecaExpressaoDto): string {
        if (!dano) return "";

        return dano.subtipo ? NOME_SUBTIPO_DANO[dano.subtipo] : NOME_TIPO_DANO[dano.tipo];
    }

    /** Se há `+` ou `−` fora de parênteses e chaves. */
    private temSomaSolta(texto: string): boolean {
        let aberto = 0;

        return [...texto].some((letra) => {
            if (letra === "(" || letra === "{") aberto += 1;
            if (letra === ")" || letra === "}") aberto -= 1;

            return aberto === 0 && (letra === "+" || letra === "-" || letra === "−");
        });
    }
}
