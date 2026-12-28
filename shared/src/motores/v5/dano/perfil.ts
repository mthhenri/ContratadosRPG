import type { AtributosDto } from "../atributos";
import type { DadoDto } from "../comum";
import {
    ARMAS, ESCUDOS, FISICO_IMPACTO, ITENS, listarModificacoesVigentes, type ModificacoesItemDto,
    type TipoDanoCompletoDto,
} from "../equipamento";
import { AlcanceEnum, AtributoEnum, CategoriaItemEnum, ItemEnum } from "../enums";
import { calcularDanoCorpo } from "./corpo";
import type { AtaqueMontarDto } from "./dano.dtos";

const { CORPO_A_CORPO, ARMA_DE_FOGO } = CategoriaItemEnum;

/** O que o cálculo precisa saber de uma arma, venha ela da loja, de um escudo ou do Corpo. */
export interface PerfilArmaDto {
    readonly referencia: CategoriaItemEnum.CORPO_A_CORPO | CategoriaItemEnum.ARMA_DE_FOGO;
    /** Base que as modificações olham: a da loja, com o par. Sem dados, um dado a mais não soma. */
    readonly base: DadoDto;
    readonly tipo: TipoDanoCompletoDto;
    readonly atributoDano: AtributoEnum | null;
    readonly atributoTeste: AtributoEnum;
    /** Modificações que valem neste ataque. */
    readonly modificacoes: ModificacoesItemDto;
    readonly alcance: AlcanceEnum;
}

export function calcularPontuacaoCorporal(atributos: AtributosDto): number {
    return atributos.FORCA + atributos.VIGOR;
}

/** Se o item ataca. Explosivos e a Bazuca ficam em `calcularExplosivo`. */
export function ehArma(item: ItemEnum): boolean {
    return item in ARMAS || item in ESCUDOS || item === ItemEnum.ACESSORIO_DE_COMBATE;
}

/** Categoria cujas regras valem no ataque com o item: corpo a corpo ou arma de fogo. */
export function obterReferenciaArma(item: ItemEnum): PerfilArmaDto["referencia"] {
    return ARMAS[item]?.referencia ?? CORPO_A_CORPO;
}

/**
 * O golpe do escudo causa a base + Força com o Combativo; o arremesso, com o Combativo ou com o
 * Arremesso. Sem isso, um degrau abaixo e sem Força. Só o Combativo leva as modificações de corpo a
 * corpo para o golpe e para o arremesso.
 */
function montarPerfilEscudo({ arma, arremesso }: AtaqueMontarDto): PerfilArmaDto {
    const { golpe, base } = ESCUDOS[arma.item]!;
    const modificacoes = listarModificacoesVigentes(arma);
    const inteiro = Boolean(modificacoes.COMBATIVO || (arremesso && modificacoes.ARREMESSO));
    return {
        referencia: CORPO_A_CORPO,
        base: inteiro ? base : golpe,
        tipo: FISICO_IMPACTO,
        atributoDano: inteiro ? AtributoEnum.FORCA : null,
        atributoTeste: arremesso ? AtributoEnum.FORCA : AtributoEnum.LUTA,
        modificacoes: modificacoes.COMBATIVO ? modificacoes : {},
        alcance: arremesso ? AlcanceEnum.CURTO : AlcanceEnum.CORPO_A_CORPO,
    };
}

/** As modificações do Acessório usam o dado do Corpo. Sem dado (Pontuação até 1), nada somam. */
function montarPerfilAcessorio({ arma, atributos }: AtaqueMontarDto): PerfilArmaDto {
    const [dado] = calcularDanoCorpo(calcularPontuacaoCorporal(atributos)).dados;
    return {
        referencia: CORPO_A_CORPO,
        base: { quantidade: dado ? 1 : 0, faces: dado?.faces ?? 3 },
        tipo: FISICO_IMPACTO,
        atributoDano: null,
        atributoTeste: AtributoEnum.LUTA,
        modificacoes: listarModificacoesVigentes(arma),
        alcance: AlcanceEnum.CORPO_A_CORPO,
    };
}

/**
 * Perfil do ataque com um item. O par soma 2 dados da base no corpo a corpo e 1 na arma de fogo; a
 * Veloz troca o atributo do teste e o do dano por Destreza.
 *
 * Fonte: docs/core/sistema-v5.0.0.md — "Akimbo", "Corpo a Corpo", "Escudos" e "Exóticos".
 */
export function montarPerfilArma(dto: AtaqueMontarDto): PerfilArmaDto {
    const { item, subtipo } = dto.arma;
    const modificacoes = listarModificacoesVigentes(dto.arma);
    let perfil: PerfilArmaDto;
    if (item in ESCUDOS) perfil = montarPerfilEscudo(dto);
    else if (item === ItemEnum.ACESSORIO_DE_COMBATE) perfil = montarPerfilAcessorio(dto);
    else {
        const definicao = ARMAS[item];
        if (!definicao) throw new RangeError(`${ITENS[item].nome} não é uma arma.`);
        const { referencia, base, tipo, atributoDano, alcance } = definicao;
        const corpoACorpo = referencia === CORPO_A_CORPO;
        const extras = modificacoes.AKIMBO ? (corpoACorpo ? 2 : 1) : 0;
        perfil = {
            referencia,
            base: { quantidade: base.quantidade + extras, faces: base.faces },
            tipo: subtipo && corpoACorpo && !tipo.subtipo ? { ...tipo, subtipo } : tipo,
            atributoDano: atributoDano ?? null,
            atributoTeste: referencia === ARMA_DE_FOGO ? AtributoEnum.PONTARIA : AtributoEnum.LUTA,
            modificacoes,
            alcance,
        };
    }
    if (!perfil.modificacoes.VELOZ) return perfil;
    return {
        ...perfil,
        atributoTeste: AtributoEnum.DESTREZA,
        atributoDano: perfil.atributoDano && AtributoEnum.DESTREZA,
    };
}
