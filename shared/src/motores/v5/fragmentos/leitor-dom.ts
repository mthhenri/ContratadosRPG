import {
    calcularMedia, dividirParaBaixo, NUMERO_REACAO, type BonusDto as Bonus, type BonusSemOrigem,
    type DadoDto as Dado,
} from "../comum";
import {
    AtributoEnum, MoldeDomEnum, NumeroAgenteEnum, TipoDanoEnum,
} from "../enums";
import type { TipoDanoCompletoDto as TipoDanoCompleto } from "../equipamento";
import type { Dom, FragmentoAgente } from "./fragmento-agente";
import {
    ALCANCE_DOM, CONTROLE_DOM, DANO_DOM, DEFESA_DOM, DEFESA_DOM_COM_REACAO, DURACAO_FENOMENO,
    SUSTENTO_VIDA, VITALIDADE_DOM, type DuracaoFenomeno,
} from "./fragmentos.dados";
import { nomearModulo } from "./modulos";

// Um Dom com a linha da tabela que ele usa.
export interface DomAtivo {
    readonly fragmento: FragmentoAgente;
    readonly dom: Dom;

    // Posição na tabela de Módulos: 0 é o VII, 6 é o I. O Zero usa os números do I.
    readonly indice: number;
    readonly desperto: boolean;
}

// Dano que um fragmento soma num ataque. O tipo é o do fragmento, e a arma não o muda.
export interface DanoFragmento {
    readonly origem: string;
    readonly dados: readonly Dado[];
    readonly tipo: TipoDanoCompleto | null;
}

// Números de um Dom que não caem num número da ficha.
export interface NumerosDom {
    // Alcance da Percepção e do Fenômeno, em metros.
    readonly metros?: number;

    // Dados a mais em Sentidos, dentro do alcance da Percepção.
    readonly dadosSentidos?: number;

    // Metros por ação no modo de mover da criatura.
    readonly metrosNoModo?: number;

    readonly duracao?: DuracaoFenomeno;

    // Usos do Fenômeno por cena.
    readonly usosPorCena?: number;

    // Vida que o Sustento recupera, uma vez por turno.
    readonly cura?: readonly Dado[];

    // O que o Controle soma na DT de personagem.
    readonly bonusDt?: number;

    // Dados a menos de quem testa contra o Dom Desperto.
    readonly dadosAlvo?: number;
}

// Nestes, o dado a mais do Desperto vale mais que um Módulo acima (autor, 28/12/2026).
const DESPERTO_VENCE_MODULO: readonly MoldeDomEnum[] = [
    MoldeDomEnum.TESTE, MoldeDomEnum.VITALIDADE,
];

const {
    DADOS_TESTE, DEFESA, DESLOCAMENTO, DT_ATRIBUTO, DT_PERSONAGEM, LIMITE_GASTO, RESISTENCIA_DANO,
    RESISTENCIA_TIPO, RESISTIR, UNIDADE_ENERGIA, VALOR_TESTE, VIDA_MAXIMA,
} = NumeroAgenteEnum;

// Lê os números de um Dom nas tabelas dos moldes. Quais Doms valem está em `CalculadorDoms`.
//
// Livro: "Dom".
export class LeitorDom {
    constructor(private readonly ativo: DomAtivo) {}

    /** O que ele soma na ficha: a coluna do Adormecido e, com ele Desperto, o que cresce. */
    listarBonus(sustentoMentalAtivo: boolean): readonly Bonus[] {
        const somas = [
            ...this.listarAdormecido(sustentoMentalAtivo),
            ...(this.ativo.desperto ? this.listarDesperto() : []),
        ];

        return somas.map((soma) => ({ origem: this.nomearOrigem(), ...soma }));
    }

    /**
     * O que ele faz fora dos números da ficha: alcance, duração, cura, DT de Controle e o modo de
     * mover da criatura, que usa um terço do deslocamento.
     */
    obterNumeros(deslocamento = 0): NumerosDom {
        const { dom, indice, desperto } = this.ativo;
        const metros = ALCANCE_DOM[indice];
        const dadosAlvo = desperto ? -1 : 0;

        switch (dom.molde) {
            case MoldeDomEnum.PERCEPCAO:
                return { metros, dadosSentidos: desperto ? 1 : 0 };

            case MoldeDomEnum.MOVIMENTO:
                return desperto ? { metrosNoModo: dividirParaBaixo(deslocamento, 3) } : {};

            case MoldeDomEnum.FENOMENO:
                return {
                    metros, duracao: DURACAO_FENOMENO[indice], usosPorCena: desperto ? 2 : 1,
                };

            case MoldeDomEnum.SUSTENTO:
                return dom.opcao === "VIDA" ? { cura: this.obterCura() } : {};

            case MoldeDomEnum.CONTROLE:
                return { bonusDt: CONTROLE_DOM[indice], dadosAlvo };

            case MoldeDomEnum.DOMINIO:
                return { dadosAlvo };

            default: return {};
        }
    }

    /** Os dados que o molde Dano soma num ataque. */
    obterDadosDano(): readonly Dado[] {
        const { indice, desperto } = this.ativo;

        return DANO_DOM[indice][desperto ? "desperto" : "adormecido"];
    }

