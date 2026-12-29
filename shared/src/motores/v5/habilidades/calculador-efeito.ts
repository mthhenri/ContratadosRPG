import type { Atributos } from "../atributos";
import {
    dividirParaBaixo, NUMERO_REACAO, type BonusDto as Bonus, type BonusSemOrigem,
} from "../comum";
import {
    HabilidadeEnum, MaestriaEnum, NumeroAgenteEnum, TipoDanoEnum, type AtributoEnum,
    type ReacaoEnum,
} from "../enums";
import { MAESTRIAS } from "../maestrias/maestrias.dados";
import {
    EFEITOS_DA_CENA, SOMAS_FIXAS, TURNOS_POR_ATRIBUTO, type OrigemEfeito,
} from "./efeitos.dados";
import { HABILIDADES } from "./habilidades.dados";

// Quem usou a habilidade, com os atributos já com as lesões Mortais.
export interface AutorHabilidade {
    readonly atributos: Atributos;
    readonly nivel: number;
}

// O que o Extrair Potencial dá ao aliado.
export type PotencialExtraido =
    | { readonly tipo: "TESTE"; readonly atributo: AtributoEnum }
    | { readonly tipo: "DADO_DE_DANO" | "DESLOCAMENTO" | "RESISTENCIA" | "DEFESA" | "GASTO" };

// Um efeito ligado por um tempo, na ficha de quem o recebe.
//
// Os campos usam /** */ porque a documentação da API copia o texto deles.
export interface EfeitoAtivo {
    readonly efeito: OrigemEfeito;

    /** Quem usou a habilidade, que pode ser um aliado. */
    readonly autor: AutorHabilidade;

    /** Quem recebe está Machucado (Resistir à Dor). */
    readonly machucado?: boolean;

    /** Pontos de Fúria gastos na resistência; 4 de uma vez, na Defesa. */
    readonly furia?: { readonly uso: "RESISTENCIA" | "DEFESA"; readonly pontos: number };

    /** Tipos de dano da proteção (Reforço) ou do ataque recebido (Fúria). */
    readonly tiposDano?: readonly TipoDanoEnum[];

    /** Reação escolhida (Guarda). */
    readonly reacao?: ReacaoEnum;

    /** Resultado já rolado (Recuar!). */
    readonly rolado?: number;
    readonly potencial?: PotencialExtraido;
}

// Quanto um efeito dura, em inícios de turno de quem o recebe.
export interface DuracaoEfeito {
    // `null` até o fim da cena.
    readonly turnos: number | null;

    // Turnos de Cansado quando ele acaba.
    readonly cansado: number;
}

const TURNOS_EXOESQUELETO = 3;

const {
    DADOS_TESTE, DEFESA, DESLOCAMENTO, LIMITE_GASTO, RESISTENCIA_DANO, RESISTENCIA_TIPO,
} = NumeroAgenteEnum;

// Calcula o que um efeito ligado soma na ficha de quem o recebe e quanto ele dura. Os números usam
// os atributos de quem usou a habilidade.
//
// Livro: a descrição de cada habilidade e "Maestrias".
export class CalculadorEfeito {
    constructor(private readonly ativo: EfeitoAtivo) {}

    /** O que ele soma nos números da ficha, com o nome da habilidade ou da Maestria. */
    listarBonus(): readonly Bonus[] {
        const { efeito } = this.ativo;

        const definicao = HABILIDADES[efeito as HabilidadeEnum]
            ?? MAESTRIAS[efeito as MaestriaEnum];

        const somas = SOMAS_FIXAS[efeito] ?? this.listarSomas();

        return somas.map((soma) => ({ origem: definicao.nome, ...soma }));
    }

