import {
    ATRIBUTOS, CalculadorAtributos, calcularPontosAtributo, CUSTO_MAESTRIA, PONTOS_LIVRES_CRIACAO,
    type Atributos, type PontosHerdadosDto as PontosHerdados,
} from "../atributos";
import {
    calcularBonusMonetario, calcularDinheiroInicial, calcularNivelNovoAgente,
    calcularPrestigioNovoAgente, obterPatentePorPrestigio,
} from "../carreira";
import {
    aceitaBonusAtributo, LeitorClasse, somarPontoAtributo, type OpcoesBonus,
} from "../classes";
import { montarContaLivre, montarRegistro, type ContaDto as Conta } from "../comum";
import {
    ComecoAgenteEnum, SituacaoNovoAgenteEnum, type AtributoEnum, type PatenteEnum,
} from "../enums";
import type { AgenteFormacaoDto as FormacaoGuardada } from "../gravacao";
import { lerFormacao } from "../preparador";

// Um colega do esquadrão, ou o que o Mestre disse de quem entra.
export interface MembroEsquadrao {
    readonly nivel: number;
    readonly prestigio: number;
}

// O que se decide ao criar um agente. Não vai para a ficha, que só guarda o resultado.
export interface Criacao {
    readonly formacao: FormacaoGuardada;
    readonly comeco: ComecoAgenteEnum;

    // Os membros ativos, sem quem está saindo.
    readonly esquadrao: readonly MembroEsquadrao[];

    readonly situacao: SituacaoNovoAgenteEnum;

    // O Nível e o Prestígio ditos pelo Mestre.
    readonly escolhido: MembroEsquadrao;

    readonly pontosHerdados: PontosHerdados;

    // O que o antecessor deixou em dinheiro.
    readonly dinheiroHerdado: number;

    // O atributo de cada ponto do arquétipo. `null` enquanto o jogador não escolhe.
    readonly bonus: readonly (AtributoEnum | null)[];

    // Pontos livres em cada atributo. −1 é o ponto base passado para outro.
    readonly pontosLivres: Atributos;

    // Pontos que os Níveis deram a cada atributo.
    readonly pontosNiveis: Atributos;

    // A soma dos 4D4. `null` antes de rolar.
    readonly dadosDinheiro: number | null;
}

// Quantos pontos já saíram e quantos há.
export interface PontosGastos {
    readonly usados: number;
    readonly total: number;
}

// Tudo que a criação decide sozinha.
export interface CriacaoCalculada {
    readonly nivel: number;
    readonly prestigio: number;
    readonly patente: PatenteEnum;

    // Sucessor de um Experimento contido.
    readonly amaldicoado: boolean;

    // Os pontos do arquétipo já escolhidos.
    readonly bonus: readonly AtributoEnum[];

    readonly atributosCriacao: Atributos;

    // Os da criação com os pontos dos Níveis.
    readonly atributos: Atributos;

    readonly pontosLivres: PontosGastos;
    readonly pontosNiveis: PontosGastos;

    // Os que valem: quem começa do zero não tem.
    readonly pontosHerdados: PontosHerdados;

    // Tudo com que o agente começa, antes de gastar.
    readonly dinheiro: Conta;
}

// O ponto que todo atributo já tem.
const PONTO_BASE = 1;

export const SEM_HERANCA: PontosHerdados = { treinamento: 0, instrutor: 0 };

// Calcula o que a criação dá ao agente: Nível, Prestígio, Patente, atributos e dinheiro.
//
// Livro: "Atributos", "Dinheiro e Equipamento Inicial" e "Iniciando um Novo Agente".
export class CalculadorCriacao {
    // Quem começa do zero não olha o esquadrão nem herda nada.
    private readonly doZero: boolean;

    constructor(private readonly criacao: Criacao) {
        this.doZero = criacao.comeco === ComecoAgenteEnum.ZERO;
    }

