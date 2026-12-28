import { NOME_ATRIBUTO } from "../atributos";
import {
    criarParcelaDados, criarParcelaFixa, dividirParaBaixo, montarContaLivre, somarFormulas,
    type ContaDto, type ParcelaDto,
} from "../comum";
import { calcularDanoCorpo, calcularPontuacaoCorporal } from "../dano";
import { AtributoEnum, HabilidadeEnum } from "../enums";
import { calcularDtAtributo, calcularDtPersonagem } from "../testes";
import { HABILIDADES } from "./habilidades.dados";
import type {
    CustoHabilidadeCalcularDto, NumeroHabilidadeDto, NumerosHabilidadeCalcularDto,
} from "./habilidades.dtos";

const PESO_MAXIMO_SEMPRE_PREPARADO = 3;
const { DESTREZA, INTELECTO, FORCA, SOCIAL, VIGOR, PONTARIA, VONTADE } = AtributoEnum;

/** Conta que não faz sentido abaixo de 0, como uma redução ou uma duração. */
function contar(...parcelas: readonly ParcelaDto[]): ContaDto {
    const { total } = montarContaLivre(parcelas);
    return total >= 0
        ? { total, parcelas }
        : montarContaLivre([...parcelas, { origem: "Mínimo", valor: -total }]);
}

function calcularCustoBase(dto: CustoHabilidadeCalcularDto): number {
    switch (dto.habilidade) {
        case HabilidadeEnum.SEMPRE_PREPARADO:
            return Math.ceil(dto.pesoItem ?? 0) * 2;
        case HabilidadeEnum.MEMORIA_PERFEITA:
            return dividirParaBaixo(dto.atributos.INTELECTO, 2) + 1 + (dto.rerolagens ?? 0);
        case HabilidadeEnum.CLASSIFICACAO_DE_CAMPO:
            return dto.segundoUso ? 4 : 2;
        default:
            return HABILIDADES[dto.habilidade].custo!;
    }
}

/**
 * Energia que a habilidade gasta. O Fora de Ritmo não cobra das que não gastam nada.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — a descrição de cada uma e "Energia Negativa".
 */
export function calcularCustoHabilidade(dto: CustoHabilidadeCalcularDto): number {
    const custo = calcularCustoBase(dto);
    return custo > 0 ? custo + (dto.foraDeRitmo ?? 0) : custo;
}

/** Se o Sempre Preparado alcança o item: peso até 3 e até o Intelecto, já para cima. */
export function podeSacarSemprePreparado(pesoItem: number, intelecto: number): boolean {
    const peso = Math.ceil(pesoItem);
    return peso <= PESO_MAXIMO_SEMPRE_PREPARADO && peso <= intelecto;
}

/**
 * Os números que a ficha mostra ao lado de uma habilidade. Vazio nas que não têm conta. As DTs são
 * as da ficha, com os bônus dela, como o Dom de Domínio.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Classes e Arquétipos", "Subclasse: Experimentos" e
 * "Habilidades Gerais".
 */
