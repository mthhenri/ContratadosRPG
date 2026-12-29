import { NOME_ATRIBUTO, TETO_ATRIBUTO } from "../atributos";
import {
    criarParcelaDados, criarParcelaFixa, montarContaLivre, somarFormulas, subirDegraus,
    type ContaDto as Conta, type DadoDto as Dado, type ParcelaDto as Parcela,
    type ParcelaFormulaDto as ParcelaFormula,
} from "../comum";
import {
    ARMAS, contarVezes, ITENS, listarModificacoes, NOME_MODIFICACAO, type Modificacoes,
} from "../equipamento";
import {
    CategoriaItemEnum, CondicaoEnum, ItemEnum, ModificacaoEnum, type AlcanceEnum,
    type AtributoEnum,
} from "../enums";
import { deslocarAlcance } from "../testes";
import { listarCondicoesGolpe, type CondicaoAtaque } from "./condicoes";
import { calcularDanoCorpo, calcularPontuacaoCorporal } from "./corpo";
import { calcularMetadeMaximo, obterTrocaTipo, type DanoAtaque } from "./golpe";
import { LeitorArma, type AtaqueArma, type PerfilArma } from "./leitor-arma";

const M = ModificacaoEnum;

// O que o item muda no teste de ataque.
export interface TesteItem {
    readonly atributo: AtributoEnum;
    readonly dados: readonly Parcela[];
    readonly valor: readonly Parcela[];
}

// As DTs de quem causa as condições.
export interface DtsCondicoes {
    readonly intelecto: number;

    // Dilacerar: a DT de Força no Sangramento corpo a corpo, no lugar da de Intelecto.
    readonly forcaSangramento?: number;
}

// Calcula um ataque com um item: o dano, o teste, o alcance e as condições. As habilidades e os
// Fragmentos de quem ataca entram por fora.
//
// Livro: "Modificações", "Troca de Tipo", "Corpo a Corpo", "Armas de Fogo", "Munições" e "Alcance
// da Arma".
export class CalculadorAtaque {
    readonly perfil: PerfilArma;

    // As da munição, que o Sobrecarregar da arma não alcança.
    private readonly modificacoesMunicao: Modificacoes;

    constructor(private readonly ataque: AtaqueArma) {
        this.perfil = new LeitorArma(ataque).montarPerfil();
        this.modificacoesMunicao = ataque.municao?.modificacoes ?? {};
    }

    /** O dado que a arma rola agora. Vazio no Acessório de quem não tem dado no Corpo. */
    obterDadoAtual(): Dado | null {
        const { base } = this.perfil;

        return base.quantidade > 0 ? this.trocarDado(base) : null;
    }

    /** Dano = item + modificações + munição + atributo, até 6 + o que vem de fora. */
    calcularDano(extras: readonly ParcelaFormula[] = []): DanoAtaque {
        const { base, modificacoes, tipo } = this.perfil;
        const troca = obterTrocaTipo(modificacoes);

        const formula = somarFormulas([
            ...this.listarDanoItem(),
            ...this.listarDanoModificacoes(),
            ...this.listarDanoMunicao(),
            ...this.listarDanoAtributo(),
            ...extras,
        ]);

        return { formula, tipo: troca?.inteira ? troca.tipo : tipo, troca, base };
    }

    /** O atributo do teste, os dados a mais e o valor fixo que as modificações dão. */
    calcularTeste(): TesteItem {
        const { atributoTeste, modificacoes } = this.perfil;
        const { arma } = this.ataque;

        // +1 dado, e não por empilhamento: as duas só têm um.
        const dados = [M.BALANCEADA, M.MIRA_LASER]
            .filter((modificacao) => modificacoes[modificacao])
            .map((modificacao) => ({
                origem: NOME_MODIFICACAO[modificacao], valor: contarVezes(arma, modificacao),
            }));

        // +2 por empilhamento.
        const valor = [M.EMPUNHADURA_SOFISTICADA, M.MIRA_DOT]
            .filter((modificacao) => modificacoes[modificacao])
            .map((modificacao) => ({
                origem: NOME_MODIFICACAO[modificacao], valor: 2 * this.contar(modificacao),
            }));

        return { atributo: atributoTeste, dados, valor };
    }

    /** Até onde a arma ataca sem penalidade. A modificação Alcance sobe um nível. */
    calcularAlcance(): AlcanceEnum {
        const { alcance, modificacoes } = this.perfil;
        const niveis = modificacoes.ALCANCE ? contarVezes(this.ataque.arma, M.ALCANCE) : 0;

        return deslocarAlcance(alcance, niveis);
    }

    /** Resistência ignorada = metade do máximo da base por empilhamento + o que vem de fora. */
    calcularResistenciaIgnorada(extras: readonly Parcela[] = []): Conta {
        const metade = calcularMetadeMaximo(this.perfil.base);

        const doItem = [
            { modificacao: M.LACERANTE, empilhamentos: this.contar(M.LACERANTE) },
            { modificacao: M.PERFURANTE, empilhamentos: this.contarMunicao(M.PERFURANTE) },
        ];

        const parcelas = doItem
            .filter(({ empilhamentos }) => empilhamentos > 0)
            .map(({ modificacao, empilhamentos }) =>
                ({ origem: NOME_MODIFICACAO[modificacao], valor: empilhamentos * metade }));

        return montarContaLivre([...parcelas, ...extras]);
    }

