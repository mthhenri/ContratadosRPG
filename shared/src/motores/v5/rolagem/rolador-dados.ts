import { converterAtributoEmDados, type Atributos } from "../atributos";
import { dividirParaBaixo, sortearDado, type FormulaDto as Formula } from "../comum";
import { CriterioRolagemEnum, type SubtipoDanoEnum, type TipoDanoEnum } from "../enums";
import { lerTeste, montarRolagemTeste, type TesteLidoDto as TesteLido } from "../testes";
import { DADOS_MAXIMOS } from "./expressao.dados";
import type { LeitorExpressao, Passo, Valor } from "./leitor-expressao";

// Quem dá o resultado de um dado: o `sortearDado` no jogo, uma lista pronta nos testes.
export type SorteioDado = (faces: number) => number;

// Um teste a rolar.
export interface EntradaTeste {
    // Dados do teste, que podem ser 0 ou menos.
    readonly dados: number;

    readonly valorFixo: number;

    // Margem de crítico. 1 é só o 20.
    readonly margemCritico?: number;
}

// Um teste rolado, com o que é preciso para mexer nele depois.
export interface TesteRolado extends EntradaTeste, TesteLido {
    readonly rolados: readonly number[];
    readonly criterio: CriterioRolagemEnum;
}

// Um dano ou uma cura a rolar.
export interface EntradaFormula {
    readonly formula: Formula;

    // Crítico: os dados saem no máximo, sem rolar.
    readonly maximizar?: boolean;
}

export interface DadoRolado {
    readonly faces: number;
    readonly valor: number;

    // Já foi trocado por um novo resultado.
    readonly rerolado?: boolean;
}

// Um dano ou uma cura que já saiu.
export interface FormulaRolada {
    readonly dados: readonly DadoRolado[];
    readonly fixo: number;
    readonly total: number;
    readonly maximizada?: boolean;
}

// Uma expressão a rolar.
export interface EntradaExpressao {
    readonly expressao: LeitorExpressao;

    // Atributos já com as lesões Mortais.
    readonly atributos: Atributos;

    readonly nivel: number;

    // Crítico: os dados saem no máximo, sem rolar. Um teste entre chaves rola do mesmo jeito.
    readonly maximizar?: boolean;
}

// O que saiu de um passo da expressão.
export interface PassoRolado {
    readonly valor: number;

    // Em "rolar" e "testar": todos os dados que saíram e os que contaram.
    readonly rolados?: readonly number[];
    readonly validos?: readonly number[];

    // Em "testar": se foi crítico. O +2 já está no valor.
    readonly critico?: boolean;
}

export interface ParteRolada {
    readonly valor: number;
    readonly tipo?: TipoDanoEnum;
    readonly subtipo?: SubtipoDanoEnum;
}

// Uma expressão que já saiu. Os passos estão na mesma ordem dos passos do leitor.
export interface ExpressaoRolada {
    readonly passos: readonly PassoRolado[];
    readonly partes: readonly ParteRolada[];
    readonly total: number;
}

// Rola os dados: um teste, um dano, uma cura ou uma expressão. Também troca dados que já saíram.
//
// Livro: "Testes", "Crítico" e as habilidades Segunda Chance, Mimado e Memória Perfeita.
export class RoladorDados {
    constructor(private readonly sortear: SorteioDado = sortearDado) {}

    /** Resultado do teste = dado que vale + valor fixo, e + 2 no crítico. */
    rolarTeste(teste: EntradaTeste): TesteRolado {
        const { quantidade, criterio } = montarRolagemTeste(teste.dados);

        return this.montarTeste(teste, criterio, this.sortearVarios(quantidade, 20));
    }

    /** Memória Perfeita: nada é rolado, e o valor guardado é o dado do teste. */
    usarDadoGuardado(teste: EntradaTeste, valor: number): TesteRolado {
        return this.montarTeste(teste, CriterioRolagemEnum.MAIOR, [valor]);
    }