export function calcularNumerosHabilidade(
    dto: NumerosHabilidadeCalcularDto,
): readonly NumeroHabilidadeDto[] {
    const { atributos, nivel, bonus, ajustes } = dto;
    const de = (atributo: AtributoEnum, vezes = 1): ParcelaDto => ({
        origem: NOME_ATRIBUTO[atributo] + (vezes === 1 ? "" : ` × ${vezes}`),
        valor: atributos[atributo] * vezes,
    });
    const metadeDe = (atributo: AtributoEnum): ParcelaDto => ({
        origem: `${NOME_ATRIBUTO[atributo]} ÷ 2`, valor: dividirParaBaixo(atributos[atributo], 2),
    });
    const porNivel: ParcelaDto = { origem: "Nível", valor: nivel };
    const meioNivel: ParcelaDto = { origem: "Nível ÷ 2", valor: dividirParaBaixo(nivel, 2) };
    const fixo = (valor: number): ParcelaDto => ({ origem: "Base", valor });
    const dt = (atributo: AtributoEnum): NumeroHabilidadeDto =>
        ({ rotulo: "DT", valor: calcularDtAtributo({ atributo, atributos, nivel, bonus, ajustes }) });
    const um = (rotulo: string, ...parcelas: readonly ParcelaDto[]): NumeroHabilidadeDto =>
        ({ rotulo, valor: contar(...parcelas) });

    switch (dto.habilidade) {
        case HabilidadeEnum.COURO_GROSSO: return [um("Reduz o dano em", de(VIGOR), meioNivel)];
        case HabilidadeEnum.EVASAO: return [um("Reduz o dano em", de(DESTREZA), meioNivel)];
        case HabilidadeEnum.GOLPE_ESMAGADOR:
            return dto.atributoAtaque ? [um("Ignora de resistência", de(dto.atributoAtaque, 3))] : [];
        case HabilidadeEnum.RUPTURA:
            return dto.atributoAtaque ? [
                um("A resistência cai", de(dto.atributoAtaque)),
                um("No crítico", de(dto.atributoAtaque, 2)),
            ] : [];
        case HabilidadeEnum.VEM_PRA_CIMA:
            return [{ rotulo: "DT", valor: calcularDtPersonagem({ nivel, bonus, ajustes }) }];
        case HabilidadeEnum.GOLPE_CERTEIRO: {
            const limite = Math.max(1, dividirParaBaixo(atributos.FORCA, 2));
            return [um("Rerola dados até", { origem: "Força ÷ 2, mínimo 1", valor: limite })];
        }
        case HabilidadeEnum.FORCA_BRUTA: return [um("Soma ao dano", de(FORCA, 2))];
        case HabilidadeEnum.PISTOLEIRO: return [um("Soma ao dano", de(DESTREZA, 2))];
        case HabilidadeEnum.VIGILIA: return [um("Raio em metros", de(PONTARIA), fixo(-1))];
        case HabilidadeEnum.INTERFERENCIA_CALCULADA:
            return [um("Soma à Defesa do aliado", metadeDe(INTELECTO))];
        case HabilidadeEnum.REFORCO: return [um("Resistência na proteção", metadeDe(INTELECTO))];
        case HabilidadeEnum.INCENTIVO: return [um("Repassa até", de(SOCIAL, 2))];
        case HabilidadeEnum.AUTOPRESERVACAO: return [um("Soma à Defesa", de(VONTADE))];
        case HabilidadeEnum.ANALISE_TATICA:
        case HabilidadeEnum.EXTRAIR_POTENCIAL:
            return [um("Dura em turnos", de(INTELECTO))];
        case HabilidadeEnum.MUSCULATURA_DE_IMPACTO: return [um("Fúria máxima", de(VIGOR))];
        case HabilidadeEnum.ARREMESSO_BRUTAL: return [um("Metros", de(FORCA)), dt(FORCA)];
        case HabilidadeEnum.CARAPACA_EXCESSIVA: return [um("Vida extra máxima", de(VIGOR, 5))];
        case HabilidadeEnum.REGENERACAO:
            return [{
                rotulo: "Recupera",
                valor: somarFormulas([
                    criarParcelaDados("Vigor", atributos.VIGOR, 4), criarParcelaFixa("Nível", nivel),
                ]),
            }];
        case HabilidadeEnum.SALTO_BESTIAL: {
            const corpo = calcularDanoCorpo(calcularPontuacaoCorporal(atributos));
            const maisUm = corpo.dados.map(({ faces }) => criarParcelaDados("Salto Bestial", 1, faces));
            return [
                um("Altura em metros", de(FORCA)),
                { rotulo: "Dano", valor: somarFormulas([{ origem: "Corpo", ...corpo }, ...maisUm]) },
            ];
        }
        case HabilidadeEnum.MEMORIA_PERFEITA: return [um("Dados guardados", de(INTELECTO))];
        case HabilidadeEnum.COLAPSO: return [um("Fraqueza", de(INTELECTO), fixo(1)), dt(INTELECTO)];
        case HabilidadeEnum.DESCARGA_ELETRICA:
            return [{
                rotulo: "Dano",
                valor: somarFormulas([criarParcelaDados("Intelecto", atributos.INTELECTO, 4)]),
            }, dt(INTELECTO)];
        case HabilidadeEnum.CARTA_NA_MESA: return [dt(SOCIAL)];
        case HabilidadeEnum.PANE:
        case HabilidadeEnum.ESTATICA:
            return [dt(INTELECTO)];
        case HabilidadeEnum.TRANSFUSAO: {
            const perde = contar(de(VIGOR, 2), porNivel);
            return [
                { rotulo: "Perde até", valor: perde },
                um("O aliado recupera até", { origem: "O dobro", valor: perde.total * 2 }),
            ];
        }
        case HabilidadeEnum.EXOESQUELETO:
            return [um("Resistência a Físico e Balístico", de(VIGOR), fixo(2))];
        case HabilidadeEnum.MUTAVEL:
            return [um("Resistência e Fraqueza do Corpo", de(VIGOR, 2))];
        case HabilidadeEnum.ESFORCO_EXTRA:
            return [
                um("Bônus até", meioNivel),
                um("Vida gasta", { origem: "3 por ponto", valor: 3 * meioNivel.valor }),
            ];
        case HabilidadeEnum.REPOSICIONAR: return [um("Metros", metadeDe(DESTREZA))];
        case HabilidadeEnum.RESISTIR_A_DOR:
            return [um("Resistência a dano", de(VIGOR)), um("Machucado", de(VIGOR, 2))];
        case HabilidadeEnum.SANGUE_FRIO: return [um("Perde de Vida", fixo(2), porNivel)];
        default: return [];
    }
}

