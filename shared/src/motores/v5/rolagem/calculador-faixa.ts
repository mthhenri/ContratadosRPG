import { converterAtributoEmDados, type Atributos } from "../atributos";
import { dividirParaBaixo } from "../comum";
import { CriterioRolagemEnum } from "../enums";
import { lerTeste, montarRolagemTeste } from "../testes";
import { DADOS_MAXIMOS } from "./expressao.dados";
import type { LeitorExpressao, Passo, Valor } from "./leitor-expressao";
import type { ExpressaoFaixaDto } from "./pecas.dtos";

// Cada resultado possível e a chance dele.
type Chances = ReadonlyMap<number, number>;

// Limites da conta, e não da rolagem: acima deles a faixa não é mostrada, em vez de travar a tela.
const CASOS_MAXIMOS = 200_000;
const FACES_MAXIMAS = 100;
const POOL_MANTIDO_MAXIMO = 600;

// Diz o menor, o maior e a média de uma expressão, sem rolar nada: ele soma as chances de cada
// resultado, passo a passo. Quando um dado explode não há maior, e ele não responde.
//
// Livro: "Testes", "Crítico" e "Dano".
export class CalculadorFaixa {
    constructor(
        private readonly atributos: Atributos,
        private readonly nivel: number,
    ) {}

    /** A faixa de uma rolagem, sem as repetições; `undefined` quando não dá para dizer. */
    calcular({ passos, partes }: LeitorExpressao): ExpressaoFaixaDto | undefined {
        const feitos: (Chances | undefined)[] = [];
        const ler = (valor: Valor): Chances | undefined =>
            ("numero" in valor ? new Map([[valor.numero, 1]]) : feitos[valor.passo - 1]);

        for (const passo of passos) feitos.push(this.fazerPasso(passo, passo.usa.map(ler)));

        const total = partes.reduce<Chances | undefined>(
            (soma, { valor }) => this.juntar(soma, ler(valor), (um, outro) => um + outro),
            new Map([[0, 1]]),
        );

        if (!total) return undefined;

        const resultados = [...total.keys()];

        return {
            // Sem espalhar a lista: ela pode ter mais casos do que cabe numa chamada.
            minimo: resultados.reduce((menor, valor) => Math.min(menor, valor)),
            maximo: resultados.reduce((maior, valor) => Math.max(maior, valor)),
            media: [...total].reduce((soma, [valor, chance]) => soma + valor * chance, 0),
        };
    }

    private fazerPasso(
        passo: Passo, [primeiro, segundo]: readonly (Chances | undefined)[],
    ): Chances | undefined {
        switch (passo.acao) {
            case "consultar": {
                const { fonte } = passo;
                const valor = fonte === undefined || fonte === "NIVEL"
                    ? this.nivel
                    : this.atributos[fonte];

                return new Map([[valor, 1]]);
            }
            case "converter":
                return this.mudar(primeiro, converterAtributoEmDados);
            case "somar":
                return this.juntar(primeiro, segundo, (um, outro) => um + outro);
            case "subtrair":
                return this.juntar(primeiro, segundo, (um, outro) => um - outro);
            case "multiplicar":
                return this.juntar(primeiro, segundo, (um, outro) => um * outro);
            case "dividir":
                return segundo?.has(0)
                    ? undefined
                    : this.juntar(primeiro, segundo, dividirParaBaixo);
            case "rolar":
                return this.misturar(primeiro, (dados) => this.rolarDados(dados, passo));
            case "testar":
                return this.misturar(primeiro, (dados) => this.testar(dados, passo.margem ?? 1));
        }
    }

    /** Aplica uma conta a cada resultado possível. */
    private mudar(
        chances: Chances | undefined, conta: (valor: number) => number,
    ): Chances | undefined {
        return chances && this.somarChances(
            [...chances].map(([valor, chance]) => [conta(valor), chance]),
        );
    }

    /** Junta dois valores independentes por uma conta. */
    private juntar(
        um: Chances | undefined, outro: Chances | undefined,
        conta: (primeiro: number, segundo: number) => number,
    ): Chances | undefined {
        if (!um || !outro || um.size * outro.size > CASOS_MAXIMOS) return undefined;

        const casos: [number, number][] = [];

        for (const [primeiro, chance] of um) {
            for (const [segundo, outra] of outro) {
                casos.push([conta(primeiro, segundo), chance * outra]);
            }
        }

        return this.somarChances(casos);
    }

