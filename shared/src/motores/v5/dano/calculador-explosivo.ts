import {
    criarParcelaDados, criarParcelaFixa, somarFormulas,
    type ParcelaFormulaDto as ParcelaFormula,
} from "../comum";
import {
    contarVezes, EXPLOSIVOS, ITENS, listarModificacoes, listarModificacoesVigentes,
    NOME_MODIFICACAO, type ExplosivoLoja, type ItemAgente,
} from "../equipamento";
import { AtributoEnum, ModificacaoEnum, type AlcanceEnum } from "../enums";
import { deslocarAlcance, obterBonusDtEmpilhamento } from "../testes";
import type { TesteItem } from "./calculador-ataque";
import { listarCondicoesGolpe, type CondicaoAtaque } from "./condicoes";
import { DETONACAO } from "./dano.dados";
import { calcularMetadeMaximo, obterTrocaTipo, type DanoAtaque } from "./golpe";

const M = ModificacaoEnum;

// Um explosivo pronto para o arremesso.
export interface ExplosivoCalculado {
    // Vazio na Fumaça.
    readonly dano: DanoAtaque | null;

    readonly teste: TesteItem;

    // Vazio no Míssil: o livro não informa o alcance da Bazuca.
    readonly alcance: AlcanceEnum | null;

    // Metros da explosão.
    readonly raio: number;

    // Dados a menos no teste de quem reage.
    readonly dadosReacaoAlvo: number;

    // Turnos da área que continua. 0 em quem não deixa área.
    readonly turnosArea: number;

    // Metros até onde o Posicionável é detonado. Vazio sem ele.
    readonly metrosDetonacao: number | null;

    // O que o Posicionável soma na DT para ser percebido. Vazio sem ele.
    readonly bonusDtPerceber: number | null;
}

// Calcula um explosivo arremessado, ou o Míssil que a Bazuca dispara: o dano, o teste, o alcance e
// a área. Quem reage com sucesso sofre metade do dano e nenhuma condição.
//
// Livro: "Explosivos" e "Exóticos" (Bazuca).
export class CalculadorExplosivo {
    private readonly definicao: ExplosivoLoja;

    // O lançador é a Bazuca. Só o Míssil usa um.
    constructor(private readonly explosivo: ItemAgente, private readonly lancador?: ItemAgente) {
        const { item } = explosivo;
        const definicao = EXPLOSIVOS[item];

        if (!definicao) throw new RangeError(`${ITENS[item].nome} não é um explosivo.`);

        this.definicao = definicao;
    }

    /** Junta tudo o que o explosivo faz. */
    calcular(extras: readonly ParcelaFormula[] = []): ExplosivoCalculado {
        const { dadosReacaoAlvo = 0, raio } = this.definicao;

        return {
            dano: this.calcularDano(extras),
            teste: this.calcularTeste(),
            alcance: this.calcularAlcance(),
            raio: raio + this.contar(M.ESTABILIZADA),
            dadosReacaoAlvo: dadosReacaoAlvo - this.contar(M.ADESIVA),
            turnosArea: this.calcularTurnosArea(),
            ...this.calcularPosicionavel(),
        };
    }

    /** As condições que o explosivo aplica a quem falha no teste. */
    listarCondicoes(dtIntelecto: number): readonly CondicaoAtaque[] {
        const { base, condicao } = this.definicao;

        const modificacoes = listarModificacoes(this.explosivo.modificacoes)
            .map(([modificacao, empilhamentos]) => ({
                modificacao, empilhamentos, vezes: contarVezes(this.explosivo, modificacao),
            }));

        return listarCondicoesGolpe({
            base, fabrica: condicao, modificacoes, obterDt: () => dtIntelecto,
        });
    }

