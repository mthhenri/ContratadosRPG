import { NOME_ATRIBUTO, type Atributos } from "../atributos";
import {
    criarParcelaDados, criarParcelaDadosPerdidos, criarParcelaFixa, dividirParaBaixo, subirDegraus,
    type ParcelaDto as Parcela, type ParcelaFormulaDto as ParcelaFormula,
} from "../comum";
import {
    calcularDanoCorpo, calcularPontuacaoCorporal, montarPerfilArma, obterDadoAtual,
    type AtaqueMontarDto as AtaqueArma, type ExplosivoCalculadoDto as ExplosivoCalculado,
} from "../dano";
import { AtributoEnum, CategoriaItemEnum, HabilidadeEnum, MaestriaEnum } from "../enums";
import { DADOS_DANO, TROCAS_ATRIBUTO } from "./ataque.dados";
import { HABILIDADES } from "./habilidades.dados";
import type { UsoHabilidade } from "./usos";

// O que as habilidades precisam saber de um ataque que não é de um item do livro.
export interface AtaqueAvulso {
    // Faces do dado que as habilidades somam; ausente em quem só tem valor fixo.
    readonly faces?: number;
    readonly corpoACorpo: boolean;
    readonly atributo: AtributoEnum;
}

// O ataque, quem o faz e a situação dos dois. Sem arma, explosivo nem avulso, é o soco.
export interface EntradaEfeitosAtaque {
    readonly ataque?: AtaqueArma;

    // Explosivo arremessado ou disparado, no lugar de uma arma.
    readonly explosivo?: ExplosivoCalculado;

    // Item inventado na mesa, no lugar de uma arma.
    readonly avulso?: AtaqueAvulso;

    // Degraus que o dado do soco sobe (Adrenalina). O da arma vai em `ataque`.
    readonly degrausSoco?: number;

    readonly atributos: Atributos;

    // Habilidades que o agente tem, para as passivas.
    readonly conhecidas: readonly HabilidadeEnum[];
    readonly usadas: readonly UsoHabilidade[];
    readonly maestria?: MaestriaEnum;

    // Alvo adjacente (Queima-Roupa).
    readonly adjacente?: boolean;

    // Alvo na mira (Treinamento Avançado).
    readonly naMira?: boolean;

    // Quem ataca está Flanqueando o alvo.
    readonly flanqueando?: boolean;

    // O alvo está Frágil.
    readonly alvoFragil?: boolean;

    // Quantas penalidades Braços Pesados a Energia negativa deu.
    readonly bracosPesados?: number;

    // Intelecto do mestre em Ponto Fraco que marcou o alvo.
    readonly intelectoPontoFraco?: number;
}

// O que as habilidades e a situação mudam num ataque.
export interface EfeitosAtaque {
    readonly atributoTeste: AtributoEnum;
    readonly dadosTeste: readonly Parcela[];
    readonly valorTeste: readonly Parcela[];

    // Margem de crítico; 1 é só o 20.
    readonly margemCritico: number;

    // Entram no dano do ataque, depois das modificações da arma.
    readonly parcelasDano: readonly ParcelaFormula[];
    readonly resistenciaIgnorada: readonly Parcela[];
}

// O golpe antes das habilidades.
interface GolpeBase {
    // O dado atual da arma. É o que as habilidades somam.
    readonly faces?: number;

    // O dado da base, sem os degraus que ele subiu. É o que Flanqueando e Frágil somam.
    readonly facesBase?: number;
    readonly corpoACorpo: boolean;
    readonly atributo: AtributoEnum;
}

// Calcula o que as habilidades usadas, a Maestria e a situação mudam num ataque. Arremessar um
// explosivo também é atacar.
//
// Livro: "Usando Habilidades", a descrição de cada uma, "Maestrias", "Ação Padrão", "Defesa e Dano"
// e "Energia Negativa".
export class CalculadorEfeitosAtaque {
    private readonly golpe: GolpeBase;

    // O atributo do teste, já com a troca que uma habilidade faz.
    private readonly atributoTeste: AtributoEnum;

    constructor(private readonly entrada: EntradaEfeitosAtaque) {
        this.golpe = this.montarGolpe();
        this.atributoTeste = this.trocarAtributo();
    }

    /** Junta tudo o que muda no ataque. */
    calcular(): EfeitosAtaque {
        return {
            atributoTeste: this.atributoTeste,
            dadosTeste: this.listarDadosTeste(),
            valorTeste: this.listarValorTeste(),
            margemCritico: this.calcularMargemCritico(),
            parcelasDano: [
                ...this.listarDanoHabilidades(),
                ...this.listarDanoPassivas(),
                ...this.listarDanoSituacao(),
            ],
            resistenciaIgnorada: this.listarResistenciaIgnorada(),
        };
    }