    /** Quando a quantidade também varia, cada quantidade entra com a chance dela. */
    private misturar(
        quantidades: Chances | undefined, rolar: (dados: number) => Chances | undefined,
    ): Chances | undefined {
        if (!quantidades) return undefined;

        const casos: [number, number][] = [];

        for (const [dados, chance] of quantidades) {
            const rolada = rolar(dados);

            if (!rolada || casos.length + rolada.size > CASOS_MAXIMOS) return undefined;

            for (const [valor, outra] of rolada) casos.push([valor, chance * outra]);
        }

        return this.somarChances(casos);
    }

    private somarChances(casos: readonly (readonly [number, number])[]): Chances {
        const chances = new Map<number, number>();

        for (const [valor, chance] of casos) chances.set(valor, (chances.get(valor) ?? 0) + chance);

        return chances;
    }

    private rolarDados(
        dados: number, { faces = 0, explode, manter }: Passo,
    ): Chances | undefined {
        const quantidade = Math.max(0, dados);

        if (explode || quantidade > DADOS_MAXIMOS || faces > FACES_MAXIMAS) return undefined;

        if (manter && manter.quantos < quantidade) {
            return this.manterDados(quantidade, faces, manter);
        }

        const dado: Chances = new Map(
            Array.from({ length: faces }, (_, indice) => [indice + 1, 1 / faces]),
        );

        return Array.from({ length: quantidade }).reduce<Chances | undefined>(
            (soma) => this.juntar(soma, dado, (um, outro) => um + outro), new Map([[0, 1]]),
        );
    }

    /**
     * Soma só os maiores (ou menores). Vai da face mais alta para a mais baixa, decidindo quantos
     * dos dados que faltam saíram nela; os primeiros a sair são os que ficam.
     */
    private manterDados(
        quantidade: number, faces: number, { quantos, quais }: NonNullable<Passo["manter"]>,
    ): Chances | undefined {
        if (quantidade * faces > POOL_MANTIDO_MAXIMO) return undefined;

        // Por quantos dados ainda faltam, a chance de cada soma.
        let estados = new Map<number, Chances>([[quantidade, new Map([[0, 1]])]]);

        for (let face = faces; face >= 1; face -= 1) {
            const proximos = new Map<number, [number, number][]>();

            for (const [faltam, somas] of estados) {
                const chance = 1 / face;
                // Nenhum dos que faltam saiu acima desta face.
                let nesta = (1 - chance) ** faltam;

                for (let saiu = 0; saiu <= faltam; saiu += 1) {
                    if (face === 1) nesta = saiu === faltam ? 1 : 0;

                    const ficam = Math.max(0, Math.min(saiu, quantos - (quantidade - faltam)));
                    const valor = quais === "maiores" ? face : faces + 1 - face;
                    const lista = proximos.get(faltam - saiu) ?? [];

                    for (const [soma, antes] of somas) {
                        lista.push([soma + ficam * valor, antes * nesta]);
                    }

                    proximos.set(faltam - saiu, lista);
                    nesta *= ((faltam - saiu) / (saiu + 1)) * (chance / (1 - chance));
                }
            }

            estados = new Map(
                [...proximos].map(([faltam, casos]) => [faltam, this.somarChances(casos)]),
            );
        }

        const fim = estados.get(0)!;

        return new Map([...fim].filter(([, chance]) => chance > 0));
    }

    /** Com os dados do teste, a chance de cada resultado, já com o +2 do crítico. */
    private testar(dados: number, margemCritico: number): Chances | undefined {
        const { quantidade, criterio } = montarRolagemTeste(dados);

        if (quantidade > DADOS_MAXIMOS) return undefined;

        // A chance de o dado que vale ser este: o maior, ou o menor.
        const casos = Array.from({ length: 20 }, (_, indice): [number, number] => {
            const dado = indice + 1;
            const ate = criterio === CriterioRolagemEnum.MAIOR ? dado : 21 - dado;
            const chance = (ate / 20) ** quantidade - ((ate - 1) / 20) ** quantidade;
            const { total } = lerTeste(
                { rolados: [dado], criterio, valorFixo: 0, margemCritico },
            );

            return [total, chance];
        });

        return this.somarChances(casos);
    }
}
