import type { ContaDto, DadoDto } from "../comum";
import type { ItemAgenteDto, TipoDanoCompletoDto } from "../equipamento";
import type {
    AtributoEnum, ModuloFragmentoEnum, MoldeDomEnum, PatenteEnum, ReacaoEnum, UsoFragmentoEnum,
} from "../enums";

/** Um molde de Dom com a opção escolhida na extração. */
export type DomDto =
    | {
        readonly molde: MoldeDomEnum.DANO;
        /** `null` é o dano sem tipo, permitido do Módulo I em diante. */
        readonly tipo: TipoDanoCompletoDto | null;
    }
    | { readonly molde: MoldeDomEnum.TESTE; readonly atributo: AtributoEnum }
    | {
        readonly molde: MoldeDomEnum.PROTECAO;
        readonly opcao: "RD" | "DEFESA" | "MENTAL";
        /** Reação que ganha +1 nos Módulos VI, IV e II da opção Defesa. */
        readonly reacao?: ReacaoEnum;
    }
    | { readonly molde: MoldeDomEnum.SUSTENTO; readonly opcao: "VIDA" | "ENERGIA" | "MENTAL" }
    | {
        readonly molde: MoldeDomEnum.DOMINIO;
        /** Atributo da DT, ou `null` para a DT de personagem. */
        readonly atributo: AtributoEnum | null;
    }
    | {
        readonly molde: MoldeDomEnum.CONTROLE | MoldeDomEnum.PERCEPCAO | MoldeDomEnum.MOVIMENTO
            | MoldeDomEnum.VITALIDADE | MoldeDomEnum.FENOMENO;
    };

/** Um fragmento do agente. */
export interface FragmentoAgenteDto {
    readonly id: string;
    readonly modulo: ModuloFragmentoEnum;
    readonly doms: readonly DomDto[];
    readonly uso: UsoFragmentoEnum;
    /** Usado do jeito que a criatura preferia: custa o Módulo anterior. */
    readonly formaNatural?: boolean;
    /** Fome cumprida e Exigência mantida. */
    readonly desperto?: boolean;
    /** Item em que está acoplado, que ele virou ou, no Estojo, o próprio Estojo. */
    readonly itemId?: string;
}

/** O que muda os fragmentos de um agente. */
export interface FragmentosContextoDto {
    readonly fragmentos: readonly FragmentoAgenteDto[];
    /** Habilidade Anomalia: custo dobrado e números do Módulo acima. */
    readonly anomalia?: boolean;
    /** Em Anomalia Biológica, todos ficam Despertos. */
    readonly emAnomaliaBiologica?: boolean;
    /** Itens do agente: o Dom de um item só vale com ele em uso e inteiro. */
    readonly itens?: readonly ItemAgenteDto[];
}

/** Um Dom ligado, com a linha da tabela que ele usa. */
export interface DomAtivoDto {
    readonly fragmento: FragmentoAgenteDto;
    readonly dom: DomDto;
    /** Posição na tabela de Módulos: 0 é o VII, 6 é o I. O Zero usa os números do I. */
    readonly indice: number;
    readonly desperto: boolean;
}

/**
 * Se um Dom vale agora: `DESLIGADO` é solto, contido, ou num item guardado ou Quebrado; `REPETIDO`
 * perde para outro igual e maior.
 */
export type SituacaoDomDto = "VALE" | "DESLIGADO" | "REPETIDO";

/** Entrada de `listarBonusFragmentos`. */
export interface BonusFragmentosListarDto extends FragmentosContextoDto {
    /** O gatilho do Sustento Mental já aconteceu nesta cena. */
    readonly sustentoMentalAtivo?: boolean;
}

/** Dano que os fragmentos somam num ataque. O tipo é o do fragmento, e a arma não o muda. */
export interface DanoFragmentoDto {
    readonly origem: string;
    readonly dados: readonly DadoDto[];
    readonly tipo: TipoDanoCompletoDto | null;
}

/** Entrada de `listarDanoFragmentos`. */
export interface DanoFragmentosListarDto extends FragmentosContextoDto {
    /** Item do ataque; ausente no soco. */
    readonly itemId?: string;
    /** O dano dos fragmentos na carne não entra: é a Torreta que ataca. */
    readonly semNaCarne?: boolean;
}

/** Números de um Dom que não caem num número da ficha. */
export interface DomNumerosDto {
    /** Alcance da Percepção e do Fenômeno, em metros. */
    readonly metros?: number;
    /** Dados a mais em Sentidos, dentro do alcance da Percepção. */
    readonly dadosSentidos?: number;
    /** Metros por ação no modo de mover da criatura. */
    readonly metrosNoModo?: number;
    /** Duração do Fenômeno. */
    readonly duracao?: "1_TURNO" | "1_MINUTO" | "CENA";
    /** Usos do Fenômeno por cena. */
    readonly usosPorCena?: number;
    /** Vida que o Sustento recupera, uma vez por turno. */
    readonly cura?: readonly DadoDto[];
    /** O que o Controle soma na DT de personagem. */
    readonly bonusDt?: number;
    /** Dados a menos de quem testa contra o Dom Desperto. */
    readonly dadosAlvo?: number;
}

/** Entrada de `extrairFragmento`. */
export interface FragmentoExtrairDto {
    readonly nivelCriatura: number;
    readonly resultado: number;
    readonly critico?: boolean;
}

/** Entrada de `calcularCustoFragmentos`. */
export type CustoFragmentosCalcularDto =
    Pick<FragmentosContextoDto, "fragmentos" | "itens" | "anomalia">;

/** Entrada de `podeCarregarFragmento`. */
export interface FragmentoCarregarDto extends CustoFragmentosCalcularDto {
    readonly novo: FragmentoAgenteDto;
    readonly nivel: number;
    readonly energiaSemFragmentos: number;
}

export interface CustoFragmentosDto {
    readonly conta: ContaDto;
    /** Fragmentos tiram metade ou mais da Energia máxima: a Anomalia Biológica pode ser ativada. */
    readonly permiteAnomaliaBiologica: boolean;
}

export interface MercadoFragmentoDto {
    readonly venda: number;
    readonly compra: number;
    readonly patenteMinima: PatenteEnum;
}

/** Entrada de `calcularModuloMetamorfose`: o agente na hora da morte. */
export interface MetamorfoseCalcularDto {
    readonly nivel: number;
    readonly fragmentosNaCarne: number;
    /** Acoplados ou forjados. */
    readonly fragmentosEmItens: number;
    readonly amplificadoresNoLimite: boolean;
}