    /** O dado, o alcance e o atributo do golpe, venha ele de onde vier. */
    private montarGolpe(): GolpeBase {
        const { ataque, avulso, explosivo } = this.entrada;

        if (avulso) return { ...avulso, facesBase: avulso.faces };

        if (explosivo) {
            const faces = explosivo.dano?.base.faces;
            const { atributo } = explosivo.teste;

            return { faces, facesBase: faces, corpoACorpo: false, atributo };
        }

        return ataque ? this.montarGolpeArma(ataque) : this.montarSoco();
    }

    private montarGolpeArma(ataque: AtaqueArma): GolpeBase {
        const { base, referencia, atributoTeste } = montarPerfilArma(ataque);
        const ehCorpoACorpo = referencia === CategoriaItemEnum.CORPO_A_CORPO;

        return {
            faces: obterDadoAtual(ataque)?.faces,
            facesBase: base.quantidade > 0 ? base.faces : undefined,
            corpoACorpo: ehCorpoACorpo && !ataque.arremesso,
            atributo: atributoTeste,
        };
    }

    /** Com a Pontuação Corporal baixa, o Corpo não tem dado, e nada se soma a ele. */
    private montarSoco(): GolpeBase {
        const { atributos, degrausSoco = 0 } = this.entrada;
        const [dado] = calcularDanoCorpo(calcularPontuacaoCorporal(atributos)).dados;

        return {
            faces: dado && subirDegraus(dado.faces, degrausSoco),
            facesBase: dado?.faces,
            corpoACorpo: true,
            atributo: AtributoEnum.LUTA,
        };
    }

    /** A última habilidade usada que troca o atributo da arma é a que vale. */
    private trocarAtributo(): AtributoEnum {
        const { atributo } = this.golpe;

        const trocas = this.entrada.usadas
            .map(({ habilidade }) => TROCAS_ATRIBUTO[habilidade])
            .filter((troca) => troca?.noLugarDe.includes(atributo));

        return trocas.at(-1)?.novo ?? atributo;
    }

    /** Dados a mais ou a menos no teste. */
    private listarDadosTeste(): readonly Parcela[] {
        return this.listarPorUso(({ habilidade, escolha }) => {
            switch (habilidade) {
                case HabilidadeEnum.MARCAR_ALVO: return 1;
                case HabilidadeEnum.RICOCHETE: return -1;

                // O dado de teste ou o de dano.
                case HabilidadeEnum.ANALISE_TATICA: return escolha === "VALOR" ? 1 : null;

                // O dado ou +3.
                case HabilidadeEnum.PLANEJAMENTO_TATICO: return escolha === "VALOR" ? null : 1;

                default: return null;
            }
        });
    }

    /** O que soma no resultado do teste, depois da rolagem. */
    private listarValorTeste(): readonly Parcela[] {
        return this.listarPorUso(({ habilidade, escolha, pontos = 0 }) => {
            switch (habilidade) {
                case HabilidadeEnum.ESFORCO_EXTRA: return pontos;

                // Soma o próprio atributo do teste, inclusive o trocado.
                case HabilidadeEnum.ATAQUE_CALCULADO: return this.obterValor(this.atributoTeste);

                // O dado de dano ou +2.
                case HabilidadeEnum.NA_BASE_DO_ODIO: return escolha === "VALOR" ? 2 : null;
                case HabilidadeEnum.PLANEJAMENTO_TATICO: return escolha === "VALOR" ? 3 : null;

                default: return null;
            }
        });
    }

    /** Margem = 1 + 1 por habilidade que a aumenta. */
    private calcularMargemCritico(): number {
        const { maestria, naMira, usadas } = this.entrada;

        // O Olho Fixo deixa o alvo sempre na mira de quem ataca à distância.
        const sempreNaMira = maestria === MaestriaEnum.OLHO_FIXO && !this.golpe.corpoACorpo;

        const aumentam = usadas.filter(({ habilidade }) =>
            habilidade === HabilidadeEnum.GOLPE_CRITICO
            || (habilidade === HabilidadeEnum.TREINAMENTO_AVANCADO && (naMira || sempreNaMira)));

        return 1 + aumentam.length;
    }

    /** O dano das habilidades usadas, na ordem em que foram usadas. */
    private listarDanoHabilidades(): readonly ParcelaFormula[] {
        const { corpoACorpo } = this.golpe;

        return this.entrada.usadas.flatMap((uso) => {
            const { habilidade } = uso;
            const { nome } = HABILIDADES[habilidade];

            // O dobro da Força, só no corpo a corpo.
            if (habilidade === HabilidadeEnum.FORCA_BRUTA) {
                const valor = this.obterValor(AtributoEnum.FORCA) * 2;

                return corpoACorpo ? [criarParcelaFixa(nome, valor)] : [];
            }

            // O dobro da Destreza, só à distância.
            if (habilidade === HabilidadeEnum.PISTOLEIRO) {
                const valor = this.obterValor(AtributoEnum.DESTREZA) * 2;

                return corpoACorpo ? [] : [criarParcelaFixa(nome, valor)];
            }

            return this.somarDados(nome, contarDadosDano(uso));
        });
    }