    /** As condições que o golpe aplica: de fábrica, da arma e da munição. */
    listarCondicoes({ intelecto, forcaSangramento }: DtsCondicoes): readonly CondicaoAtaque[] {
        const { arma } = this.ataque;
        const { base, modificacoes, referencia } = this.perfil;
        const ehCorpoACorpo = referencia === CategoriaItemEnum.CORPO_A_CORPO;

        const daArma = listarModificacoes(modificacoes).map(([modificacao, empilhamentos]) =>
            ({ modificacao, empilhamentos, vezes: contarVezes(arma, modificacao) }));

        const daMunicao = listarModificacoes(this.modificacoesMunicao)
            .map(([modificacao, empilhamentos]) => ({ modificacao, empilhamentos, vezes: 1 }));

        return listarCondicoesGolpe({
            base,
            fabrica: ARMAS[arma.item]?.condicao,
            modificacoes: [...daArma, ...daMunicao],
            obterDt: (condicao) => {
                const usaForca = ehCorpoACorpo && condicao === CondicaoEnum.SANGRAMENTO;

                return usaForca ? forcaSangramento ?? intelecto : intelecto;
            },
        });
    }

    /** O dado da arma ou, no Acessório, 1D3 (1D4 com as duas mãos) mais o Corpo. */
    private listarDanoItem(): readonly ParcelaFormula[] {
        const { arma: { duasMaos, item }, atributos } = this.ataque;
        const { nome } = ITENS[item];

        if (item !== ItemEnum.ACESSORIO_DE_COMBATE) {
            const { quantidade, faces } = this.trocarDado(this.perfil.base);

            return [criarParcelaDados(nome, quantidade, faces)];
        }

        const corpo = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));

        // As modificações do Acessório usam o dado do Corpo: é ele que muda com a Pesada e a Veloz.
        const dadosCorpo = corpo.dados
            .map((dado) => this.trocarDado(dado))
            .filter(({ quantidade }) => quantidade > 0);

        return [
            criarParcelaDados(nome, 1, duasMaos ? 4 : 3),
            { origem: "Corpo", dados: dadosCorpo, fixo: corpo.fixo },
        ];
    }

    /** Calibre e Reforçada: um dado da base cada. Letal: metade do máximo da base. */
    private listarDanoModificacoes(): readonly ParcelaFormula[] {
        const { base } = this.perfil;
        const parcelas: ParcelaFormula[] = [];

        for (const modificacao of [M.CALIBRE, M.REFORCADA]) {
            const empilhamentos = this.contar(modificacao);

            // No Acessório de quem não tem dado no Corpo, um dado a mais não soma nada.
            if (empilhamentos > 0 && base.quantidade > 0) {
                const nome = NOME_MODIFICACAO[modificacao];

                parcelas.push(criarParcelaDados(nome, empilhamentos, base.faces));
            }
        }

        const letais = this.contar(M.LETAL);

        if (letais > 0) {
            const valor = letais * calcularMetadeMaximo(base);

            parcelas.push(criarParcelaFixa(NOME_MODIFICACAO.LETAL, valor));
        }

        return parcelas;
    }

    /** Pólvora Densa: metade do máximo da base por empilhamento. Instável: o máximo. */
    private listarDanoMunicao(): readonly ParcelaFormula[] {
        const { base } = this.perfil;
        const densas = this.contarMunicao(M.POLVORA_DENSA);
        const instaveis = this.contarMunicao(M.INSTAVEL);
        const parcelas: ParcelaFormula[] = [];

        if (densas > 0) {
            const valor = densas * calcularMetadeMaximo(base);

            parcelas.push(criarParcelaFixa(NOME_MODIFICACAO.POLVORA_DENSA, valor));
        }

        if (instaveis > 0) {
            const valor = instaveis * base.quantidade * base.faces;

            parcelas.push(criarParcelaFixa(NOME_MODIFICACAO.INSTAVEL, valor));
        }

        return parcelas;
    }

    /** O atributo entra inteiro, até 6, e também quando é negativo. */
    private listarDanoAtributo(): readonly ParcelaFormula[] {
        const { atributoDano } = this.perfil;

        if (!atributoDano) return [];

        const valor = Math.min(TETO_ATRIBUTO, this.ataque.atributos[atributoDano]);

        return [criarParcelaFixa(NOME_ATRIBUTO[atributoDano], valor)];
    }

    /** O dado depois das modificações e dos degraus de fora. A base continua a mesma. */
    private trocarDado(dado: Dado): Dado {
        const { degraus = 0 } = this.ataque;
        const { quantidade, faces } = this.modificarDado(dado);

        return { quantidade, faces: subirDegraus(faces, degraus) };
    }

    /** Potência e Pesada: um degrau com 2, dois com 3. Veloz: um a menos, que o 2º devolve. */
    private modificarDado({ quantidade, faces }: Dado): Dado {
        const { modificacoes } = this.perfil;
        const subida = modificacoes.POTENCIA ? M.POTENCIA : M.PESADA;
        const empilhamentos = modificacoes[subida] ?? 0;

        if (empilhamentos > 0) {
            // A compra já ocupa 2 empilhamentos.
            const degraus = (empilhamentos - 1) * contarVezes(this.ataque.arma, subida);

            return { quantidade, faces: subirDegraus(faces, degraus) };
        }

        if (modificacoes.VELOZ !== 1) return { quantidade, faces };

        // O D3 não tem degrau abaixo: a arma perde um dado.
        if (faces === 3) return { quantidade: quantidade - 1, faces };

        return { quantidade, faces: subirDegraus(faces, -1) };
    }

    /** Os empilhamentos de uma modificação da arma, em dobro na sobrecarregada. */
    private contar(modificacao: ModificacaoEnum): number {
        const empilhamentos = this.perfil.modificacoes[modificacao] ?? 0;

        return empilhamentos * contarVezes(this.ataque.arma, modificacao);
    }

    private contarMunicao(modificacao: ModificacaoEnum): number {
        return this.modificacoesMunicao[modificacao] ?? 0;
    }
}
