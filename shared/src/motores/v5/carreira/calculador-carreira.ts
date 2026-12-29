import { LimiteCreditoEnum, TipoMissaoEnum, type PatenteEnum, type SigiloApoioEnum } from "../enums";
import { PEDIDOS_APOIO } from "./missao.dados";
import { obterOrdemPatente, obterPatente, obterPatentePorPrestigio } from "./patentes";

// Uma missão que acabou.
export interface Missao {
    readonly tipo: TipoMissaoEnum;

    // Só na Campanha.
    readonly diasPagos?: number;

    readonly cumprida: boolean;
}

export interface Recompensa {
    readonly salario: number;
    readonly prestigio: number;
}

// Um pedido de apoio, com o que o agente tem para pagar.
export interface PedidoApoio {
    readonly sigilo: SigiloApoioEnum;
    readonly dinheiro: number;
    readonly divida?: number;
}

// Como o pedido é pago, ou por que ele é negado.
export type RespostaPedido =
    | { readonly aceito: true; readonly pago: number; readonly divida: number }
    | { readonly aceito: false; readonly motivo: "PATENTE" | "DIVIDA" };

// A patente que vale para o agente, e se ele está na segunda chance.
export interface QuedaPatente {
    readonly patente: PatenteEnum;
    readonly segundaChance: boolean;
}

// Calcula o que a patente de um agente decide na carreira dele: o que a missão paga, até onde a
// Fundação ajuda e quando ele cai. O que ela libera nos itens está em `patentes.dados.ts`.
//
// Livro: "Recompensas", "Caindo de Patente", "Salário e Limite de Crédito" e "Pedir Apoio à
// Fundação".
export class CalculadorCarreira {
    // A patente que ele tem hoje. A promoção da própria missão ainda não conta.
    constructor(private readonly patente: PatenteEnum) {}

    /**
     * Uma Missão Direta paga 1 salário e 1 de Prestígio. A Campanha paga isso por dia pago. Na
     * falha, o salário é o mesmo, e não há Prestígio.
     */
    calcularRecompensa({ cumprida, diasPagos = 0, tipo }: Missao): Recompensa {
        const vezes = tipo === TipoMissaoEnum.DIRETA ? 1 : Math.max(0, diasPagos);

        return {
            salario: vezes * obterPatente(this.patente).salario,
            prestigio: cumprida ? vezes : 0,
        };
    }

    /** Quem cai abaixo do Prestígio da patente a mantém por mais uma missão, uma vez só. */
    avaliarQueda(prestigio: number, chanceUsada = false): QuedaPatente {
        const nova = obterPatentePorPrestigio(prestigio).patente;
        const caiu = !this.alcanca(this.patente, nova);
        const segundaChance = caiu && !chanceUsada;

        return { patente: segundaChance ? this.patente : nova, segundaChance };
    }

    /**
     * O dinheiro paga a taxa primeiro, e o que faltar vira dívida, até 1 salário. O pedido que
     * passaria disso é negado inteiro.
     */
    avaliarPedido({ dinheiro, divida: atual = 0, sigilo }: PedidoApoio): RespostaPedido {
        const { patenteMinima, taxa } = PEDIDOS_APOIO[sigilo];

        if (!this.alcanca(patenteMinima)) return { aceito: false, motivo: "PATENTE" };

        const pago = Math.min(taxa, Math.max(0, dinheiro));
        const divida = atual + taxa - pago;

        // Quem paga tudo na hora é atendido, mesmo com uma dívida antiga acima do limite.
        const passou = divida > atual && divida > obterPatente(this.patente).salario;

        return passou ? { aceito: false, motivo: "DIVIDA" } : { aceito: true, pago, divida };
    }

    /** Se o Limite de Crédito dele cobre um gasto civil daquela faixa. */
    cobreGasto(faixa: LimiteCreditoEnum): boolean {
        const faixas = Object.values(LimiteCreditoEnum);
        const { limiteCredito } = obterPatente(this.patente);

        return faixas.indexOf(limiteCredito) >= faixas.indexOf(faixa);
    }

    /** Se uma patente é igual ou mais alta que outra. Sem dizer qual, é a do agente. */
    private alcanca(minima: PatenteEnum, patente = this.patente): boolean {
        return obterOrdemPatente(patente) >= obterOrdemPatente(minima);
    }
}
