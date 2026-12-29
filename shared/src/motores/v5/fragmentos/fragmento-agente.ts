import type {
    AtributoEnum, ModuloFragmentoEnum, MoldeDomEnum, ReacaoEnum, UsoFragmentoEnum,
} from "../enums";
import type { ItemAgente, TipoDanoCompletoDto as TipoDanoCompleto } from "../equipamento";

// Um molde de Dom com a opção escolhida na extração.
//
// Os campos usam /** */ porque a documentação da API copia o texto deles.
export type Dom =
    | {
        readonly molde: MoldeDomEnum.DANO;

        /** `null` é o dano sem tipo, permitido do Módulo I em diante. */
        readonly tipo: TipoDanoCompleto | null;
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

// Um fragmento do agente.
//
// Os campos usam /** */ porque a documentação da API copia o texto deles.
export interface FragmentoAgente {
    readonly id: string;
    readonly modulo: ModuloFragmentoEnum;
    readonly doms: readonly Dom[];
    readonly uso: UsoFragmentoEnum;

    /** Usado do jeito que a criatura preferia: custa o Módulo anterior. */
    readonly formaNatural?: boolean;

    /** Fome cumprida e Exigência mantida. */
    readonly desperto?: boolean;

    /** Item em que está acoplado, que ele virou ou, no Estojo, o próprio Estojo. */
    readonly itemId?: string;
}

// Todos os fragmentos de um agente e o que muda neles.
export interface FragmentosAgente {
    readonly fragmentos: readonly FragmentoAgente[];

    // Habilidade Anomalia: custo dobrado e números do Módulo acima.
    readonly anomalia?: boolean;

    // Em Anomalia Biológica, todos ficam Despertos.
    readonly emAnomaliaBiologica?: boolean;

    // Itens do agente: o Dom de um item só vale com ele em uso e inteiro.
    readonly itens?: readonly ItemAgente[];
}