    /** Dano = base + 1 dado por Potente + metade do máximo por Detonante + o que vem de fora. */
    private calcularDano(extras: readonly ParcelaFormula[]): DanoAtaque | null {
        const { base, tipo } = this.definicao;

        if (!base) return null;

        const { item, modificacoes } = this.explosivo;
        const potentes = this.contar(M.POTENTE);
        const detonantes = this.contar(M.DETONANTE);
        const parcelas = [criarParcelaDados(ITENS[item].nome, base.quantidade, base.faces)];

        if (potentes > 0) {
            parcelas.push(criarParcelaDados(NOME_MODIFICACAO.POTENTE, potentes, base.faces));
        }

        if (detonantes > 0) {
            const valor = detonantes * calcularMetadeMaximo(base);

            parcelas.push(criarParcelaFixa(NOME_MODIFICACAO.DETONANTE, valor));
        }

        const troca = obterTrocaTipo(modificacoes);

        return {
            formula: somarFormulas([...parcelas, ...extras]),
            tipo: troca?.inteira ? troca.tipo : tipo,
            troca,
            base,
        };
    }

    /** Pontaria, com as miras da Bazuca e +2 por empilhamento extra da Aerodinâmica. */
    private calcularTeste(): TesteItem {
        const dados = [
            { origem: NOME_MODIFICACAO.MIRA_LASER, valor: this.contarLancador(M.MIRA_LASER) },
        ];

        const valor = [
            { origem: NOME_MODIFICACAO.MIRA_DOT, valor: 2 * this.contarLancador(M.MIRA_DOT) },
            { origem: NOME_MODIFICACAO.AERODINAMICA, valor: 2 * this.contarExtras(M.AERODINAMICA) },
        ];

        return {
            atributo: AtributoEnum.PONTARIA,
            dados: dados.filter((parcela) => parcela.valor > 0),
            valor: valor.filter((parcela) => parcela.valor > 0),
        };
    }

    /** A Aerodinâmica sobe um nível, com qualquer empilhamento. O Alcance da Bazuca também soma. */
    private calcularAlcance(): AlcanceEnum | null {
        const { alcance } = this.definicao;

        if (!alcance) return null;

        const daAerodinamica = this.explosivo.modificacoes.AERODINAMICA
            ? contarVezes(this.explosivo, M.AERODINAMICA) : 0;

        return deslocarAlcance(alcance, daAerodinamica + this.contarLancador(M.ALCANCE));
    }

    /** Turnos da área + 1 por Persistente, só em quem deixa uma área. */
    private calcularTurnosArea(): number {
        const { turnosArea } = this.definicao;

        return turnosArea ? turnosArea + this.contar(M.PERSISTENTE) : 0;
    }

    /** Detonação = 30 m + 5 por empilhamento extra. A DT para perceber sobe 0, 2 ou 5. */
    private calcularPosicionavel(): Pick<
        ExplosivoCalculado, "metrosDetonacao" | "bonusDtPerceber"
    > {
        const empilhamentos = this.explosivo.modificacoes.POSICIONAVEL ?? 0;

        if (empilhamentos === 0) return { metrosDetonacao: null, bonusDtPerceber: null };

        const { inicial, porEmpilhamento } = DETONACAO;
        const vezes = contarVezes(this.explosivo, M.POSICIONAVEL);

        return {
            metrosDetonacao: inicial + porEmpilhamento * this.contarExtras(M.POSICIONAVEL),
            bonusDtPerceber: obterBonusDtEmpilhamento(empilhamentos) * vezes,
        };
    }

    /** Os empilhamentos de uma modificação do explosivo, em dobro na sobrecarregada. */
    private contar(modificacao: ModificacaoEnum): number {
        const empilhamentos = this.explosivo.modificacoes[modificacao] ?? 0;

        return empilhamentos * contarVezes(this.explosivo, modificacao);
    }

    /** Os empilhamentos depois do primeiro, em dobro na sobrecarregada. */
    private contarExtras(modificacao: ModificacaoEnum): number {
        const empilhamentos = this.explosivo.modificacoes[modificacao] ?? 0;

        return Math.max(0, empilhamentos - 1) * contarVezes(this.explosivo, modificacao);
    }

    /** Os empilhamentos de uma modificação da Bazuca, em dobro na sobrecarregada. */
    private contarLancador(modificacao: ModificacaoEnum): number {
        if (!this.lancador) return 0;

        const empilhamentos = listarModificacoesVigentes(this.lancador)[modificacao] ?? 0;

        return empilhamentos * contarVezes(this.lancador, modificacao);
    }
}
