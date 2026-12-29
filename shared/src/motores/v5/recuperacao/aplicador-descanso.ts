import { AplicadorFimCena } from "../cena/aplicador-fim-cena";
import { DescansoEnum, ModificacaoEnum, UsoFragmentoEnum } from "../enums";
import { CalculadorFicha } from "../ficha";
import type { AgenteItemDto as Item, MudancaDto as Mudanca } from "../gravacao/gravacao.dtos";
import {
    alterarItem, definirEstado, LeitorFicha, somarEstado, type FichaLida,
} from "../preparador";
import { calcularMultiplicadores, type Descanso } from "./calculador-descanso";
import type { Multiplicadores } from "./descanso.dados";

// Diz o que um descanso muda na ficha. Ele também é o fim da cena.
//
// Livro: "Descanso", "Usos", "Forjado em par" e "Fome e Exigência".
export class AplicadorDescanso {
    private readonly longo: boolean;

    constructor(private readonly ficha: FichaLida, private readonly descanso: Descanso) {
        this.longo = descanso.tipo === DescansoEnum.LONGO;
    }

    /** Ganho de cada barra = unidade × multiplicador, sem olhar o que falta nela. */
    calcularGanho(): Multiplicadores {
        const agente = new LeitorFicha(this.ficha).montarAgente();
        const { unidadesDescanso } = new CalculadorFicha(agente).calcular();
        const { energia, vida } = calcularMultiplicadores(this.descanso);

        return {
            energia: unidadesDescanso.energia.total * energia,
            vida: unidadesDescanso.vida.total * vida,
        };
    }

    /**
     * A Vida e a Energia voltam, e o Forjado Quebrado se refaz. `separar` são os itens Forjados em
     * par que o agente quer de volta como um só, o que só vale no longo.
     */
    listarMudancas(separar: readonly string[] = []): readonly Mudanca[] {
        const ganho = this.calcularGanho();

        return [
            ...new AplicadorFimCena(this.ficha).listarMudancas(),
            ...somarEstado("vidaAtual", Math.max(0, ganho.vida)),
            ...somarEstado("energiaAtual", Math.max(0, ganho.energia)),
            ...this.zerarEnergeticos(),
            ...this.listarForjados().flatMap((item) =>
                this.refazerForjado(item, separar.includes(item.id))),
            ...this.adormecerFragmentos(),
        ];
    }

    /** Os Energéticos têm limite por dia, e o descanso longo começa outro. */
    private zerarEnergeticos(): readonly Mudanca[] {
        if (!this.longo || this.ficha.estado.energeticosDia <= 0) return [];

        return [definirEstado("energeticosDia", 0)];
    }

    /** Os itens que têm um Fragmento Forjado. */
    private listarForjados(): readonly Item[] {
        const { fragmentos, itens } = this.ficha.escolhas;

        const forjados = fragmentos.filter(({ uso }) => uso === UsoFragmentoEnum.FORJADO)
            .map(({ itemId }) => itemId);

        return itens.filter(({ id }) => forjados.includes(id));
    }

    /** O Quebrado fica inteiro, e o par escolhido volta a ser um item. */
    private refazerForjado(item: Item, querSeparar: boolean): readonly Mudanca[] {
        const { [ModificacaoEnum.AKIMBO]: par, ...outras } = item.modificacoes;
        const separa = this.longo && Boolean(par) && querSeparar;

        if (!item.quebrado && !separa) return [];

        return [alterarItem("escolhas.itens", item.id, {
            ...(item.quebrado && { quebrado: null }),
            ...(separa && { modificacoes: outras }),
        })];
    }

    /** No longo, os Despertos adormecem, e a Fome volta a valer. */
    private adormecerFragmentos(): readonly Mudanca[] {
        if (!this.longo) return [];

        return this.ficha.escolhas.fragmentos
            .filter(({ desperto, exigenciaQuebrada }) => desperto || exigenciaQuebrada)
            .map(({ id }) => alterarItem("escolhas.fragmentos", id, {
                desperto: null, exigenciaQuebrada: null,
            }));
    }
}
