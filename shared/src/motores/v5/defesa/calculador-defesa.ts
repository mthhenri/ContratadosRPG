import { NOME_ATRIBUTO } from "../atributos";
import {
    montarConta, ORIGEM_AJUSTE, type BaseAgente, type ContaDto as Conta,
    type ParcelaDto as Parcela,
} from "../comum";
import { AtributoEnum, NumeroAgenteEnum, TipoDanoEnum } from "../enums";

// As resistências do agente. A resistência a dano vale contra tudo, menos Mental.
export interface Resistencias {
    readonly dano: Conta;
    readonly tipos: Readonly<Record<TipoDanoEnum, Conta>>;
}

/**
 * As parcelas da Defesa para usar dentro de outra conta. O ajuste feito na Defesa muda de nome,
 * para não se confundir com o ajuste da outra.
 */
export function listarParcelasDefesa(defesa: Conta): readonly Parcela[] {
    return defesa.parcelas.map((parcela) => {
        if (parcela.origem !== ORIGEM_AJUSTE) return parcela;

        return { ...parcela, origem: "Ajuste na Defesa" };
    });
}

// Calcula a Defesa do agente, as três reações e as resistências dele.
//
// Livro: "Defesa", "Combate: Iniciativa e Reações" e "Resistências".
export class CalculadorDefesa {
    constructor(private readonly agente: BaseAgente) {}

    /** Defesa = 10 + Nível + bônus. */
    calcularDefesa(): Conta {
        return this.agente.montarConta(NumeroAgenteEnum.DEFESA, [
            { origem: "Base", valor: 10 },
            { origem: "Nível", valor: this.agente.nivel },
        ]);
    }

    /** Esquivar = Defesa + Destreza. */
    calcularEsquivar(): Conta {
        return this.calcularReacao(NumeroAgenteEnum.ESQUIVAR, AtributoEnum.DESTREZA);
    }

    /** Bloquear = Defesa + Vigor. */
    calcularBloquear(): Conta {
        return this.calcularReacao(NumeroAgenteEnum.BLOQUEAR, AtributoEnum.VIGOR);
    }

    /** Resistir = Defesa + Vontade. Só vale contra ataques Mentais. */
    calcularResistir(): Conta {
        return this.calcularReacao(NumeroAgenteEnum.RESISTIR, AtributoEnum.VONTADE);
    }

    /** Resistência = soma das fontes dela: a que vale contra qualquer dano e a de cada tipo. */
    calcularResistencias(): Resistencias {
        const tipos = Object.values(TipoDanoEnum).map((tipo) =>
            [tipo, this.somarFontes(NumeroAgenteEnum.RESISTENCIA_TIPO, tipo)]);

        return {
            dano: this.somarFontes(NumeroAgenteEnum.RESISTENCIA_DANO),
            tipos: Object.fromEntries(tipos) as Resistencias["tipos"],
        };
    }

    /** Reação = Defesa pronta + atributo. O que sobe a Defesa sobe as três reações. */
    private calcularReacao(reacao: NumeroAgenteEnum, atributo: AtributoEnum): Conta {
        return this.agente.montarConta(reacao, [
            ...listarParcelasDefesa(this.calcularDefesa()),
            { origem: NOME_ATRIBUTO[atributo], valor: this.agente.atributos[atributo] },
        ]);
    }

    /** Soma os bônus de uma resistência. As penalidades não a deixam abaixo de 0. */
    private somarFontes(numero: NumeroAgenteEnum, tipoDano?: TipoDanoEnum): Conta {
        return montarConta({
            alvo: { numero, tipoDano },
            base: [],
            bonus: this.agente.modificadores.bonus,
            ajustes: this.agente.modificadores.ajustes,
            minimo: 0,
        });
    }
}