    /** O dano da Queima-Roupa e das Maestrias, que o jogador não precisa usar. */
    private listarDanoPassivas(): readonly ParcelaFormula[] {
        const {
            adjacente, ataque, atributos, avulso, conhecidas, intelectoPontoFraco, maestria,
        } = this.entrada;
        const { corpoACorpo } = this.golpe;
        const parcelas: ParcelaFormula[] = [];

        // Só ao disparar: arremessar o escudo ou outra arma não conta (autor, 28/12/2026).
        const dispara = (ataque || avulso) && !ataque?.arremesso && !corpoACorpo;

        if (dispara && adjacente && conhecidas.includes(HabilidadeEnum.QUEIMA_ROUPA)) {
            parcelas.push(...this.somarDados("Queima-Roupa", 1));
        }

        if (maestria === MaestriaEnum.PESO_DO_CORPO && corpoACorpo) {
            const corpo = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));

            parcelas.push({ origem: "Peso do Corpo", ...corpo });
        }

        // Quem marcou o alvo pode ser um aliado: vale o Intelecto dele.
        if (intelectoPontoFraco !== undefined) {
            const valor = Math.max(0, dividirParaBaixo(intelectoPontoFraco, 2));

            parcelas.push(criarParcelaFixa("Ponto Fraco", valor));
        }

        return parcelas;
    }

    /** Flanqueando e Frágil somam um dado da base; Braços Pesados tira dados atuais. */
    private listarDanoSituacao(): readonly ParcelaFormula[] {
        const { alvoFragil, bracosPesados, flanqueando } = this.entrada;
        const { corpoACorpo, faces, facesBase } = this.golpe;
        const parcelas: ParcelaFormula[] = [];

        if (facesBase && flanqueando && corpoACorpo) {
            parcelas.push(criarParcelaDados("Flanqueando", 1, facesBase));
        }

        if (facesBase && alvoFragil) {
            parcelas.push(criarParcelaDados("Alvo Frágil", 1, facesBase));
        }

        if (faces && bracosPesados) {
            parcelas.push(criarParcelaDadosPerdidos("Braços Pesados", bracosPesados, faces));
        }

        return parcelas;
    }

    /** O Golpe Esmagador ignora o triplo do atributo do teste; o Tiro Limpo, a Pontaria. */
    private listarResistenciaIgnorada(): readonly Parcela[] {
        const parcelas = this.listarPorUso(({ habilidade }) =>
            (habilidade === HabilidadeEnum.GOLPE_ESMAGADOR
                ? this.obterValor(this.atributoTeste) * 3 : null));

        const temTiroLimpo = this.entrada.maestria === MaestriaEnum.TIRO_LIMPO;

        if (!temTiroLimpo || this.golpe.corpoACorpo) return parcelas;

        const valor = this.obterValor(AtributoEnum.PONTARIA);

        return [...parcelas, { origem: "Tiro Limpo", valor }];
    }

    /** Uma parcela por habilidade usada, com o nome dela. Fica fora a que não tem valor. */
    private listarPorUso(calcular: (uso: UsoHabilidade) => number | null): readonly Parcela[] {
        return this.entrada.usadas.flatMap((uso) => {
            const valor = calcular(uso);

            return valor === null ? [] : [{ origem: this.nomearUso(uso), valor }];
        });
    }

    /** O nome da habilidade. O Ataque Calculado diz também qual atributo somou. */
    private nomearUso({ habilidade }: UsoHabilidade): string {
        const { nome } = HABILIDADES[habilidade];

        return habilidade === HabilidadeEnum.ATAQUE_CALCULADO
            ? `${nome} (${NOME_ATRIBUTO[this.atributoTeste]})` : nome;
    }

    /** Dados iguais ao atual do golpe. Um golpe sem dado não ganha nenhum. */
    private somarDados(origem: string, quantidade: number): readonly ParcelaFormula[] {
        const { faces } = this.golpe;

        return faces && quantidade > 0 ? [criarParcelaDados(origem, quantidade, faces)] : [];
    }

    /** O valor de um atributo. Um benefício não vira penalidade com ele negativo: o mínimo é 0. */
    private obterValor(atributo: AtributoEnum): number {
        return Math.max(0, this.entrada.atributos[atributo]);
    }
}

/** Quantos dados de dano um uso soma. Na Fúria, um por ponto gasto. */
function contarDadosDano({ habilidade, escolha, pontos = 0 }: UsoHabilidade): number {
    if (habilidade === HabilidadeEnum.MUSCULATURA_DE_IMPACTO) return pontos;

    const soma = DADOS_DANO[habilidade];

    if (!soma || (soma === "ESCOLHA" && escolha === "VALOR")) return 0;

    return 1;
}
