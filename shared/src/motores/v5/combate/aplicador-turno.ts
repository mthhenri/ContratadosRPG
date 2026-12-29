import { CondicaoEnum, ItemEnum } from "../enums";
import { CalculadorFicha } from "../ficha";
import type {
    AgenteEfeitoDto as Efeito, AgenteItemAtivoDto as ItemAtivo, MudancaDto as Mudanca,
} from "../gravacao/gravacao.dtos";
import { calcularDuracaoEfeito } from "../habilidades";
import {
    alterarItem, definirEstado, LeitorFicha, somarEstado, tirarItens, type FichaLida,
} from "../preparador";
import { ENERGETICOS, ITENS_TOMADOS } from "../recuperacao";
import { tirarVida } from "./aplicador-golpe";

const CONDICOES = "estado.condicoes";
const EFEITOS = "estado.efeitos";
const ITENS_ATIVOS = "estado.itensAtivos";

const ADESIVO = ItemEnum.ADESIVO_DE_LIBERACAO_LENTA;

// Algo da ficha que conta turnos.
interface ComTurnos {
    readonly id: string;
    readonly turnos: number;
}

// Diz o que o começo e o fim do turno do agente mudam na ficha. O dano das condições não está aqui:
// ele é rolado por quem joga.
//
// Livro: "Cálculos" (Duração), "Energia e Limites de Energia", "Condições", "Outros Itens
// Medicinais" e "Consumíveis".
export class AplicadorTurno {
    constructor(
        private readonly ficha: FichaLida,

        // Cria o código de uma condição nova.
        private readonly criarCodigo: () => string,
    ) {}

    /** No começo, o limite de gasto e os usos do turno voltam, e os benefícios contam um turno. */
    comecar(): readonly Mudanca[] {
        const { acaoPadraoPerdida, efeitos, usos } = this.ficha.estado;

        // A Insolação tira a ação padrão do turno que começa agora.
        const acaoPerdida = acaoPadraoPerdida === "PROXIMO" ? "AGORA" : null;

        return [
            definirEstado("emTurno", true),
            definirEstado("gastoTurno", 0),
            ...(acaoPadraoPerdida ? [definirEstado("acaoPadraoPerdida", acaoPerdida)] : []),
            ...usos.filter(({ turno }) => turno > 0)
                .map(({ id }) => alterarItem("estado.usos", id, { turno: 0 })),
            ...this.receberAdesivo(),
            ...efeitos.filter(temTurnos).flatMap((efeito) => this.passarEfeito(efeito)),
            ...this.listarTomados(false).flatMap((ativo) => this.passarTomado(ativo)),
        ];
    }

    /** No fim, as condições contam um turno. A Pílula de Adrenalina também conta aqui. */
    terminar(): readonly Mudanca[] {
        const { acaoPadraoPerdida, condicoes } = this.ficha.estado;

        return [
            definirEstado("emTurno", false),
            ...(acaoPadraoPerdida === "AGORA" ? [definirEstado("acaoPadraoPerdida", null)] : []),
            ...condicoes.filter(temTurnos).map((condicao) => passarTurno(CONDICOES, condicao)),
            ...this.listarTomados(true).flatMap((ativo) => this.passarTomado(ativo)),
        ];
    }

    /** O que acontece quando o efeito de um item tomado acaba. */
    encerrarTomado(ativo: ItemAtivo): readonly Mudanca[] {
        const { dano = 0, item, lesaoId } = ativo;
        const mudancas = [
            ...tirarItens(ITENS_ATIVOS, [ativo]),
            ...this.porCansado(ITENS_TOMADOS[item]?.cansado ?? 0),
        ];

        if (item === ItemEnum.CARGA_VITAL) {
            mudancas.push(
                definirEstado("posCargaVital", true), definirEstado("cargaVitalNestaCena", true),
            );
        }

        // O Analgésico para de suprimir a lesão.
        if (lesaoId) mudancas.push(alterarItem("estado.lesoes", lesaoId, { suprimida: null }));

        // O dano que a Anestesia segurava entra agora.
        return [...mudancas, ...tirarVida(this.ficha.estado.vidaExtra, dano)];
    }

    /** O Adesivo dá Energia no começo do turno. Só um vale por vez. */
    private receberAdesivo(): readonly Mudanca[] {
        const temAdesivo = this.listarTomados(false).some(({ item }) => item === ADESIVO);

        if (!temAdesivo) return [];

        const agente = new LeitorFicha(this.ficha).montarAgente();
        const { unidadesDescanso } = new CalculadorFicha(agente).calcular();
        const { multiplicador } = ENERGETICOS[ADESIVO]!;

        return somarEstado(
            "energiaAtual", Math.max(0, unidadesDescanso.energia.total) * multiplicador,
        );
    }

    /** Alguns efeitos deixam o agente Cansado quando acabam. */
    private passarEfeito(efeito: Efeito & ComTurnos): readonly Mudanca[] {
        const passou = passarTurno(EFEITOS, efeito);

        if (efeito.turnos > 1) return [passou];

        return [passou, ...this.porCansado(calcularDuracaoEfeito(efeito).cansado)];
    }

    private passarTomado(ativo: ItemAtivo & ComTurnos): readonly Mudanca[] {
        return ativo.turnos > 1 ? [passarTurno(ITENS_ATIVOS, ativo)] : this.encerrarTomado(ativo);
    }

    /** Os itens tomados que contam no fim do turno, ou os que contam no começo. */
    private listarTomados(noFim: boolean): readonly (ItemAtivo & ComTurnos)[] {
        return this.ficha.estado.itensAtivos.filter(temTurnos)
            .filter(({ item }) => Boolean(ITENS_TOMADOS[item]?.noFimDoTurno) === noFim);
    }

    private porCansado(turnos: number): readonly Mudanca[] {
        if (turnos === 0) return [];

        const elemento = { id: this.criarCodigo(), condicao: CondicaoEnum.CANSADO, turnos };

        return [{ tipo: "POR", parte: CONDICOES, elemento }];
    }
}

/** Fins de turno até "o fim do seu próximo turno": 2 para quem está no turno dele, 1 fora dele. */
export function contarFinsTurno(emTurno: boolean): number {
    return emTurno ? 2 : 1;
}

/** Um turno a menos. No último, sai da ficha. */
function passarTurno(parte: string, { id, turnos }: ComTurnos): Mudanca {
    if (turnos <= 1) return { tipo: "TIRAR", parte, id };

    return { tipo: "SOMAR", parte, id, campo: "turnos", diferenca: -1 };
}

function temTurnos<TItem extends { readonly turnos?: number }>(
    item: TItem,
): item is TItem & { readonly turnos: number } {
    return item.turnos !== undefined;
}