/** Entrada de `calcularDtArremessoBrutal`: quantos portes o alvo tem acima (ou abaixo) do seu. */
export interface DtArremessoBrutalCalcularDto {
    readonly dtForca: number;
    readonly portesAcima: number;
}

/**
 * A DT sobe 3 para cada porte abaixo do seu e cai 3 para cada porte além do primeiro acima.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Experimento Bestial".
 */
export function calcularDtArremessoBrutal(dto: DtArremessoBrutalCalcularDto): number {
    const { portesAcima } = dto;
    return dto.dtForca - 3 * (portesAcima < 0 ? portesAcima : Math.max(0, portesAcima - 1));
}

/** Entrada de `dividirDanoConexao`. */
export interface DanoConexaoDividirDto {
    /** Dano que passou das resistências do aliado conectado. */
    readonly dano: number;
    /** De quem recebe a metade. As resistências aos outros tipos não valem aqui. */
    readonly resistenciaDano: number;
    readonly resistenciaMental: number;
    /** Contra Mental, vale a resistência Mental, e não a resistência a dano. */
    readonly danoMental?: boolean;
}

/**
 * Conexão Bizarra: metade do dano, para cima, vai para quem fez a conexão.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Experimento Híbrido" e "Resistências".
 */
export function dividirDanoConexao(
    { dano, resistenciaDano, resistenciaMental, danoMental }: DanoConexaoDividirDto,
): { readonly aliado: number; readonly conectado: number } {
    const metade = Math.ceil(dano / 2);
    const resistencia = danoMental ? resistenciaMental : resistenciaDano;
    return { aliado: dano - metade, conectado: Math.max(0, metade - resistencia) };
}

/** O que falta de uma condição. */
export interface CondicaoRestanteDto {
    /** `null` quando a condição não dura em turnos, como o Caído. */
    readonly turnos: number | null;
    /** `null` quando a condição não acumula, como as de controle. */
    readonly acumulos: number | null;
}

/**
 * Enxerto: a condição passa com metade dos turnos e dos acúmulos; se um deles chegar a 0, ela some.
 * Sem duração em turnos, passa inteira.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Experimento Híbrido".
 */
export function dividirCondicaoEnxerto(
    condicao: CondicaoRestanteDto,
): CondicaoRestanteDto | null {
    if (condicao.turnos === null) return condicao;
    const turnos = dividirParaBaixo(condicao.turnos, 2);
    const acumulos = condicao.acumulos === null ? null : dividirParaBaixo(condicao.acumulos, 2);
    return turnos > 0 && acumulos !== 0 ? { turnos, acumulos } : null;
}