    /**
     * Quanto ele dura. "Até o início do seu próximo turno" é 1, e o que não diz quanto dura também
     * (autor, 28/12/2026).
     */
    calcularDuracao(): DuracaoEfeito {
        const { autor, efeito } = this.ativo;

        if (EFEITOS_DA_CENA.includes(efeito)) return { turnos: null, cansado: 0 };

        if (efeito === HabilidadeEnum.EXOESQUELETO) {
            return { turnos: TURNOS_EXOESQUELETO, cansado: 1 };
        }

        const atributo = TURNOS_POR_ATRIBUTO[efeito];
        const turnos = atributo ? Math.max(1, autor.atributos[atributo]) : 1;

        return { turnos, cansado: 0 };
    }

    /** As somas que dependem de quem usou ou do que foi escolhido na hora. */
    private listarSomas(): readonly BonusSemOrigem[] {
        const { autor, efeito, machucado, reacao, rolado = 0, tiposDano = [] } = this.ativo;
        const { INTELECTO, MEDICINA, VIGOR } = autor.atributos;

        // Um benefício não vira penalidade com o atributo negativo: o mínimo é 0.
        const metadeIntelecto = Math.max(0, dividirParaBaixo(INTELECTO, 2));

        switch (efeito) {
            case HabilidadeEnum.EXOESQUELETO:
                return resistirTipos(
                    [TipoDanoEnum.FISICO, TipoDanoEnum.BALISTICO], Math.max(0, VIGOR + 2),
                );

            // O Vigor, ou o dobro dele em quem está Machucado.
            case HabilidadeEnum.RESISTIR_A_DOR: {
                const valor = Math.max(0, VIGOR * (machucado ? 2 : 1));

                return [{ numero: RESISTENCIA_DANO, valor }];
            }

            case HabilidadeEnum.REFORCO:
                return resistirTipos(tiposDano, metadeIntelecto);

            case HabilidadeEnum.INTERFERENCIA_CALCULADA:
                return [{ numero: DEFESA, valor: metadeIntelecto }];

            case HabilidadeEnum.RECUAR:
                return [{ numero: DEFESA, valor: rolado }];

            case HabilidadeEnum.GUARDA:
                return reacao ? [{ numero: NUMERO_REACAO[reacao], valor: 2 }] : [];

            case MaestriaEnum.CURATIVO_REFORCADO:
                return [{ numero: RESISTENCIA_DANO, valor: Math.max(0, MEDICINA) }];

            case HabilidadeEnum.MUSCULATURA_DE_IMPACTO:
                return this.listarFuria();

            case HabilidadeEnum.EXTRAIR_POTENCIAL:
                return this.listarPotencial();

            default: return [];
        }
    }

    /** 4 pontos de Fúria dão +2 de Defesa; na resistência, cada ponto dá +3. */
    private listarFuria(): readonly BonusSemOrigem[] {
        const { furia, tiposDano = [] } = this.ativo;

        if (furia?.uso === "DEFESA") return [{ numero: DEFESA, valor: 2 }];

        return resistirTipos(tiposDano, 3 * (furia?.pontos ?? 0));
    }

    /** O dado de dano não está aqui: ele entra no ataque, em `CalculadorEfeitosAtaque`. */
    private listarPotencial(): readonly BonusSemOrigem[] {
        const { potencial } = this.ativo;

        switch (potencial?.tipo) {
            case "TESTE": return [{ numero: DADOS_TESTE, atributo: potencial.atributo, valor: 1 }];
            case "DESLOCAMENTO": return [{ numero: DESLOCAMENTO, valor: 1 }];
            case "RESISTENCIA": return [{ numero: RESISTENCIA_DANO, valor: 2 }];
            case "DEFESA": return [{ numero: DEFESA, valor: 1 }];
            case "GASTO": return [{ numero: LIMITE_GASTO, valor: 2 }];
            default: return [];
        }
    }
}

/** A mesma resistência a cada um dos tipos de dano. */
function resistirTipos(tipos: readonly TipoDanoEnum[], valor: number): readonly BonusSemOrigem[] {
    return tipos.map((tipoDano) => ({ numero: RESISTENCIA_TIPO, tipoDano, valor }));
}
