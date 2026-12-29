import type { BonusDto as Bonus } from "../comum";
import { CondicaoEnum, NumeroAgenteEnum, ReacaoEnum, type AtributoEnum } from "../enums";
import {
    CONDICOES, CONDICOES_JUNTO, CONDICOES_VISAO, DADOS_PERDIDOS, DEFESA_PERDIDA, JUNTO_ACORDADO,
    METROS_ENRIJECIDO, TESTES_VISAO,
} from "./condicoes.dados";

// As condições marcadas no agente.
export interface EntradaCondicoes {
    readonly condicoes: readonly CondicaoEnum[];

    // Em Morrendo, depois de um crítico no teste.
    readonly acordado?: boolean;

    // Maestria De Pé: Morrendo não traz nenhuma outra condição.
    readonly dePe?: boolean;
}

// Uma condição em vigor e a que a trouxe, como o Exposto do Caído.
export interface CondicaoVigente {
    readonly condicao: CondicaoEnum;
    readonly causa?: CondicaoEnum;
}

// O que as condições deixam o agente fazer.
export interface Restricoes {
    readonly reacoes: readonly ReacaoEnum[];
    readonly podeAtacar: boolean;
    readonly podeSeDeslocar: boolean;
    readonly podeMirar: boolean;

    // Ações no turno, entre a padrão e a de movimento. Ações livres não contam.
    readonly acoes: 0 | 1 | 2;
}

// Diz quais condições valem no agente, o que elas tiram dos números dele e o que ele ainda pode
// fazer.
//
// Livro: "Condições", "Zerando a Vida e Morrendo" e "Maestrias" (De Pé e Ver Sem Olhos).
export class CalculadorCondicoes {
    // As que o agente tem e as que vêm junto com elas. Cada uma aparece uma vez só.
    readonly vigentes: readonly CondicaoVigente[];

    constructor(private readonly agente: EntradaCondicoes) {
        this.vigentes = this.listarVigentes();
    }

    /** Se alguma destas condições está em vigor, sozinha ou trazida por outra. */
    temCondicao(...condicoes: readonly CondicaoEnum[]): boolean {
        return this.vigentes.some(({ condicao }) => condicoes.includes(condicao));
    }

    /**
     * O que elas tiram da Defesa, dos dados e do deslocamento. O que sai da Defesa sai das três
     * reações. O Lento corta pela metade, e quem faz isso é o `CalculadorDeslocamento`.
     */
    listarBonus(): readonly Bonus[] {
        return this.vigentes.flatMap((vigente) => this.listarPerdas(vigente));
    }

    /**
     * O dado que a Maestria Ver Sem Olhos devolve contra um alvo em até alcance curto. O Breu deixa
     * de contar, e a Escuridão e o Cego contam como Breu.
     */
    calcularDadoDevolvido(atributo: AtributoEnum): 0 | 1 {
        const semVer = this.temCondicao(...CONDICOES_VISAO);

        return semVer && TESTES_VISAO.includes(atributo) ? 1 : 0;
    }

    /** O que o agente ainda pode fazer com as condições que tem. */
    obterRestricoes(): Restricoes {
        const { AGARRADO, CEGO, ESCURIDAO, IMOBILIZADO, INCONSCIENTE } = CondicaoEnum;

        const solto = !this.temCondicao(INCONSCIENTE, AGARRADO, IMOBILIZADO);

        return {
            reacoes: this.listarReacoes(),
            podeAtacar: solto,
            podeSeDeslocar: solto,
            podeMirar: solto && !this.temCondicao(CEGO, ESCURIDAO),
            acoes: this.contarAcoes(),
        };
    }

    /** Junta às condições do agente as que cada uma traz. */
    private listarVigentes(): readonly CondicaoVigente[] {
        const vigentes: CondicaoVigente[] = [];

        for (const condicao of new Set(this.agente.condicoes)) vigentes.push({ condicao });

        // A lista cresce durante a volta: Morrendo traz Inconsciente, que traz Vulnerável.
        for (const { condicao: causa } of vigentes) {
            for (const condicao of this.listarJunto(causa)) {
                const repetida = vigentes.some((vigente) => vigente.condicao === condicao);

                if (!repetida) vigentes.push({ condicao, causa });
            }
        }

        return vigentes;
    }

    /** As que vêm junto com esta. Morrendo muda para quem acordou ou tem a Maestria De Pé. */
    private listarJunto(condicao: CondicaoEnum): readonly CondicaoEnum[] {
        const { acordado, dePe } = this.agente;

        if (condicao === CondicaoEnum.MORRENDO && dePe) return [];
        if (condicao === CondicaoEnum.MORRENDO && acordado) return JUNTO_ACORDADO;

        return CONDICOES_JUNTO[condicao] ?? [];
    }

    /** O que uma condição tira, com o nome dela e o da que a trouxe. */
    private listarPerdas({ condicao, causa }: CondicaoVigente): readonly Bonus[] {
        const { nome } = CONDICOES[condicao];
        const origem = causa ? `${nome} (${CONDICOES[causa].nome})` : nome;

        const defesa = DEFESA_PERDIDA[condicao];

        if (defesa) return [{ origem, valor: defesa, numero: NumeroAgenteEnum.DEFESA }];

        if (condicao === CondicaoEnum.ENRIJECIDO) {
            return [{ origem, valor: METROS_ENRIJECIDO, numero: NumeroAgenteEnum.DESLOCAMENTO }];
        }

        const perda = DADOS_PERDIDOS[condicao];

        if (!perda || this.temVisaoPior(condicao)) return [];

        return perda.atributos.map((atributo) =>
            ({ origem, valor: perda.dados, numero: NumeroAgenteEnum.DADOS_TESTE, atributo }));
    }

    /** Se outra já tira mais da visão: não enxergar por dois motivos não piora a conta. */
    private temVisaoPior(condicao: CondicaoEnum): boolean {
        const lugar = CONDICOES_VISAO.indexOf(condicao);

        return lugar > 0 && this.temCondicao(...CONDICOES_VISAO.slice(0, lugar));
    }

    /** As reações que sobram. */
    private listarReacoes(): readonly ReacaoEnum[] {
        const { ELETRIFICADO, ENLOUQUECIDO, HESITANTE, IMOBILIZADO, VULNERAVEL } = CondicaoEnum;

        if (this.temCondicao(VULNERAVEL, IMOBILIZADO, HESITANTE)) return [];

        // O Enlouquecido só pode Esquivar, e o Eletrificado não pode Esquivar.
        const reacoes = this.temCondicao(ENLOUQUECIDO)
            ? [ReacaoEnum.ESQUIVAR]
            : Object.values(ReacaoEnum);

        if (!this.temCondicao(ELETRIFICADO)) return reacoes;

        return reacoes.filter((reacao) => reacao !== ReacaoEnum.ESQUIVAR);
    }

    /** Quantas ações sobram no turno. Preso, a única é tentar se soltar. */
    private contarAcoes(): 0 | 1 | 2 {
        const { AGARRADO, ENLOUQUECIDO, HESITANTE, IMOBILIZADO, INCONSCIENTE } = CondicaoEnum;

        if (this.temCondicao(INCONSCIENTE)) return 0;
        if (this.temCondicao(AGARRADO, IMOBILIZADO, HESITANTE, ENLOUQUECIDO)) return 1;

        return 2;
    }
}
