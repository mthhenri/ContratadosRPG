import type { ParcelaDto as Parcela } from "../comum";
import { AtributoEnum, HabilidadeEnum } from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import { SO_NESTES_ATRIBUTOS, SOMAS_TESTE } from "./teste.dados";
import type { UsoHabilidade } from "./usos";

const H = HabilidadeEnum;
const { INTELECTO, LUTA, PONTARIA, SENTIDOS } = AtributoEnum;

// O que decide se uma habilidade serve num ataque.
export interface ContextoAtaque {
    // O atributo da arma, antes de qualquer troca.
    readonly atributo: AtributoEnum;
    readonly corpoACorpo: boolean;
    readonly armaDeFogo: boolean;
    readonly akimbo: boolean;
    readonly furtivo: boolean;
    readonly critico: boolean;
}

// Um teste que não é de ataque, com as habilidades usadas nele.
export interface EntradaEfeitosTeste {
    readonly atributo: AtributoEnum;
    readonly usadas: readonly UsoHabilidade[];
}

// O que as habilidades mudam num teste que não é de ataque.
export interface EfeitosTeste {
    // O atributo que o teste usa, já com a troca.
    readonly atributo: AtributoEnum;
    readonly dados: readonly Parcela[];
    readonly valor: readonly Parcela[];
}

// Em que teste cada habilidade entra e o que ela muda. O que ela muda num ataque está em
// `CalculadorEfeitosAtaque`.
//
// Livro: "Usando Habilidades" e a descrição de cada uma.

/** Se a habilidade entra antes de um teste deste atributo que não seja de ataque. */
export function cabeNoTeste(habilidade: HabilidadeEnum, atributo: AtributoEnum): boolean {
    // A Mente Afiada e o Esforço Extra têm conta própria e não estão na tabela.
    const entraEmTeste = habilidade in SOMAS_TESTE
        || habilidade === H.MENTE_AFIADA || habilidade === H.ESFORCO_EXTRA;

    const atributos = SO_NESTES_ATRIBUTOS[habilidade];

    return entraEmTeste && (!atributos || atributos.includes(atributo));
}

/** Se a habilidade serve neste ataque, antes ou depois do teste. */
export function cabeNoAtaque(habilidade: HabilidadeEnum, contexto: ContextoAtaque): boolean {
    const { akimbo, armaDeFogo, atributo, corpoACorpo, critico, furtivo } = contexto;

    switch (habilidade) {
        // As que trocam o atributo do ataque.
        case H.ESTILO_LIVRE:
        case H.FISICA_APLICADA:
            return atributo === LUTA || atributo === PONTARIA;
        case H.JOGO_DE_CORPO: return atributo === LUTA;

        // As que pedem um tipo de ataque.
        case H.RICOCHETE: return armaDeFogo;
        case H.PISTOLEIRO: return !corpoACorpo;
        case H.FINTAR:
        case H.FORCA_BRUTA:
        case H.ARREMESSO_BRUTAL:
        case H.REGENERACAO:
        case H.MUSCULATURA_DE_IMPACTO:
            return corpoACorpo;

        // As que pedem um resultado ou uma situação.
        case H.EMENDAR: return critico;
        case H.COMBATER_COM_DUAS_ARMAS: return critico && akimbo;
        case H.PREDADOR_INVISIVEL: return furtivo;

        // As que servem em qualquer ataque.
        case H.ABRIR_CABECAS:
        case H.ATAQUE_CALCULADO:
        case H.ESFORCO_EXTRA:
        case H.GOLPE_CERTEIRO:
        case H.GOLPE_CRITICO:
        case H.GOLPE_ESMAGADOR:
        case H.MIMADO:
        case H.NA_BASE_DO_ODIO:
        case H.RUPTURA:
        case H.TREINAMENTO_AVANCADO:
            return true;

        default: return false;
    }
}

/** O que as habilidades usadas mudam num teste que não é de ataque. */
export function calcularEfeitosTeste({ atributo, usadas }: EntradaEfeitosTeste): EfeitosTeste {
    const dados: Parcela[] = [];
    const valor: Parcela[] = [];

    let atributoTeste = atributo;

    for (const { escolha, habilidade, pontos = 0 } of usadas) {
        const { nome: origem } = HABILIDADES[habilidade];
        const soma = SOMAS_TESTE[habilidade];

        if (habilidade === H.ESFORCO_EXTRA) {
            valor.push({ origem, valor: pontos });
        } else if (habilidade === H.MENTE_AFIADA && atributo === SENTIDOS) {
            // Num teste de Sentidos, ela troca o atributo; num de Intelecto, dá um dado.
            atributoTeste = INTELECTO;
        } else if (habilidade === H.MENTE_AFIADA) {
            dados.push({ origem, valor: 1 });
        } else if (soma?.valor !== undefined && escolha === "VALOR") {
            valor.push({ origem, valor: soma.valor });
        } else if (soma) {
            dados.push({ origem, valor: soma.dados });
        }
    }

    return { atributo: atributoTeste, dados, valor };
}