    /** A Maestria gasta 2 dos pontos dos Níveis. */
    calcular(temMaestria = false): CriacaoCalculada {
        const { pontosHerdados, pontosLivres, pontosNiveis, situacao } = this.criacao;
        const { nivel, prestigio } = this.calcularComeco();

        const bonus = this.listarBonus();
        const atributosCriacao = bonus.reduce(somarPontoAtributo, this.montarAtributosSemBonus());

        const herdados = this.doZero ? SEM_HERANCA : pontosHerdados;
        const custoMaestria = temMaestria ? CUSTO_MAESTRIA : 0;

        return {
            nivel,
            prestigio,
            patente: obterPatentePorPrestigio(prestigio).patente,
            amaldicoado: !this.doZero && situacao === SituacaoNovoAgenteEnum.CONTENCAO,

            bonus,
            atributosCriacao,
            atributos: montarRegistro(ATRIBUTOS, (atributo) =>
                atributosCriacao[atributo] + pontosNiveis[atributo]),

            pontosHerdados: herdados,
            pontosLivres: {
                usados: contarPontos(pontosLivres),
                total: PONTOS_LIVRES_CRIACAO + herdados.treinamento + herdados.instrutor,
            },
            pontosNiveis: {
                usados: contarPontos(pontosNiveis) + custoMaestria,
                total: calcularPontosAtributo(nivel),
            },

            dinheiro: this.calcularDinheiro(nivel, prestigio),
        };
    }

    /** Atributo na criação = 1 + pontos livres, antes dos pontos bônus. */
    montarAtributosSemBonus(): Atributos {
        const { pontosLivres } = this.criacao;

        return montarRegistro(ATRIBUTOS, (atributo) => PONTO_BASE + pontosLivres[atributo]);
    }

    /** O Nível e o Prestígio que o Mestre, o Nível 0 ou o esquadrão dão a quem entra. */
    private calcularComeco(): MembroEsquadrao {
        const { comeco, escolhido, esquadrao, formacao, situacao } = this.criacao;

        if (comeco === ComecoAgenteEnum.ESCOLHIDO) return escolhido;

        const membros = this.doZero ? [] : esquadrao;

        return {
            nivel: calcularNivelNovoAgente(membros.map(({ nivel }) => nivel)),
            prestigio: calcularPrestigioNovoAgente({
                prestigios: membros.map(({ prestigio }) => prestigio),
                situacao: this.doZero ? SituacaoNovoAgenteEnum.MORTE_OU_INICIO : situacao,
                ehExperimento: new LeitorClasse(lerFormacao(formacao)).ehExperimento(),
            }),
        };
    }

    /**
     * Os pontos bônus já decididos. O fixo do arquétipo vem dado, e o de escolha vale enquanto
     * puder ir para onde o jogador pôs. O fixo que passaria do limite também pode mudar de atributo.
     */
    private listarBonus(): readonly AtributoEnum[] {
        const pontos = this.listarPontosBonus();

        return pontos.flatMap((opcoes, indice) => {
            const escolhido = this.criacao.bonus[indice];

            const atributos = this.montarAtributosSemPonto(pontos, indice);
            const cabe = escolhido && aceitaBonusAtributo({ opcoes, escolhido, atributos });

            return (cabe ? escolhido : obterFixo(opcoes)) ?? [];
        });
    }

    private listarPontosBonus(): OpcoesBonus {
        return new LeitorClasse(lerFormacao(this.criacao.formacao)).listarPontosBonus();
    }

    /** Os atributos com todos os pontos bônus, menos um deles. */
    private montarAtributosSemPonto(pontos: OpcoesBonus, tirado: number): Atributos {
        const outros = pontos.flatMap((opcoes, indice) => {
            if (indice === tirado) return [];

            return this.criacao.bonus[indice] ?? obterFixo(opcoes) ?? [];
        });

        return outros.reduce(somarPontoAtributo, this.montarAtributosSemBonus());
    }

    /** Dinheiro = Dinheiro Inicial + Bônus Monetário + o que o antecessor deixou. */
    private calcularDinheiro(nivel: number, prestigio: number): Conta {
        const { dadosDinheiro, dinheiroHerdado } = this.criacao;

        const inicial = dadosDinheiro === null ? 0 : calcularDinheiroInicial([dadosDinheiro]);

        const parcelas = [
            { origem: "Dinheiro Inicial", valor: inicial },
            { origem: "Bônus Monetário", valor: calcularBonusMonetario({ nivel, prestigio }) },
            { origem: "Deixado pelo antecessor", valor: this.doZero ? 0 : dinheiroHerdado },
        ];

        return montarContaLivre(parcelas.filter(({ valor }) => valor !== 0));
    }
}

/** O ponto com um atributo só já vem dado. */
function obterFixo(opcoes: readonly AtributoEnum[]): AtributoEnum | null {
    return opcoes.length === 1 ? opcoes[0] : null;
}

function contarPontos(pontos: Atributos): number {
    return new CalculadorAtributos({ pontos, lesoes: [] }).contarPontosUsados();
}
