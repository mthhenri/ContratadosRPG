import { ATRIBUTOS_MENTAIS } from "../atributos";
import type { ParcelaDto } from "../comum";
import { AtributoEnum, HabilidadeEnum } from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import type {
    ContextoAtaqueDto, EfeitosTesteCalcularDto, EfeitosTesteDto,
} from "./habilidades.dtos";

const H = HabilidadeEnum;
const { DESTREZA, INTELECTO, LUTA, PONTARIA, SENTIDOS, SOCIAL } = AtributoEnum;

/** O que cada habilidade soma num teste que não é de ataque. */
const SOMA_NO_TESTE: Readonly<Partial<Record<HabilidadeEnum, {
    readonly dados: number;
    /** O valor fixo, em quem deixa escolher entre ele e o dado. */
    readonly valor?: number;
}>>> = {
    [H.ACESSO_PRIVILEGIADO]: { dados: 1 },
    [H.ANALISE_TATICA]: { dados: 1 },
    [H.CAMUFLAGEM_RAPIDA]: { dados: 1, valor: 2 },
    [H.ECLETICO]: { dados: 1 },
    [H.ENGENHOSIDADE]: { dados: 1 },
    [H.INVESTIGADOR_NATO]: { dados: 1 },
    [H.PLANEJAMENTO_TATICO]: { dados: 1, valor: 3 },
    /** Anula os −2 dados de quem tenta voltar ao furtivo. */
    [H.SOMBRA]: { dados: 2 },
    [H.TOM_CERTO]: { dados: 1 },
};

/** Os atributos em que a habilidade entra; quem não está aqui entra em qualquer um. */
const SO_NESTES: Readonly<Partial<Record<HabilidadeEnum, readonly AtributoEnum[]>>> = {
    [H.ACESSO_PRIVILEGIADO]: [SOCIAL],
    [H.CAMUFLAGEM_RAPIDA]: [DESTREZA],
    [H.ECLETICO]: ATRIBUTOS_MENTAIS,
    [H.MENTE_AFIADA]: [INTELECTO, SENTIDOS],
    [H.SOMBRA]: [DESTREZA],
    [H.TOM_CERTO]: [SOCIAL],
};

/** Se a habilidade entra antes de um teste deste atributo que não seja de ataque. */
export function cabeNoTeste(habilidade: HabilidadeEnum, atributo: AtributoEnum): boolean {
    const conhecida = habilidade === H.MENTE_AFIADA || habilidade === H.ESFORCO_EXTRA
        || SOMA_NO_TESTE[habilidade] !== undefined;
    return conhecida && (SO_NESTES[habilidade]?.includes(atributo) ?? true);
}

/** Se a habilidade serve neste ataque, antes ou depois do teste. */
export function cabeNoAtaque(habilidade: HabilidadeEnum, contexto: ContextoAtaqueDto): boolean {
    const { akimbo, armaDeFogo, atributo, corpoACorpo, critico, furtivo } = contexto;
    switch (habilidade) {
        case H.ESTILO_LIVRE:
        case H.FISICA_APLICADA:
            return atributo === LUTA || atributo === PONTARIA;
        case H.JOGO_DE_CORPO: return atributo === LUTA;
        case H.RICOCHETE: return armaDeFogo;
        case H.FINTAR:
        case H.FORCA_BRUTA:
        case H.ARREMESSO_BRUTAL:
        case H.REGENERACAO:
        case H.MUSCULATURA_DE_IMPACTO:
            return corpoACorpo;
        case H.PISTOLEIRO: return !corpoACorpo;
        case H.EMENDAR: return critico;
        case H.COMBATER_COM_DUAS_ARMAS: return critico && akimbo;
        case H.PREDADOR_INVISIVEL: return furtivo;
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

/**
 * O que as habilidades usadas mudam num teste que não é de ataque.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usando Habilidades" e a descrição de cada uma.
 */
export function calcularEfeitosTeste(
    { atributo, usadas }: EfeitosTesteCalcularDto,
): EfeitosTesteDto {
    const dados: ParcelaDto[] = [];
    const valor: ParcelaDto[] = [];
    let atributoTeste = atributo;
    for (const { escolha, habilidade, pontos = 0 } of usadas) {
        const { nome: origem } = HABILIDADES[habilidade];
        const soma = SOMA_NO_TESTE[habilidade];
        if (habilidade === H.ESFORCO_EXTRA) valor.push({ origem, valor: pontos });
        else if (habilidade === H.MENTE_AFIADA) {
            if (atributo === SENTIDOS) atributoTeste = INTELECTO;
            else dados.push({ origem, valor: 1 });
        } else if (soma?.valor !== undefined && escolha === "VALOR") {
            valor.push({ origem, valor: soma.valor });
        } else if (soma) dados.push({ origem, valor: soma.dados });
    }
    return { atributo: atributoTeste, dados, valor };
}
