import { montarContaLivre, somarFormulas, type DadoDto as Dado } from "../comum";
import { HabilidadeEnum, MoldeDomEnum, type UsoFragmentoEnum } from "../enums";
import {
    CalculadorDoms, CalculadorFragmentos, LeitorDom, listarFragmentosVigentes, nomearModulo,
    type Dom, type DomAtivo, type FragmentoAgente, type FragmentosAgente, type NumerosDom,
    type SituacaoDom,
} from "../fragmentos";
import type { Agente, AgenteCalculado } from "./agente-ficha";
import { agruparBonus, type NumeroItem } from "./calculador-numeros-item";

// Um Dom ao lado do Fragmento, com o que ele faz, valendo agora ou não.
export interface NumerosDomFicha {
    readonly dom: Dom;
    readonly situacao: SituacaoDom;
    readonly desperto: boolean;
    readonly numeros: readonly NumeroItem[];

    // Alcance, duração, usos e o que mais não é um número da ficha.
    readonly outros: NumerosDom;
}

// O que a ficha mostra de um Fragmento.
export interface NumerosFragmento {
    // Onde ele está de verdade: sem um Estojo inteiro só para ele, fica solto.
    readonly uso: UsoFragmentoEnum;

    // A Energia máxima que ele tira.
    readonly custo: number;

    readonly doms: readonly NumerosDomFicha[];
}

// Calcula o que a ficha mostra de um Fragmento: onde ele está, a Energia máxima que tira e os
// números de cada Dom, mesmo do que não vale agora.
//
// Livro: "Usos", "Custo" e "Dom".
export class CalculadorNumerosFragmento {
    constructor(
        private readonly agente: Agente,

        // Os números já calculados da ficha do mesmo agente.
        private readonly calculado: AgenteCalculado,
    ) {}

    /** O que ainda não é do agente conta como se já estivesse na ficha. */
    calcular(fragmento: FragmentoAgente): NumerosFragmento {
        const comEle = this.juntarFragmento(fragmento);
        const vigente = comEle.fragmentos.find(({ id }) => id === fragmento.id)!;

        const calculador = new CalculadorDoms(comEle);

        return {
            uso: vigente.uso,
            custo: new CalculadorFragmentos(comEle).calcularCusto(vigente),
            doms: vigente.doms.map((dom) => {
                const ativo = calculador.ativarDom(vigente, dom);
                const { bonusDt, cura, ...outros } = this.lerNumeros(ativo);

                return {
                    dom,
                    situacao: calculador.avaliarDom(vigente, dom),
                    desperto: ativo.desperto,
                    numeros: this.listarNumeros(ativo, { bonusDt, cura }),
                    outros,
                };
            }),
        };
    }

    /** Todos os Fragmentos do agente, com este no lugar do que tem o mesmo código. */
    private juntarFragmento(fragmento: FragmentoAgente): FragmentosAgente {
        const { emAnomaliaBiologica, fragmentos = [], itens = [] } = this.agente;

        const jaTem = fragmentos.some(({ id }) => id === fragmento.id);
        const todos = jaTem
            ? fragmentos.map((outro) => (outro.id === fragmento.id ? fragmento : outro))
            : [...fragmentos, fragmento];

        return {
            fragmentos: listarFragmentosVigentes(todos, itens),
            itens,
            anomalia: this.calculado.habilidades.includes(HabilidadeEnum.ANOMALIA),
            emAnomaliaBiologica,
        };
    }

    /** O que o Dom soma, o dano, a cura e a DT. */
    private listarNumeros(
        ativo: DomAtivo, { bonusDt, cura }: NumerosDom,
    ): readonly NumeroItem[] {
        const leitor = new LeitorDom(ativo);
        const origem = `Fragmento, ${nomearModulo(ativo.fragmento.modulo)}`;

        const escrever = (dados: readonly Dado[]): NumeroItem["valor"] =>
            somarFormulas([{ origem, dados, fixo: 0 }]);

        // O Sustento Mental aparece como se o gatilho dele já tivesse acontecido.
        const numeros: NumeroItem[] = [...agruparBonus(leitor.listarBonus(true))];

        if (ativo.dom.molde === MoldeDomEnum.DANO) {
            const { dados, tipo } = leitor.montarDano();

            numeros.push({
                rotulo: "Soma no dano",
                valor: escrever(dados),
                tipos: tipo ? [tipo] : [],
                soma: true,
            });
        }

        if (cura) numeros.push({ rotulo: "Cura", valor: escrever(cura), tipos: [], soma: false });

        if (bonusDt !== undefined) {
            const { parcelas } = this.calculado.dtPersonagem;
            const valor = montarContaLivre([...parcelas, { origem, valor: bonusDt }]);

            numeros.push({ rotulo: "DT", valor, tipos: [], soma: false });
        }

        return numeros;
    }

    private lerNumeros(ativo: DomAtivo): NumerosDom {
        return new LeitorDom(ativo).obterNumeros(this.calculado.deslocamento.total);
    }
}
