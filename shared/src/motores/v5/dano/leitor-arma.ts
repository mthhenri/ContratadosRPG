import type { Atributos } from "../atributos";
import type { DadoDto as Dado } from "../comum";
import {
    ARMAS, ESCUDOS, FISICO_IMPACTO, ITENS, listarModificacoesVigentes, type EscudoLoja,
    type ItemAgente, type Modificacoes, type TipoDanoCompleto,
} from "../equipamento";
import { AlcanceEnum, AtributoEnum, CategoriaItemEnum, ItemEnum } from "../enums";
import { calcularDanoCorpo, calcularPontuacaoCorporal } from "./corpo";

const { ARMA_DE_FOGO, CORPO_A_CORPO } = CategoriaItemEnum;

// Um ataque com um item: a arma, a munição e quem ataca.
export interface AtaqueArma {
    readonly arma: ItemAgente;

    // Munição usada, quando a arma pede.
    readonly municao?: ItemAgente;

    // Atributos já com as lesões Mortais.
    readonly atributos: Atributos;

    // Escudo arremessado, no lugar de golpear.
    readonly arremesso?: boolean;

    // Degraus que o dado da arma sobe depois das modificações (Adrenalina).
    readonly degraus?: number;
}

// O que uma arma é neste ataque, venha ela da loja, de um escudo ou do Corpo.
export interface PerfilArma {
    // De que categoria são as regras que valem: corpo a corpo ou arma de fogo.
    readonly referencia: CategoriaItemEnum.CORPO_A_CORPO | CategoriaItemEnum.ARMA_DE_FOGO;

    // A base que as modificações olham: a da loja, com o par. Sem dados, um dado a mais não soma.
    readonly base: Dado;

    readonly tipo: TipoDanoCompleto;

    // Vazio em quem não soma atributo no dano.
    readonly atributoDano: AtributoEnum | null;

    readonly atributoTeste: AtributoEnum;

    // As modificações que valem neste ataque.
    readonly modificacoes: Modificacoes;

    readonly alcance: AlcanceEnum;
}

// Lê um item como arma: o dado, o tipo, os atributos e o alcance que ele tem neste ataque.
//
// Livro: "Corpo a Corpo", "Armas de Fogo", "Escudos", "Exóticos" e "Akimbo".
export class LeitorArma {
    // As modificações do item que funcionam agora.
    private readonly modificacoes: Modificacoes;

    constructor(private readonly ataque: AtaqueArma) {
        this.modificacoes = listarModificacoesVigentes(ataque.arma);
    }

    /** O perfil do item. A Veloz troca por Destreza o atributo do teste e o do dano. */
    montarPerfil(): PerfilArma {
        const perfil = this.montarPerfilItem();

        if (!perfil.modificacoes.VELOZ) return perfil;

        const { DESTREZA } = AtributoEnum;

        return {
            ...perfil,
            atributoTeste: DESTREZA,
            atributoDano: perfil.atributoDano && DESTREZA,
        };
    }

    private montarPerfilItem(): PerfilArma {
        const { item } = this.ataque.arma;
        const escudo = ESCUDOS[item];

        if (escudo) return this.montarPerfilEscudo(escudo);
        if (item === ItemEnum.ACESSORIO_DE_COMBATE) return this.montarPerfilAcessorio();

        return this.montarPerfilLoja();
    }

    /** Uma arma da loja. O par soma 2 dados à base no corpo a corpo e 1 na arma de fogo. */
    private montarPerfilLoja(): PerfilArma {
        const { item, subtipo } = this.ataque.arma;
        const definicao = ARMAS[item];

        if (!definicao) throw new RangeError(`${ITENS[item].nome} não é uma arma.`);

        const { alcance, atributoDano = null, base, referencia, tipo } = definicao;
        const ehCorpoACorpo = referencia === CORPO_A_CORPO;
        const dadosPar = ehCorpoACorpo ? 2 : 1;
        const extras = this.modificacoes.AKIMBO ? dadosPar : 0;

        // O subtipo Físico é escolhido na compra, menos em quem já vem com um, como a Motosserra.
        const comSubtipo = subtipo && ehCorpoACorpo && !tipo.subtipo;

        return {
            referencia,
            base: { quantidade: base.quantidade + extras, faces: base.faces },
            tipo: comSubtipo ? { ...tipo, subtipo } : tipo,
            atributoDano,
            atributoTeste: referencia === ARMA_DE_FOGO ? AtributoEnum.PONTARIA : AtributoEnum.LUTA,
            modificacoes: this.modificacoes,
            alcance,
        };
    }

    /** O escudo causa a base + Força com o Combativo ou com o Arremesso. Sem eles, bate menos. */
    private montarPerfilEscudo({ base, golpe }: EscudoLoja): PerfilArma {
        const { arremesso } = this.ataque;
        const { ARREMESSO, COMBATIVO } = this.modificacoes;
        const bateInteiro = Boolean(COMBATIVO || (arremesso && ARREMESSO));

        return {
            referencia: CORPO_A_CORPO,
            base: bateInteiro ? base : golpe,
            tipo: FISICO_IMPACTO,
            atributoDano: bateInteiro ? AtributoEnum.FORCA : null,
            atributoTeste: arremesso ? AtributoEnum.FORCA : AtributoEnum.LUTA,

            // Só o Combativo leva as de corpo a corpo para o golpe e para o arremesso.
            modificacoes: COMBATIVO ? this.modificacoes : {},

            alcance: arremesso ? AlcanceEnum.CURTO : AlcanceEnum.CORPO_A_CORPO,
        };
    }

    /** O Acessório tem como base o dado do Corpo. Sem dado no Corpo, a base não tem nenhum. */
    private montarPerfilAcessorio(): PerfilArma {
        const [dado] = calcularDanoCorpo(calcularPontuacaoCorporal(this.ataque.atributos)).dados;

        return {
            referencia: CORPO_A_CORPO,
            base: dado ?? { quantidade: 0, faces: 3 },
            tipo: FISICO_IMPACTO,
            atributoDano: null,
            atributoTeste: AtributoEnum.LUTA,
            modificacoes: this.modificacoes,
            alcance: AlcanceEnum.CORPO_A_CORPO,
        };
    }
}

/** Se o item ataca como arma. Os Explosivos e a Bazuca têm o `CalculadorExplosivo`. */
export function ehArma(item: ItemEnum): boolean {
    return item in ARMAS || item in ESCUDOS || item === ItemEnum.ACESSORIO_DE_COMBATE;
}

/** De que categoria são as regras do ataque com o item: corpo a corpo ou arma de fogo. */
export function obterReferenciaArma(item: ItemEnum): PerfilArma["referencia"] {
    return ARMAS[item]?.referencia ?? CORPO_A_CORPO;
}