    /** Segunda Chance: rola mais 1D20. Quando vale o pior dado, em vez disso o descarta. */
    usarSegundaChance(teste: TesteRolado): TesteRolado {
        const { criterio, rolados } = teste;

        if (criterio === CriterioRolagemEnum.MAIOR) {
            return this.montarTeste(teste, criterio, [...rolados, this.sortear(20)]);
        }

        const pior = rolados.indexOf(Math.min(...rolados));
        const restantes = rolados.filter((_, indice) => indice !== pior);

        return this.montarTeste(teste, criterio, restantes);
    }

    /** Mimado: rola de novo um dado do teste, e o novo vale. */
    rerolarDadoTeste(teste: TesteRolado, indice: number): TesteRolado {
        const rolados = [...teste.rolados];

        if (indice in rolados) rolados[indice] = this.sortear(20);

        return this.montarTeste(teste, teste.criterio, rolados);
    }

    /** Rola um dano ou uma cura. No crítico, os dados saem no máximo, e o valor fixo não muda. */
    rolarFormula({ formula, maximizar }: EntradaFormula): FormulaRolada {
        const dados = formula.dados.flatMap(({ quantidade, faces }) =>
            this.sortearVarios(quantidade, faces, maximizar).map((valor) => ({ faces, valor })));

        return this.montarFormula(dados, formula.fixo, maximizar);
    }

    /** Rola de novo um dado do dano ou da cura, e o novo vale. */
    rerolarDadoFormula(rolada: FormulaRolada, indice: number): FormulaRolada {
        const dados: DadoRolado[] = [...rolada.dados];

        if (indice in dados) {
            const { faces } = dados[indice];

            dados[indice] = { faces, valor: this.sortear(faces), rerolado: true };
        }

        return this.montarFormula(dados, rolada.fixo, rolada.maximizada);
    }

    /** Junta duas rolagens numa conta só, como o dano furtivo no dano da arma. */
    juntarRoladas(primeira: FormulaRolada, segunda: FormulaRolada): FormulaRolada {
        const dados = [...primeira.dados, ...segunda.dados];

        return this.montarFormula(dados, primeira.fixo + segunda.fixo, primeira.maximizada);
    }

    /** Rola uma expressão já lida. Sai um resultado para cada repetição. */
    rolarExpressao(entrada: EntradaExpressao): readonly ExpressaoRolada[] {
        const { repeticoes } = entrada.expressao;

        return Array.from({ length: repeticoes }, () => this.seguirPassos(entrada));
    }

    /** Faz os passos do leitor, na ordem, e soma as partes. */
    private seguirPassos(entrada: EntradaExpressao): ExpressaoRolada {
        const { expressao } = entrada;
        const passos: PassoRolado[] = [];

        // Um valor é um número escrito ou o que saiu de um passo já feito.
        const ler = (valor: Valor): number =>
            ("numero" in valor ? valor.numero : passos[valor.passo - 1].valor);

        for (const passo of expressao.passos) {
            passos.push(this.fazerPasso(passo, passo.usa.map(ler), entrada));
        }

        const partes = expressao.partes.map((parte) => ({ ...parte, valor: ler(parte.valor) }));
        const total = partes.reduce((soma, { valor }) => soma + valor, 0);

        return { passos, partes, total };
    }

    /** Faz um passo. Os valores já vêm na ordem em que a conta os usa. */
    private fazerPasso(
        passo: Passo, [primeiro, segundo]: readonly number[], entrada: EntradaExpressao,
    ): PassoRolado {
        switch (passo.acao) {
            case "consultar":
                return { valor: this.consultarFicha(passo, entrada) };
            case "converter":
                return { valor: converterAtributoEmDados(primeiro) };
            case "rolar":
                return this.rolarPasso(passo, primeiro, entrada.maximizar);
            case "testar":
                return this.testarPasso(passo, primeiro);
            case "somar":
                return { valor: primeiro + segundo };
            case "subtrair":
                return { valor: primeiro - segundo };
            case "multiplicar":
                return { valor: primeiro * segundo };
            case "dividir":
                // O leitor só vê o 0 escrito. Este pode ter vindo da ficha.
                if (segundo === 0) throw new Error("Não dá para dividir por 0.");

                return { valor: dividirParaBaixo(primeiro, segundo) };
        }
    }

