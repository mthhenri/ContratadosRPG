import { NOME_ATRIBUTO } from "../atributos";
import {
    criarParcelaDados, criarParcelaFixa, dividirParaBaixo, type ParcelaDto, type ParcelaFormulaDto,
} from "../comum";
import {
    calcularDanoCorpo, calcularPontuacaoCorporal, montarPerfilArma, obterDadoAtual,
} from "../dano";
import { AtributoEnum, CategoriaItemEnum, HabilidadeEnum, MaestriaEnum } from "../enums";
import { HABILIDADES } from "./habilidades.dados";
import type {
    EfeitosAtaqueCalcularDto, EfeitosAtaqueDto, UsoHabilidadeDto,
} from "./habilidades.dtos";

/** Habilidades que trocam o atributo do teste de ataque, e no lugar de quais. */
const TROCA_ATRIBUTO: Readonly<Partial<Record<HabilidadeEnum, {
    readonly novo: AtributoEnum;
    readonly noLugarDe: readonly AtributoEnum[];
}>>> = {
    [HabilidadeEnum.ESTILO_LIVRE]: {
        novo: AtributoEnum.DESTREZA, noLugarDe: [AtributoEnum.LUTA, AtributoEnum.PONTARIA],
    },
    [HabilidadeEnum.FISICA_APLICADA]: {
        novo: AtributoEnum.INTELECTO, noLugarDe: [AtributoEnum.LUTA, AtributoEnum.PONTARIA],
    },
    [HabilidadeEnum.JOGO_DE_CORPO]: {
        novo: AtributoEnum.VIGOR, noLugarDe: [AtributoEnum.LUTA],
    },
};

/** Quantos dados de dano a habilidade soma. */
function contarDados({ habilidade, escolha, pontos }: UsoHabilidadeDto): number {
    switch (habilidade) {
        case HabilidadeEnum.ABRIR_CABECAS:
        case HabilidadeEnum.REFORCO:
        case HabilidadeEnum.CLASSIFICACAO_DE_CAMPO:
        case HabilidadeEnum.EXTRAIR_POTENCIAL:
            return 1;
        case HabilidadeEnum.NA_BASE_DO_ODIO:
        case HabilidadeEnum.ANALISE_TATICA:
            return escolha === "VALOR" ? 0 : 1;
        case HabilidadeEnum.MUSCULATURA_DE_IMPACTO: return pontos ?? 0;
        default: return 0;
    }
}

/** O dado, o alcance e o atributo do ataque, venha ele de uma arma ou do soco. */
function montarBase({ ataque, atributos }: EfeitosAtaqueCalcularDto) {
    if (!ataque) {
        const [dado] = calcularDanoCorpo(calcularPontuacaoCorporal(atributos)).dados;
        return { faces: dado?.faces, corpoACorpo: true, atributo: AtributoEnum.LUTA };
    }
    const { referencia, atributoTeste } = montarPerfilArma(ataque);
    return {
        faces: obterDadoAtual(ataque)?.faces,
        corpoACorpo: referencia === CategoriaItemEnum.CORPO_A_CORPO && !ataque.arremesso,
        atributo: atributoTeste,
    };
}

/**
 * O que as habilidades e a Maestria mudam num ataque. As habilidades entram depois das
 * modificações: o dado que elas somam é o atual da arma, nunca o da base.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usando Habilidades", a descrição de cada uma e "Maestrias".
 */
export function calcularEfeitosAtaque(dto: EfeitosAtaqueCalcularDto): EfeitosAtaqueDto {
    const { atributos, maestria } = dto;
    const { faces, corpoACorpo, atributo: atributoDaArma } = montarBase(dto);
    let atributoTeste = atributoDaArma;
    for (const { habilidade } of dto.usadas) {
        const troca = TROCA_ATRIBUTO[habilidade];
        if (troca?.noLugarDe.includes(atributoDaArma)) atributoTeste = troca.novo;
    }
    const valorAtributo = atributos[atributoTeste];

    const dadosTeste: ParcelaDto[] = [];
    const valorTeste: ParcelaDto[] = [];
    const parcelasDano: ParcelaFormulaDto[] = [];
    const resistenciaIgnorada: ParcelaDto[] = [];
    let margemCritico = 1;
    const somarDados = (origem: string, quantidade: number): void => {
        if (!faces || quantidade <= 0) return;
        parcelasDano.push(criarParcelaDados(origem, quantidade, faces));
    };

    for (const uso of dto.usadas) {
        const { nome: origem } = HABILIDADES[uso.habilidade];
        somarDados(origem, contarDados(uso));
        switch (uso.habilidade) {
            case HabilidadeEnum.NA_BASE_DO_ODIO:
                if (uso.escolha === "VALOR") valorTeste.push({ origem, valor: 2 });
                break;
            case HabilidadeEnum.ANALISE_TATICA:
                if (uso.escolha === "VALOR") dadosTeste.push({ origem, valor: 1 });
                break;
            case HabilidadeEnum.MARCAR_ALVO:
                dadosTeste.push({ origem, valor: 1 });
                break;
            case HabilidadeEnum.RICOCHETE:
                dadosTeste.push({ origem, valor: -1 });
                break;
            case HabilidadeEnum.ATAQUE_CALCULADO:
                valorTeste.push({
                    origem: `${origem} (${NOME_ATRIBUTO[atributoTeste]})`, valor: valorAtributo,
                });
                break;
            case HabilidadeEnum.GOLPE_CRITICO:
                margemCritico++;
                break;
            case HabilidadeEnum.TREINAMENTO_AVANCADO:
                if (dto.naMira || maestria === MaestriaEnum.OLHO_FIXO) margemCritico++;
                break;
            case HabilidadeEnum.FORCA_BRUTA:
                if (corpoACorpo) parcelasDano.push(criarParcelaFixa(origem, atributos.FORCA * 2));
                break;
            case HabilidadeEnum.PISTOLEIRO:
                if (corpoACorpo) break;
                parcelasDano.push(criarParcelaFixa(origem, atributos.DESTREZA * 2));
                break;
            case HabilidadeEnum.GOLPE_ESMAGADOR:
                resistenciaIgnorada.push({ origem, valor: Math.max(0, valorAtributo * 3) });
                break;
            default:
        }
    }
    if (dto.adjacente && !corpoACorpo && dto.conhecidas.includes(HabilidadeEnum.QUEIMA_ROUPA)) {
        somarDados("Queima-Roupa", 1);
    }
    if (maestria === MaestriaEnum.PESO_DO_CORPO && corpoACorpo) {
        const corpo = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));
        parcelasDano.push({ origem: "Peso do Corpo", ...corpo });
    }
    if (maestria === MaestriaEnum.TIRO_LIMPO && !corpoACorpo) {
        resistenciaIgnorada.push({ origem: "Tiro Limpo", valor: atributos.PONTARIA });
    }
    if (dto.intelectoPontoFraco !== undefined) {
        const valor = dividirParaBaixo(dto.intelectoPontoFraco, 2);
        parcelasDano.push(criarParcelaFixa("Ponto Fraco", valor));
    }
    return {
        atributoTeste, dadosTeste, valorTeste, margemCritico, parcelasDano, resistenciaIgnorada,
    };
}
