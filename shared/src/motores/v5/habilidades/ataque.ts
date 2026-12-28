import { NOME_ATRIBUTO } from "../atributos";
import {
    criarParcelaDados, criarParcelaDadosPerdidos, criarParcelaFixa, dividirParaBaixo, subirDegraus,
    type ParcelaDto, type ParcelaFormulaDto,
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

/**
 * O dado atual, o da base, o alcance e o atributo do ataque, venha ele de uma arma, de um explosivo
 * ou do soco.
 */
function montarBase(dto: EfeitosAtaqueCalcularDto) {
    const { ataque, avulso, explosivo, atributos } = dto;
    if (avulso) return { ...avulso, facesBase: avulso.faces };
    if (explosivo) {
        const faces = explosivo.dano?.base.faces;
        return { faces, facesBase: faces, corpoACorpo: false, atributo: explosivo.teste.atributo };
    }
    if (!ataque) {
        const [dado] = calcularDanoCorpo(calcularPontuacaoCorporal(atributos)).dados;
        return {
            faces: dado && subirDegraus(dado.faces, dto.degrausSoco ?? 0), facesBase: dado?.faces,
            corpoACorpo: true, atributo: AtributoEnum.LUTA,
        };
    }
    const { base, referencia, atributoTeste } = montarPerfilArma(ataque);
    return {
        faces: obterDadoAtual(ataque)?.faces,
        facesBase: base.quantidade > 0 ? base.faces : undefined,
        corpoACorpo: referencia === CategoriaItemEnum.CORPO_A_CORPO && !ataque.arremesso,
        atributo: atributoTeste,
    };
}

/**
 * O que as habilidades, a Maestria e a situação mudam num ataque. As habilidades entram depois das
 * modificações: o dado que elas somam é o atual da arma, nunca o da base. Flanqueando e Frágil
 * somam o da base. Arremessar um explosivo também é atacar.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Usando Habilidades", a descrição de cada uma, "Maestrias",
 * "Ação Padrão", "Defesa e Dano" e "Energia Negativa".
 */
export function calcularEfeitosAtaque(dto: EfeitosAtaqueCalcularDto): EfeitosAtaqueDto {
    const { atributos, maestria } = dto;
    const { faces, facesBase, corpoACorpo, atributo: atributoDaArma } = montarBase(dto);
    let atributoTeste = atributoDaArma;
    for (const { habilidade } of dto.usadas) {
        const troca = TROCA_ATRIBUTO[habilidade];
        if (troca?.noLugarDe.includes(atributoDaArma)) atributoTeste = troca.novo;
    }
    /** Um benefício não vira penalidade com o atributo negativo. */
    const de = (atributo: AtributoEnum): number => Math.max(0, atributos[atributo]);
    const valorAtributo = de(atributoTeste);

    const dadosTeste: ParcelaDto[] = [];
    const valorTeste: ParcelaDto[] = [];
    const parcelasDano: ParcelaFormulaDto[] = [];
    const resistenciaIgnorada: ParcelaDto[] = [];
    let margemCritico = 1;
    const sempreNaMira = maestria === MaestriaEnum.OLHO_FIXO && !corpoACorpo;
    const temQueimaRoupa = dto.conhecidas.includes(HabilidadeEnum.QUEIMA_ROUPA);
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
            case HabilidadeEnum.PLANEJAMENTO_TATICO:
                if (uso.escolha === "VALOR") valorTeste.push({ origem, valor: 3 });
                else dadosTeste.push({ origem, valor: 1 });
                break;
            case HabilidadeEnum.ESFORCO_EXTRA:
                valorTeste.push({ origem, valor: uso.pontos ?? 0 });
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
                if (dto.naMira || sempreNaMira) margemCritico++;
                break;
            case HabilidadeEnum.FORCA_BRUTA:
                if (!corpoACorpo) break;
                parcelasDano.push(criarParcelaFixa(origem, de(AtributoEnum.FORCA) * 2));
                break;
            case HabilidadeEnum.PISTOLEIRO:
                if (corpoACorpo) break;
                parcelasDano.push(criarParcelaFixa(origem, de(AtributoEnum.DESTREZA) * 2));
                break;
            case HabilidadeEnum.GOLPE_ESMAGADOR:
                resistenciaIgnorada.push({ origem, valor: valorAtributo * 3 });
                break;
            default:
        }
    }
    /** Só ao disparar: arremessar o escudo ou outra arma não conta (autor, 28/12/2026). */
    const dispara = (dto.ataque || dto.avulso) && !dto.ataque?.arremesso && !corpoACorpo;
    if (dto.adjacente && dispara && temQueimaRoupa) {
        somarDados("Queima-Roupa", 1);
    }
    if (maestria === MaestriaEnum.PESO_DO_CORPO && corpoACorpo) {
        const corpo = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));
        parcelasDano.push({ origem: "Peso do Corpo", ...corpo });
    }
    if (maestria === MaestriaEnum.TIRO_LIMPO && !corpoACorpo) {
        resistenciaIgnorada.push({ origem: "Tiro Limpo", valor: de(AtributoEnum.PONTARIA) });
    }
    if (dto.intelectoPontoFraco !== undefined) {
        const valor = Math.max(0, dividirParaBaixo(dto.intelectoPontoFraco, 2));
        parcelasDano.push(criarParcelaFixa("Ponto Fraco", valor));
    }
    if (facesBase && dto.flanqueando && corpoACorpo) {
        parcelasDano.push(criarParcelaDados("Flanqueando", 1, facesBase));
    }
    if (facesBase && dto.alvoFragil) {
        parcelasDano.push(criarParcelaDados("Alvo Frágil", 1, facesBase));
    }
    if (faces && dto.bracosPesados) {
        parcelasDano.push(criarParcelaDadosPerdidos("Braços Pesados", dto.bracosPesados, faces));
    }
    return {
        atributoTeste, dadosTeste, valorTeste, margemCritico, parcelasDano, resistenciaIgnorada,
    };
}
