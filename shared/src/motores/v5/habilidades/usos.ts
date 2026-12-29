import { HabilidadeEnum, MomentoHabilidadeEnum } from "../enums";
import { HABILIDADES } from "./habilidades.dados";

const H = HabilidadeEnum;

// Uma habilidade usada num teste ou num ataque.
//
// Os campos usam /** */ porque a documentação da API copia o texto deles.
export interface UsoHabilidade {
    readonly habilidade: HabilidadeEnum;

    /** Nas que dão um dado ou um valor fixo, a escolha. */
    readonly escolha?: "DADO" | "VALOR";

    /** Pontos de Fúria gastos em dano, ou o bônus comprado com Vida no Esforço Extra. */
    readonly pontos?: number;
}

// Um uso, com o que o agente já gastou até ele.
export interface EntradaUso {
    // Ausente na habilidade de Personalidade e na inventada na mesa.
    readonly habilidade?: HabilidadeEnum;
    readonly custo: number;

    // Quantas vezes ela já saiu neste turno e nesta cena.
    readonly uso?: { readonly turno: number; readonly cena: number };

    readonly gastoTurno: number;
    readonly limiteGasto: number;

    // Personalidade: gasta Energia e não conta no limite.
    readonly foraDoLimite?: boolean;
}

// O que um uso passa do que o livro deixa.
export interface AvisosUso {
    readonly repetidaNoTurno: boolean;
    readonly repetidaNaCena: boolean;

    // Quanto o turno passa do limite com este gasto.
    readonly excesso: number;
}

// Quantas vezes cada habilidade pode ser usada. Livro: "Usando Habilidades", "Energia e Limites de
// Energia" e a descrição de cada uma.

// As que o texto limita por cena.
const UMA_POR_CENA: readonly HabilidadeEnum[] = [
    H.SACUDIR, H.NAO_VOU_CAIR, H.MODIFICACAO_IMPROVISADA, H.INTERVENCAO, H.ANALISE_TATICA,
    H.EXTRAIR_POTENCIAL, H.FORMACAO_TATICA, H.INABALAVEL, H.RESISTIR_A_DOR,
];

// As que o texto deixa usar mais de uma vez no turno.
const SEM_LIMITE_NO_TURNO: readonly HabilidadeEnum[] = [H.MIMADO, H.MUSCULATURA_DE_IMPACTO];

// As passivas em que o jogador gasta alguma coisa na hora: Fúria e Vida.
const PASSIVAS_COM_USO: readonly HabilidadeEnum[] = [H.MUSCULATURA_DE_IMPACTO, H.ESFORCO_EXTRA];

export function ehUmaPorCena(habilidade: HabilidadeEnum): boolean {
    return UMA_POR_CENA.includes(habilidade);
}

/** Passiva não se usa: ela já está nas contas. */
export function podeUsarHabilidade(habilidade: HabilidadeEnum): boolean {
    const ehPassiva = HABILIDADES[habilidade].momento === MomentoHabilidadeEnum.PASSIVA;

    return !ehPassiva || PASSIVAS_COM_USO.includes(habilidade);
}

/** O que um uso passa do que o livro deixa. Só avisa: quem decide é a mesa. */
export function avaliarUso(entrada: EntradaUso): AvisosUso {
    const { custo, foraDoLimite, gastoTurno, habilidade, limiteGasto, uso } = entrada;

    const repeteNoTurno = habilidade !== undefined && SEM_LIMITE_NO_TURNO.includes(habilidade);
    const soUmaNaCena = habilidade !== undefined && ehUmaPorCena(habilidade);

    const contaNoLimite = !foraDoLimite && custo !== 0;
    const excesso = contaNoLimite ? Math.max(0, gastoTurno + custo - limiteGasto) : 0;

    return {
        repetidaNoTurno: Boolean(uso?.turno) && !repeteNoTurno,
        repetidaNaCena: Boolean(uso?.cena) && soUmaNaCena,
        excesso,
    };
}