    /** Busca na ficha o atributo ou o Nível que o passo pede. */
    private consultarFicha({ fonte }: Passo, { atributos, nivel }: EntradaExpressao): number {
        return fonte === undefined || fonte === "NIVEL" ? nivel : atributos[fonte];
    }

    /** Rola os dados de um passo e soma os que ficam. */
    private rolarPasso(
        { faces = 0, explode, manter }: Passo, quantidade: number, maximizar?: boolean,
    ): PassoRolado {
        this.conferirQuantidade(quantidade);

        const rolados = this.sortearVarios(quantidade, faces, maximizar);

        // No crítico nada é rolado, e por isso nada explode.
        if (explode && !maximizar) this.explodirDados(rolados, faces);

        const validos = manter ? this.escolherDados(rolados, manter) : rolados;

        return { valor: validos.reduce((soma, dado) => soma + dado, 0), rolados, validos };
    }

    /** Rola o teste de um passo. O valor fixo fica para os passos seguintes. */
    private testarPasso({ margem }: Passo, dados: number): PassoRolado {
        this.conferirQuantidade(montarRolagemTeste(dados).quantidade);

        const teste = this.rolarTeste({ dados, valorFixo: 0, margemCritico: margem });
        const { critico, dado, rolados, total } = teste;

        return { valor: total, rolados, validos: [dado], critico };
    }

    /** Põe na lista mais um dado para cada um que saiu no máximo, e os novos também contam. */
    private explodirDados(rolados: number[], faces: number): void {
        for (let indice = 0; indice < rolados.length; indice += 1) {
            if (rolados.length >= DADOS_MAXIMOS) return;
            if (rolados[indice] === faces) rolados.push(this.sortear(faces));
        }
    }

    /** Separa os maiores ou os menores dados. */
    private escolherDados(
        rolados: readonly number[], { quantos, quais }: NonNullable<Passo["manter"]>,
    ): readonly number[] {
        const crescente = [...rolados].sort((primeiro, segundo) => primeiro - segundo);
        const ordenados = quais === "maiores" ? crescente.reverse() : crescente;

        return ordenados.slice(0, quantos);
    }

    /** Recusa uma expressão que pede dados demais. */
    private conferirQuantidade(quantidade: number): void {
        if (quantidade > DADOS_MAXIMOS) {
            throw new Error(`Dá para rolar até ${DADOS_MAXIMOS} dados de uma vez.`);
        }
    }

    /** Rola vários dados iguais. De 0 para baixo, nenhum. */
    private sortearVarios(quantidade: number, faces: number, maximizar?: boolean): number[] {
        const length = Math.max(0, quantidade);

        return Array.from({ length }, () => (maximizar ? faces : this.sortear(faces)));
    }

    /** Lê os dados do teste e junta tudo no resultado. */
    private montarTeste(
        teste: EntradaTeste, criterio: CriterioRolagemEnum, rolados: readonly number[],
    ): TesteRolado {
        const { dados, valorFixo, margemCritico } = teste;
        const lido = lerTeste({ rolados, criterio, valorFixo, margemCritico });

        return { dados, valorFixo, margemCritico, rolados, criterio, ...lido };
    }

    /** Total = dados + valor fixo. Um dano ou uma cura não fica abaixo de 0. */
    private montarFormula(
        dados: readonly DadoRolado[], fixo: number, maximizada?: boolean,
    ): FormulaRolada {
        const soma = dados.reduce((total, { valor }) => total + valor, fixo);

        return { dados, fixo, total: Math.max(0, soma), ...(maximizada && { maximizada }) };
    }
}