    /** O dano dele num ataque, com o nome do fragmento e o tipo. */
    montarDano(): DanoFragmento {
        const { dom } = this.ativo;

        return {
            origem: this.nomearOrigem(),
            dados: this.obterDadosDano(),
            tipo: dom.molde === MoldeDomEnum.DANO ? dom.tipo : null,
        };
    }

    /** Molde e opção. Dois Doms com a mesma chave são iguais e não se somam. */
    obterChave(): string {
        const { dom } = this.ativo;

        switch (dom.molde) {
            case MoldeDomEnum.DANO: return `${dom.molde}:${dom.tipo?.tipo}:${dom.tipo?.subtipo}`;

            case MoldeDomEnum.PROTECAO:
            case MoldeDomEnum.SUSTENTO:
                return `${dom.molde}:${dom.opcao}`;

            case MoldeDomEnum.TESTE:
            case MoldeDomEnum.DOMINIO:
                return `${dom.molde}:${dom.atributo}`;

            default: return dom.molde;
        }
    }

    /**
     * O tamanho dele, para decidir entre dois iguais: na cura, a média dos dados; nos outros, o
     * Módulo e, no mesmo Módulo, o Desperto.
     */
    medirTamanho(): number {
        const { dom, indice, desperto } = this.ativo;

        if (dom.molde === MoldeDomEnum.SUSTENTO && dom.opcao === "VIDA") {
            return calcularMedia({ dados: this.obterCura(), fixo: 0 });
        }

        // Cada Módulo vale 2. O Desperto vale menos que isso ou, em Teste e Vitalidade, mais.
        const pesoDesperto = DESPERTO_VENCE_MODULO.includes(dom.molde) ? 3 : 1;

        return indice * 2 + (desperto ? pesoDesperto : 0);
    }

    /** O que o Dom dá sempre. Nas tabelas de +1 a +7, o valor é a posição do Módulo. */
    private listarAdormecido(sustentoMentalAtivo: boolean): readonly BonusSemOrigem[] {
        const { dom, indice } = this.ativo;
        const valor = indice + 1;

        switch (dom.molde) {
            case MoldeDomEnum.TESTE:
                return [{ numero: VALOR_TESTE, atributo: dom.atributo, valor }];

            case MoldeDomEnum.PROTECAO: {
                if (dom.opcao === "RD") return [{ numero: RESISTENCIA_DANO, valor }];

                if (dom.opcao === "MENTAL") {
                    return [{ numero: RESISTENCIA_TIPO, tipoDano: TipoDanoEnum.MENTAL, valor }];
                }

                const defesa = { numero: DEFESA, valor: DEFESA_DOM[indice] };
                const sobeReacao = dom.reacao && DEFESA_DOM_COM_REACAO.includes(indice);

                return sobeReacao
                    ? [defesa, { numero: NUMERO_REACAO[dom.reacao], valor: 1 }] : [defesa];
            }

            case MoldeDomEnum.MOVIMENTO:
                return [{ numero: DESLOCAMENTO, valor }];

            case MoldeDomEnum.SUSTENTO:
                if (dom.opcao === "ENERGIA") return [{ numero: LIMITE_GASTO, valor }];

                // O Mental só vale depois do gatilho da criatura, até o fim da cena.
                return dom.opcao === "MENTAL" && sustentoMentalAtivo
                    ? [{ numero: RESISTIR, valor }] : [];

            case MoldeDomEnum.DOMINIO:
                return dom.atributo
                    ? [{ numero: DT_ATRIBUTO, atributo: dom.atributo, valor }]
                    : [{ numero: DT_PERSONAGEM, valor }];

            case MoldeDomEnum.VITALIDADE:
                return [{ numero: VIDA_MAXIMA, valor: VITALIDADE_DOM[indice] }];

            default: return [];
        }
    }

    /** O que ele ganha a mais Desperto. */
    private listarDesperto(): readonly BonusSemOrigem[] {
        const { dom, indice } = this.ativo;

        switch (dom.molde) {
            case MoldeDomEnum.TESTE:
                return [{ numero: DADOS_TESTE, atributo: dom.atributo, valor: 1 }];

            case MoldeDomEnum.PROTECAO:
                if (dom.opcao === "RD") return [{ numero: DEFESA, valor: 1 }];
                if (dom.opcao === "MENTAL") return [{ numero: RESISTIR, valor: 1 }];

                return [{ numero: RESISTENCIA_DANO, valor: 1 }];

            case MoldeDomEnum.SUSTENTO:
                return dom.opcao === "ENERGIA"
                    ? [{ numero: UNIDADE_ENERGIA, valor: indice + 1 }] : [];

            case MoldeDomEnum.VITALIDADE:
                return [{ numero: DADOS_TESTE, atributo: AtributoEnum.VIGOR, valor: 1 }];

            default: return [];
        }
    }

    private obterCura(): readonly Dado[] {
        const { indice, desperto } = this.ativo;

        return SUSTENTO_VIDA[indice][desperto ? "desperto" : "adormecido"];
    }

    private nomearOrigem(): string {
        return `Fragmento, ${nomearModulo(this.ativo.fragmento.modulo)}`;
    }
}
