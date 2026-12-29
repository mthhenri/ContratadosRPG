import { NOME_ATRIBUTO } from "../atributos";
import { ORIGEM_AJUSTE, type ContaDto as Conta } from "../comum";
import { AtributoEnum, NumeroAgenteEnum } from "../enums";
import type { BaseAgente } from "./base-agente";

// Calcula a Defesa do agente e as três reações dele.
//
// Livro: "Defesa" e "Combate: Iniciativa e Reações".
export class CalculadorDefesa {
    constructor(private readonly agente: BaseAgente) {}

    /** Defesa = 10 + Nível. */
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

    /** Resistir = Defesa + Vontade. */
    calcularResistir(): Conta {
        return this.calcularReacao(NumeroAgenteEnum.RESISTIR, AtributoEnum.VONTADE);
    }

    /** Reação = Defesa pronta + atributo. O que sobe a Defesa sobe as três reações. */
    private calcularReacao(reacao: NumeroAgenteEnum, atributo: AtributoEnum): Conta {
        // O ajuste feito na Defesa muda de nome, para não se confundir com o da reação.
        const defesa = this.calcularDefesa().parcelas.map((parcela) => {
            if (parcela.origem !== ORIGEM_AJUSTE) return parcela;

            return { ...parcela, origem: "Ajuste na Defesa" };
        });

        return this.agente.montarConta(reacao, [
            ...defesa,
            { origem: NOME_ATRIBUTO[atributo], valor: this.agente.atributos[atributo] },
        ]);
    }
}
